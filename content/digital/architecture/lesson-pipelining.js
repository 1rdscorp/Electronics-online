/* Digital → Computer design — lesson: Pipelining, RISC and CISC.
 * Every space-time diagram in this file is computed by EL.archKit.pipeline (the same model as the
 * pipeline-diagram bench), so figures, text and sim agree. */
(function () {
  'use strict';
  const R = String.raw;
  const A = EL.archKit;
  const ST = A.STAGE_C;
  const STAGES = A.STAGES;

  // the programs used in the figures (checked in the scratch scripts against the same model)
  const P_IDEAL = ['ADD R1, R2, R3', 'SUB R4, R5, R6', 'AND R7, R2, R5', 'OR R3, R5, R6', 'ADD R6, R2, #4'];
  const P_STRUCT = ['LOAD R1, [R6]', 'ADD R2, R3, R4', 'SUB R5, R3, R4', 'OR R7, R3, R4', 'AND R0, R3, R4'];
  const P_RAW = ['ADD R1, R2, R3', 'SUB R4, R1, R5', 'AND R6, R1, R7', 'OR R0, R2, R5'];
  const P_LU = ['LOAD R1, [R2]', 'ADD R3, R1, R4', 'OR R5, R6, R7'];
  const P_BR = ['SUB R3, R3, #1', 'BNE R3, R0, skip', 'ADD R1, R1, R2', 'OR R4, R1, R5', 'AND R6, R1, R2', 'skip: STORE R1, [R7]', 'ADD R7, R7, #1'];
  A.LESSON_PIPE = { P_IDEAL, P_STRUCT, P_RAW, P_LU, P_BR }; // for the verification scripts

  const diag = (src, opt, o) => A.pipeFig(A.pipeline(A.asm(src), opt), o);

  /* ---------- the sandwich shop: one cook against four cooks in a row, minute by minute */
  function shopFig() {
    const jobs = [['slice', ST.IF], ['fill', ST.ID], ['toast', ST.EX], ['wrap', ST.MEM]];
    const W = 720, H = 408, x0 = 112, cw = 54, T = 9, rh = 28;
    const b = A.fig(W, H, 'Two time charts of a sandwich shop, minute by minute, with the four jobs slice, fill, toast and wrap of one minute each. One cook who does all four jobs finishes order 1 after 4 minutes and order 2 after 8 minutes. Four cooks in a row, one job each, start a new order every minute: order 1 is done after 4 minutes, order 2 after 5, order 3 after 6, and so on, so that six orders are finished after 9 minutes.');
    const C = b.C;
    const X = (t) => x0 + t * cw;
    const chart = (y, title, sub, starts) => {
      b.text(14, y, title, { a: 'l', sz: 13.5, b: 2 });
      b.text(W - 14, y, sub, { a: 'r', sz: 12.5, b: 0, c: C.muted });
      const y0 = y + 30, y1 = y0 + starts.length * rh;
      b.text(14, y + 22, 'minute', { a: 'l', sz: 12, b: 0, c: C.muted });
      for (let t = 0; t <= T; t++) {
        b.line(X(t), y0 - 3, X(t), y1 + 2, { c: C.grid, w: 1.2 });
        b.text(X(t), y + 22, String(t), { sz: 12, mono: 1, b: 0, c: C.muted });
      }
      starts.forEach((t0, i) => {
        const yy = y0 + i * rh;
        b.text(14, yy + rh / 2 + 4.5, 'order ' + (i + 1), { a: 'l', sz: 12.5, b: 1 });
        jobs.forEach(([name, col], k) => {
          if (t0 + k >= T) return;
          b.rect(X(t0 + k) + 2, yy + 2, cw - 4, rh - 4, { fill: col, fop: 0.16, c: col, w: 1.6, r: 5 });
          b.text(X(t0 + k) + cw / 2, yy + rh / 2 + 4.5, name, { sz: 12.5, b: 1 });
        });
        if (t0 + 4 <= T) b.text(X(t0 + 4) + 8, yy + rh / 2 + 4.5, 'done at ' + (t0 + 4) + ' min', { a: 'l', sz: 12, b: 1, c: C.good });
      });
      return y1;
    };
    const ya = chart(22, 'One cook does all four jobs', 'a sandwich every 4 minutes', [0, 4, 8]);
    const yb = chart(ya + 36, 'Four cooks in a row, one job each', 'after the first one, a sandwich every minute', [0, 1, 2, 3, 4, 5]);
    b.text(14, yb + 28, 'After 9 minutes: 2 sandwiches from the single cook, 6 from the row of four. Each one still took 4 minutes.', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- the five-stage pipeline with its pipeline registers */
  function datapathFig() {
    const stages = [
      { st: 'IF', sub: 'fetch', hw: ['instruction', 'memory'] },
      { st: 'ID', sub: 'decode', hw: ['register file', '(read ports)'] },
      { st: 'EX', sub: 'execute', hw: ['ALU'] },
      { st: 'MEM', sub: 'memory', hw: ['data', 'memory'] },
      { st: 'WB', sub: 'write back', hw: ['register file', '(write port)'] },
    ];
    const regs = ['IF/ID', 'ID/EX', 'EX/MEM', 'MEM/WB'];
    const W = 740, H = 282, y0 = 76, h = 132, w = 108;
    const b = A.fig(W, H, 'A five-stage pipeline: fetch (instruction memory), decode and register read (register file), execute (ALU), memory access (data memory) and write back. Pipeline registers IF/ID, ID/EX, EX/MEM and MEM/WB sit between the stages and are all loaded by the same clock edge. The write-back stage sends its result back to the register file.');
    const C = b.C;
    const X = (i) => 14 + i * 148;
    const ym = y0 + h / 2 + 22;
    stages.forEach((g, i) => {
      const x = X(i);
      b.stage(x, y0, w, h, g.st, g.sub);
      b.rect(x + 7, y0 + 56, w - 14, 64, { fill: C.panel, c: C.ink, w: 1.6, r: 5 });
      if (g.hw.length === 1) b.text(x + w / 2, y0 + 93, g.hw[0], { sz: 14, b: 2 });
      else b.lines(x + w / 2, y0 + 84, g.hw, { sz: 12.5, b: 0, lh: 17 });
      if (i < 4) {
        const rx = x + w + 10;
        b.preg(rx, y0 - 8, h + 16, regs[i]);
        b.arrow(x + w, ym, rx, ym, { w: 2, head: 7 });
        b.arrow(rx + 20, ym, X(i + 1), ym, { w: 2, head: 7 });
        b.line(rx + 10, y0 + h + 8, rx + 10, 240, { c: C.muted, w: 1.6 });
      }
    });
    b.line(X(0) + w + 20, 240, X(3) + w + 20, 240, { c: C.muted, w: 1.6 });
    b.text(X(0) + w + 20, 262, 'one clock edge loads all four pipeline registers', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    // write-back path
    const xw = X(4) + w / 2, xr = X(1) + w - 15;
    b.wire([[xw, y0], [xw, 26], [xr, 26], [xr, y0 + 48]], { c: ST.WB, w: 2.2, dash: '6 4' });
    b.arrow(xr, y0 + 46, xr, y0 + 56, { c: ST.WB, w: 2.2, head: 8 });
    b.text((xw + xr) / 2, 18, 'result written back to the register file', { sz: 12.5, c: ST.WB });
    return b.svg();
  }

  /* ---------- the worked example: stage delays as given, then the two clock periods to one scale */
  const DELAYS = [200, 150, 250, 300, 100], T_REG = 50;
  function clockGivenFig() {
    const W = 660, H = 138, x0 = 22, k = 0.6;
    const b = A.fig(W, H, 'The logic of one instruction as five bars to scale: IF 200 picoseconds, ID 150, EX 250, MEM 300 and WB 100 picoseconds. Each pipeline register adds 50 picoseconds.');
    const C = b.C;
    b.text(x0, 20, 'the logic delay of each stage, to scale', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    let x = x0;
    DELAYS.forEach((d, i) => {
      const w = d * k, c = ST[STAGES[i]];
      b.tint(x + 1, 32, w - 2, 46, c, { fop: 0.16 });
      b.text(x + w / 2, 51, STAGES[i], { sz: 13.5, b: 2 });
      b.text(x + w / 2, 69, d + ' ps', { sz: 12, b: 0, mono: 1 });
      x += w;
    });
    b.preg(x0, 96, 30, null, { w: T_REG * k });
    b.text(x0 + T_REG * k + 10, 116, 'one pipeline register: 50 ps (clock-to-Q delay + setup time)', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }
  function clockSolvedFig() {
    const W = 744, H = 306, x0 = 22, k = 0.4, bh = 36;
    const tMax = Math.max(...DELAYS), tClk = tMax + T_REG, t1 = DELAYS.reduce((a, v) => a + v, 0) + T_REG;
    const b = A.fig(W, H, 'The two clock periods to one time scale. Without pipelining one period holds all five stages and one register: 1050 picoseconds. Pipelined, each stage gets its own period of 350 picoseconds, the 300 picosecond memory stage plus a 50 picosecond register; the faster stages are idle for the rest of their period. One instruction now takes 5 times 350, that is 1750 picoseconds, but a new one starts every 350 picoseconds.');
    const C = b.C;
    const reg = (x, y) => b.rect(x + 1, y, T_REG * k - 2, bh, { fill: C.panel, c: C.ink, w: 1.8, r: 2 });
    b.text(x0, 22, 'Without pipelining: all five stages and one register in one clock period', { a: 'l', sz: 13, b: 2 });
    let x = x0;
    DELAYS.forEach((d, i) => {
      b.seg(x + 1, 34, d * k - 2, bh, ST[STAGES[i]], STAGES[i], { fop: 0.16, b: 2 });
      x += d * k;
    });
    reg(x, 34);
    b.dim(x0, x0 + t1 * k, 86, '', { c: C.ink });
    b.text(x0 + (t1 * k) / 2, 108, 'T_{1} = 200 + 150 + 250 + 300 + 100 + 50 = ' + t1 + ' ps', { sz: 15.2, b: 0 });
    b.text(x0, 146, 'Pipelined: every stage gets one clock period, as long as the slowest stage plus a register', { a: 'l', sz: 13, b: 2 });
    DELAYS.forEach((d, i) => {
      const xs = x0 + i * tClk * k, w = d * k;
      b.seg(xs + 1, 158, w - 2, bh, ST[STAGES[i]], STAGES[i], { fop: 0.16, b: 2 });
      reg(xs + w, 158);
      const xi = xs + w + T_REG * k, wi = (tClk - d - T_REG) * k;
      if (wi > 2) {
        b.hat(xi + 1, 158, wi - 2, bh, C.muted, { op: 0.5 });
        b.rect(xi + 1, 158, wi - 2, bh, { c: C.muted, w: 1.2, r: 3, dash: '4 3' });
      }
      b.line(xs, 152, xs, 202, { c: C.muted, w: 1.4 });
    });
    b.line(x0 + 5 * tClk * k, 152, x0 + 5 * tClk * k, 202, { c: C.muted, w: 1.4 });
    b.dim(x0 + 3 * tClk * k, x0 + 4 * tClk * k, 210, '', { c: C.ink });
    b.text(x0 + 3.5 * tClk * k, 232, 'T_{clk} = 300 + 50 = ' + tClk + ' ps', { sz: 15.2, b: 0 });
    b.dim(x0, x0 + 5 * tClk * k, 250, 'latency of one instruction: 5 × ' + tClk + ' = ' + 5 * tClk + ' ps', { below: true, sz: 13, c: C.ink, tx: x0 + 1.5 * tClk * k });
    // legend
    b.hat(x0, 282, 26, 16, C.muted, { op: 0.5 });
    b.rect(x0, 282, 26, 16, { c: C.muted, w: 1.2, r: 3, dash: '4 3' });
    b.text(x0 + 34, 295, 'idle: a faster stage waits for the clock', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.rect(x0 + 300, 282, 14, 16, { fill: C.panel, c: C.ink, w: 1.8, r: 2 });
    b.text(x0 + 322, 295, 'pipeline register, 50 ps', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- forwarding paths in front of the ALU */
  function forwardFig() {
    const W = 720, H = 292;
    const b = A.fig(W, H, 'Forwarding (bypassing): multiplexers in front of the two ALU inputs choose between the register value from the ID/EX register, the ALU result waiting in the EX/MEM register, and the value in the MEM/WB register. A forwarding unit compares register numbers and sets the multiplexers.');
    const C = b.C;
    const ym = 144, yw = 168;
    b.preg(40, 60, 172, 'ID/EX');
    b.preg(372, 60, 172, 'EX/MEM');
    b.preg(556, 60, 172, 'MEM/WB');
    const mA = b.mux(150, 77, 60), mB = b.mux(150, 151, 60);
    const alu = b.alu(240, 84, 120);
    // register operands into input 0 of each multiplexer
    [[mA, 'A'], [mB, 'B']].forEach(([m, name]) => {
      const p = m.in(0, 3);
      b.arrow(60, p[1], p[0], p[1], { w: 2, head: 7 });
      b.text(68, p[1] - 7, name, { a: 'l', sz: 12.5, c: C.muted });
    });
    b.arrow(180, alu.a[1], alu.a[0], alu.a[1], { w: 2, head: 7 });
    b.arrow(180, alu.b[1], alu.b[0], alu.b[1], { w: 2, head: 7 });
    b.arrow(alu.out[0], ym, 372, ym, { w: 2, head: 7 });
    // data memory and the way on to MEM/WB
    b.rect(432, 114, 88, 60, { fill: C.panel, c: ST.MEM, w: 2.2, r: 5 });
    b.lines(476, 141, ['data', 'memory'], { sz: 12.5, lh: 16 });
    b.arrow(392, ym, 432, ym, { w: 2, head: 7 });
    b.arrow(520, ym, 556, ym, { w: 2, head: 7 });
    b.arrow(392, 206, 556, 206, { w: 1.6, head: 7, c: C.muted });
    b.arrow(576, yw, 706, yw, { w: 2.2, head: 8, c: ST.WB });
    b.text(706, yw - 9, 'to the register file', { a: 'r', sz: 12.5, c: ST.WB });
    // the two forwarding paths
    const path = (xt, yt, yb, xl, k, col) => {
      b.wire([[xt, yt], [xt, yb], [xl, yb], [xl, mA.in(k, 3)[1]]], { c: col, w: 2.4 });
      b.dot(xt, yt, { r: 3.6, c: col });
      b.arrow(xl, mA.in(k, 3)[1], 150, mA.in(k, 3)[1], { c: col, w: 2.4, head: 7 });
      b.arrow(xl, mB.in(k, 3)[1], 150, mB.in(k, 3)[1], { c: col, w: 2.4, head: 7 });
    };
    path(408, ym, 250, 128, 1, C.accent);
    path(596, yw, 272, 110, 2, C.good);
    b.text(136, 244, 'forward from EX/MEM', { a: 'l', sz: 12.5, c: C.accent });
    b.text(118, 288, 'forward from MEM/WB', { a: 'l', sz: 12.5, c: C.good });
    // forwarding unit and its control lines to the multiplexers
    b.rect(140, 8, 300, 26, { fill: C.panel, c: C.accent, w: 1.8, r: 5 });
    b.text(290, 26, 'forwarding unit: compares register numbers', { sz: 12.5, c: C.accent });
    b.line(165, 34, 165, 79, { c: C.accent, w: 1.6, dash: '4 3', cap: 'butt' });
    b.wire([[198, 34], [198, 140], [165, 140], [165, 153]], { c: C.accent, w: 1.6, dash: '4 3' });
    return b.svg();
  }

  /* ---------- two-bit saturating counter */
  function predictorFig() {
    const st = [['11', 'strongly taken', true], ['10', 'weakly taken', true], ['01', 'weakly not taken', false], ['00', 'strongly not taken', false]];
    const W = 720, H = 180, r = 38, d = 9, y = 84, along = Math.sqrt(r * r - d * d);
    const P = [110, 277, 443, 610];
    const b = A.fig(W, H, 'Two-bit branch predictor: four states 11 strongly taken, 10 weakly taken, 01 weakly not taken and 00 strongly not taken. A taken branch (T) moves one state toward strongly taken, a not-taken branch (N) one state toward strongly not taken. States 11 and 10 predict taken.');
    const C = b.C;
    st.forEach(([code, name, tk], i) => {
      const x = P[i];
      b.circle(x, y, r, { fill: tk ? C.good : C.panel, fop: tk ? 0.14 : 1, c: tk ? C.good : C.ink, w: 2.2 });
      b.text(x, y + 1, code, { sz: 17, b: 2, mono: 1 });
      b.text(x, y + 19, tk ? 'predict T' : 'predict N', { sz: 11.5, c: tk ? C.good : C.muted });
      b.text(x, y + r + 24, name, { sz: 12.5, b: 0, c: C.muted });
    });
    for (let i = 0; i < 3; i++) {
      const x1 = P[i] + along, x2 = P[i + 1] - along, mx = (P[i] + P[i + 1]) / 2;
      b.arrow(x1, y - d, x2, y - d, { c: C.bad, w: 2, head: 8 });
      b.arrow(x2, y + d, x1, y + d, { c: C.good, w: 2, head: 8 });
      b.text(mx, y - d - 8, 'N', { sz: 13, b: 2, c: C.bad });
      b.text(mx, y + d + 18, 'T', { sz: 13, b: 2, c: C.good });
    }
    // self loops: T on 11 (left), N on 00 (right)
    const loop = (x, sg, txt, col) => {
      b.path('M' + (x + sg * (r - 4)) + ',' + (y - 16) + ' C' + (x + sg * (r + 36)) + ',' + (y - 36) + ' ' + (x + sg * (r + 36)) + ',' + (y + 36) + ' ' + (x + sg * (r - 1)) + ',' + (y + 15), { c: col, w: 2 });
      b.arrow(x + sg * (r + 5), y + 23, x + sg * (r - 1), y + 15, { c: col, w: 2, head: 8 });
      b.text(x + sg * (r + 38), y + 5, txt, { sz: 13, b: 2, c: col });
    };
    loop(P[0], -1, 'T', C.good);
    loop(P[3], 1, 'N', C.bad);
    return b.svg();
  }

  /* ---------- the loop branch under a 1-bit and a 2-bit predictor (two runs of a 10-iteration loop, steady state) */
  function loopFig() {
    const runs = 2, n = 10;
    const out = [];
    for (let k = 0; k < runs * n; k++) out.push(k % n !== n - 1); // taken nine times, then not taken
    // 1-bit: predicts the last outcome; it enters with "not taken" from the previous exit of the loop
    let last = false;
    const one = out.map((tk) => {
      const p = last;
      last = tk;
      return p;
    });
    // 2-bit: counter 0..3, predicts taken for 2 and 3; it enters in 10 (weakly taken) after the previous exit
    let cnt = 2;
    const two = out.map((tk) => {
      const p = cnt >= 2;
      cnt = Math.max(0, Math.min(3, cnt + (tk ? 1 : -1)));
      return p;
    });
    const miss = (pred) => pred.filter((p, k) => p !== out[k]).length;
    const W = 720, H = 216, x0 = 150, cw = 27.5, rh = 34;
    const b = A.fig(W, H, 'The branch at the bottom of a 10-iteration loop over two runs of the loop: taken nine times, then not taken. A 1-bit predictor is wrong twice per run, at the exit and at the first iteration of the next run: ' + (runs * n - miss(one)) + ' of ' + runs * n + ' right. A 2-bit counter is wrong only at each exit: ' + (runs * n - miss(two)) + ' of ' + runs * n + ' right.');
    const C = b.C;
    const X = (k) => x0 + k * cw + (k >= n ? 12 : 0);
    for (let q = 0; q < runs; q++) {
      b.dim(X(q * n) + 1, X(q * n + n - 1) + cw - 1, 26, 'run ' + (q + 1) + ' of the loop: iterations 1 to 10', { sz: 12.5 });
    }
    const row = (y, title, sub, vals, ref) => {
      b.text(14, y + 15, title, { a: 'l', sz: 13, b: 2 });
      b.text(14, y + 31, sub, { a: 'l', sz: 12, b: 0, c: C.muted });
      vals.forEach((v, k) => {
        const wrong = ref && v !== ref[k];
        const col = ref ? (wrong ? C.bad : C.muted) : v ? C.good : C.bad;
        b.rect(X(k) + 1.5, y + 3, cw - 3, rh - 6, { fill: wrong || !ref ? col : 'none', fop: wrong ? 0.22 : 0.14, c: col, w: wrong ? 2.2 : 1.4, r: 4 });
        b.text(X(k) + cw / 2, y + rh / 2 + 4.5, v ? 'T' : 'N', { sz: 13, b: wrong || !ref ? 2 : 0, mono: 1, c: wrong ? C.bad : ref ? C.muted : C.ink });
      });
    };
    row(40, 'branch outcome', 'T = taken, N = not', out, null);
    row(40 + rh + 14, '1-bit predicts', runs * n - miss(one) + ' of ' + runs * n + ' right', one, out);
    row(40 + 2 * (rh + 14), '2-bit predicts', runs * n - miss(two) + ' of ' + runs * n + ' right', two, out);
    b.rect(14, 192, 22, 16, { fill: C.bad, fop: 0.22, c: C.bad, w: 2.2, r: 4 });
    b.text(44, 205, 'wrong prediction: the pipeline flushes and loses 2 cycles', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- the CPI example: the instruction mix as given, then the cycles and the time per instruction */
  function cpiGivenFig() {
    const W = 680, H = 172, x0 = 40, k = 6, y = 58, h = 38;
    const b = A.fig(W, H, 'Out of every 100 instructions, 25 are loads, of which 10 are followed at once by an instruction that uses the loaded value; 15 are branches, of which 9 are taken; the other 60 are neither. A load-use pair costs 1 stall cycle, a taken branch 2 cycles.');
    const C = b.C;
    b.text(x0, 20, 'out of every 100 instructions', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    const segs = [[10, C.warn, 0.3], [15, C.warn, 0.1], [9, C.bad, 0.3], [6, C.bad, 0.08], [60, C.muted, 0.06]];
    let x = x0;
    const at = [];
    segs.forEach(([n, c, fop]) => {
      b.seg(x + 1, y, n * k - 2, h, c, String(n), { fop, b: 2, sz: 13.5 });
      at.push(x + (n * k) / 2);
      x += n * k;
    });
    b.dim(x0 + 1, x0 + 25 * k - 1, 46, '25 loads', { sz: 12.5, c: C.warn, b: 1 });
    b.dim(x0 + 25 * k + 1, x0 + 40 * k - 1, 46, '15 branches', { sz: 12.5, c: C.bad, b: 1 });
    b.text(at[4], 42, '60 other instructions', { sz: 12.5, b: 0, c: C.muted });
    b.wire([[at[0], y + h + 3], [at[0], 128]], { c: C.warn, w: 1.6 });
    b.text(at[0] - 12, 144, '10 loads are followed at once by a user of the value: 1 stall each', { a: 'l', sz: 12.5, c: C.warn });
    b.wire([[at[2], y + h + 3], [at[2], 106], [at[2] + 14, 106]], { c: C.bad, w: 1.6 });
    b.text(at[2] + 20, 110, '9 branches are taken: 2 cycles lost each', { a: 'l', sz: 12.5, c: C.bad });
    return b.svg();
  }
  function cpiSolvedFig() {
    const W = 720, H = 268, x0 = 24;
    const lu = 0.25 * 0.4 * 1, br = 0.15 * 0.6 * 2, cpi = 1 + lu + br, tClk = 350, t1 = 1050;
    const f2 = (v) => v.toFixed(2);
    const b = A.fig(W, H, 'Cycles per instruction as a bar: 1.00 for the ideal pipeline plus 0.10 for load-use stalls plus 0.18 for taken branches gives 1.28. Time per instruction: 1050 picoseconds without a pipeline, 350 for the ideal pipeline and 448 picoseconds for this program, a speedup of about 2.34.');
    const C = b.C;
    const k = 380;
    b.text(x0, 22, 'Cycles per instruction', { a: 'l', sz: 13, b: 2 });
    b.seg(x0, 46, k, 36, C.muted, 'ideal pipeline: 1.00', { fop: 0.08, sz: 13 });
    b.seg(x0 + k + 1, 46, lu * k - 1, 36, C.warn, f2(lu), { fop: 0.3, sz: 12, mono: 1 });
    b.seg(x0 + k + lu * k + 1, 46, br * k - 1, 36, C.bad, f2(br), { fop: 0.3, sz: 12, mono: 1 });
    b.text(x0 + cpi * k + 12, 70, '= ' + f2(cpi), { a: 'l', sz: 15, b: 2, mono: 1 });
    b.text(x0 + k + (lu * k) / 2, 38, 'load-use stalls', { a: 'r', sz: 12.5, c: C.warn });
    b.text(x0 + k + lu * k + 6, 38, 'taken branches', { a: 'l', sz: 12.5, c: C.bad });
    b.text(x0 + k + 2, 100, '0.25 × 0.40 × 1', { a: 'r', sz: 12, b: 0, mono: 1, c: C.warn });
    b.text(x0 + k + lu * k + 6, 100, '0.15 × 0.60 × 2', { a: 'l', sz: 12, b: 0, mono: 1, c: C.bad });
    b.text(x0, 140, 'Time per instruction', { a: 'l', sz: 13, b: 2 });
    const xb = 196, kt = 0.42;
    const bars = [['no pipeline', t1, C.muted, t1 + ' ps'], ['ideal pipeline, CPI 1', tClk, C.good, tClk + ' ps'], ['this program, CPI ' + f2(cpi), cpi * tClk, C.accent, f2(cpi) + ' × ' + tClk + ' = ' + Math.round(cpi * tClk) + ' ps']];
    bars.forEach(([name, t, c, txt], i) => {
      const y = 154 + i * 36;
      b.text(xb - 10, y + 19, name, { a: 'r', sz: 12.5, b: 0 });
      b.seg(xb, y + 2, t * kt, 26, c, '', { fop: i === 2 ? 0.3 : 0.14 });
      b.text(xb + t * kt + 10, y + 19.5, txt, { a: 'l', sz: 12.5, mono: 1, b: i === 2 ? 2 : 1, c: i === 2 ? C.accent : C.ink });
    });
    b.text(xb + cpi * tClk * kt + 10, 154 + 2 * 36 + 38, 'speedup ' + t1 + ' / ' + Math.round(cpi * tClk) + ' ≈ ' + f2(t1 / (cpi * tClk)), { a: 'l', sz: 12.5, c: C.accent });
    return b.svg();
  }

  /* ---------- fixed-length against variable-length instructions in the fetch stage */
  function lengthFig() {
    const W = 720, H = 262, x0 = 24, bw = 42, nB = 16, h = 38;
    const b = A.fig(W, H, 'Sixteen bytes of program memory, two ways. With fixed-length instructions of 4 bytes each, the instructions LOAD, ADD, STORE and the next one start at byte 0, 4, 8 and 12: the next address is always PC plus 4. With variable-length instructions of 3, 6, 1, 2 and 4 bytes, the start of each instruction is known only after the length of the one before it has been decoded.');
    const C = b.C;
    const grid = (y) => {
      for (let i = 0; i <= nB; i++) b.line(x0 + i * bw, y + h, x0 + i * bw, y + h + (i % 4 ? 5 : 9), { c: C.muted, w: 1.3 });
    };
    const starts = (y, list) => list.forEach(([n, t, c]) => b.text(x0 + n * bw + (n ? 0 : 1), y + h + 26, t, { a: n ? undefined : 'l', sz: 12.5, mono: 1, b: 1, c }));
    // fixed length
    b.text(x0, 22, 'Fixed length (RISC): every instruction is 4 bytes', { a: 'l', sz: 13, b: 2 });
    ['LOAD R3, [R1]', 'ADD R3, R3, R2', 'STORE R3, [R1]', 'next …'].forEach((t, i) => b.seg(x0 + i * 4 * bw + 1.5, 34, 4 * bw - 3, h, C.good, t, { fop: 0.12, mono: 1, sz: 12.5 }));
    grid(34);
    starts(34, [[0, 'PC', C.good], [4, 'PC + 4', C.good], [8, 'PC + 8', C.good], [12, 'PC + 12', C.good]]);
    b.text(x0, 34 + h + 48, 'every start is known in advance: the fetch stage simply adds 4', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    // variable length
    const y2 = 162;
    b.text(x0, y2 - 12, 'Variable length (CISC): 1 to 15 bytes per instruction', { a: 'l', sz: 13, b: 2 });
    let at = 0;
    const q = [[0, 'PC', C.warn]];
    [3, 6, 1, 2, 4].forEach((n) => {
      b.seg(x0 + at * bw + 1.5, y2, n * bw - 3, h, C.warn, n === 1 ? '1' : n + ' bytes', { fop: 0.14, sz: 12.5 });
      at += n;
      if (at < nB) q.push([at, '?', C.bad]);
    });
    grid(y2);
    starts(y2, q);
    b.text(x0, y2 + h + 48, '?  the next start is known only after the length of this instruction has been decoded', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'pipelining',
    subcategory: 'computer',
    title: 'Pipelining, RISC and CISC',
    summary: 'Overlap the steps of many instructions like a production line: clock period, latency and throughput, the three kinds of hazard and how stalls, forwarding and branch prediction handle them — and why pipelining favors RISC instruction sets.',
    level: 'advanced',
    minutes: 55,
    objectives: [
      'Explain how a pipeline overlaps instructions, and why it raises throughput but not the latency of one instruction',
      'Calculate the clock period, latency, total time and speedup of a k-stage pipeline from its stage delays',
      'Draw a space-time diagram and find structural, data and control hazards in it',
      'Count the stall cycles caused by data dependences (with and without forwarding, including load-use) and by branches under simple prediction schemes',
      'Compare RISC and CISC instruction sets and explain why pipelining favors RISC',
    ],
    references: [
      { book: 'mano', where: 'Chapter 10, sections 10-1 and 10-2 (pipelined datapath, pipelined control, pipeline performance)' },
      { book: 'mano', where: 'Section 10-3 (the RISC processor: data hazards and control hazards)' },
      { book: 'mano', where: 'Sections 10-4 and 10-5 (the CISC processor with microprogrammed control; advanced CPU concepts)' },
      { book: 'merrick', where: 'Chapter 7, fixing timing errors by pipelining' },
      { book: 'maini', where: 'Chapter 13, Microprocessors (13.8 RISC Versus CISC Processors)' },
    ],
    tags: ['pipeline', 'hazard', 'forwarding', 'branch prediction', 'RISC', 'CISC', 'CPI'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture a sandwich shop with four jobs per order: slice the bread, add the filling, toast it, wrap it. If one cook does all four jobs for every order and each job takes a minute, a sandwich leaves the counter every **4 minutes**.\n\n' +
          'Now put four cooks in a row. Each does one job and slides the sandwich to the next. The first sandwich still needs 4 minutes — but from then on a finished sandwich leaves **every minute**. Nobody works faster; four orders are simply being worked on at the same time.\n\n' +
          'A processor does the same with instructions. That is **[[Pipeline|pipelining]]**, and the sandwich shop already shows its rules and its troubles:\n\n' +
          '* The line moves at the pace of its **slowest** station, and passing the plate along costs a little time.\n' +
          '* One sandwich still takes as long as before (its **latency**); what grows is how many leave per minute (the **throughput**).\n' +
          '* Trouble starts when two stations need the same toaster at once, when an order needs something the previous order has not finished, or when nobody knows the next order until a customer decides. These are the three kinds of **hazard**.',
      },
      { type: 'figure', svg: shopFig(), caption: 'The same four jobs, minute by minute. The row of cooks does not make any one sandwich faster; it overlaps them, so that after the first four minutes one is finished every minute.' },
      { type: 'text', md: '## Five stages and the pipeline registers' },
      {
        type: 'text',
        md:
          'Executing one instruction takes a fixed series of steps. A common way to cut them up gives five stages:\n\n' +
          '| Stage | What happens | Hardware used |\n|---|---|---|\n' +
          '| **IF** — instruction fetch | read the instruction at the address in the [[program counter]]; advance the PC | instruction memory, PC adder |\n' +
          '| **ID** — decode | decode the opcode, read the source registers | control logic, [[register file]] (read ports) |\n' +
          '| **EX** — execute | ALU operation, or compute a memory address, or compare for a branch | [[ALU]] |\n' +
          '| **MEM** — memory | a load reads data memory, a store writes it; other instructions pass through | data memory |\n' +
          '| **WB** — write back | write the result into the destination register | register file (write port) |\n\n' +
          'To let five instructions be in five stages at once, each stage hands its results to the next through a **[[Pipeline register|pipeline register]]**: an ordinary edge-triggered register that holds everything the next stage needs — operand values, the destination register number, the control bits. All pipeline registers load on the same clock edge, so on every edge each instruction moves one stage to the right.',
      },
      { type: 'figure', svg: datapathFig(), caption: 'The five stages separated by pipeline registers (named after the stages on each side). The write-back stage returns its result to the register file used by decode.' },
      {
        type: 'callout',
        kind: 'note',
        title: 'You have met this trick before',
        md: 'In [Sequential timing](#lesson-sequential-timing) a slow path was split in two by an extra register so that the clock could run faster: “too slow? pipeline it”. A pipelined processor applies the same idea to the whole datapath — and has to deal with what happens when the pieces depend on each other.',
      },
      { type: 'text', md: '## Clock period, latency and throughput' },
      {
        type: 'text',
        md:
          R`Without pipelining, one instruction passes through all the logic in one long clock period $T_1$, the sum of all stage delays plus one register. With $k$ stages, the clock period only has to cover the **slowest** stage plus the overhead of a pipeline register (clock-to-Q delay and setup time, plus clock skew). The first instruction needs $k$ cycles to come out at the far end; after that one instruction finishes every cycle.`,
      },
      {
        type: 'formula',
        tex: R`T_{clk} = \max(t_1, t_2, \dots, t_k) + t_{reg} \quad t_{latency} = k \cdot T_{clk} \quad t_N = (k + N - 1) \cdot T_{clk}`,
        caption: 'Clock period, latency of one instruction, and the time to run N instructions',
        where: [
          ['T_{clk}', 'clock period of the pipeline'],
          ['t_i', 'logic delay of stage i'],
          ['t_{reg}', 'pipeline-register overhead: clock-to-Q delay + setup time (+ skew)'],
          ['k', 'number of stages'],
          ['N', 'number of instructions, with no stalls'],
        ],
      },
      {
        type: 'formula',
        tex: R`S = \frac{N \cdot T_1}{(k + N - 1) \cdot T_{clk}} \quad S_{\infty} = \frac{T_1}{T_{clk}} < k`,
        caption: 'Speedup over the unpipelined design; for very many instructions it approaches the ratio of the clock periods',
        where: [
          ['T_1', R`$t_1 + t_2 + \dots + t_k + t_{reg}$: time per instruction without pipelining`],
          ['S', 'speedup for N instructions'],
          ['S_{\\infty}', 'limit for very large N'],
        ],
      },
      {
        type: 'text',
        md: R`The [[Speedup|speedup]] can reach $k$ only if every stage is equally slow and the registers cost nothing. Unequal stages and register overhead both eat into it — which is why designers balance stage delays carefully, and why adding ever more stages gives diminishing returns.`,
      },
      {
        type: 'example',
        title: 'A five-stage pipeline with unequal stages',
        problem: 'The five stages of a processor take **200, 150, 250, 300 and 100 ps**. Each pipeline register adds **50 ps**. Find the clock period and frequency with and without pipelining, the latency of one instruction, the time for 100 instructions and the speedup.',
        figure: { svg: clockGivenFig(), caption: 'The five stage delays and the register overhead, drawn to one time scale.' },
        steps: [
          R`Without pipelining: $T_1 = 200 + 150 + 250 + 300 + 100 + 50 = 1050$ ps (952 MHz).`,
          R`Pipelined: $T_{clk} = \max(\dots) + t_{reg} = 300 + 50 = 350$ ps, so $f = 1/350\text{ ps} \approx 2.86$ GHz.`,
          R`Latency: $5 \times 350 = 1750$ ps — **longer** than the 1050 ps of the unpipelined design. Every instruction pays for the slowest stage five times, plus five registers.`,
          R`100 instructions: unpipelined $100 \times 1050 = 105,000$ ps = 105 ns; pipelined $(5 + 99) \times 350 = 36,400$ ps = 36.4 ns.`,
          R`Speedup $S = 105 / 36.4 \approx 2.88$. For very long programs it approaches $1050 / 350 = 3.0$, well short of 5, because the 300 ps stage forces the other four to wait.`,
        ],
        answer: 'T = 350 ps (2.86 GHz) instead of 1050 ps; latency 1750 ps; 100 instructions take 36.4 ns instead of 105 ns: a speedup of 2.88 (limit 3.0).',
        solved: { svg: clockSolvedFig(), caption: 'Both designs to one time scale. The pipelined clock is set by the slowest stage, so the four faster stages sit idle for part of every period — one instruction takes longer, but a new one starts every 350 ps instead of every 1050 ps.' },
      },
      {
        type: 'sim',
        id: 'pipeline-throughput',
        caption: 'The same 1000 ps of logic split into k stages. Raise k, make the stages unequal, add register overhead, and watch the clock period, latency and speedup. The default reproduces the worked example (k = 5, the slowest stage 50 % above average = 300 ps, 50 ps registers).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A four-stage pipeline has stage delays of 120, 180, 150 and 90 ps; each pipeline register adds 20 ps. What is the shortest clock period?',
          answer: 200,
          unit: 'ps',
          tolerance: 0.01,
          calc: '180+20',
          explain: R`The clock must cover the slowest stage plus one register: $T_{clk} = 180 + 20 = 200$ ps. The unpipelined design would need $120 + 180 + 150 + 90 + 20 = 560$ ps per instruction, so the best possible speedup is $560/200 = 2.8$.`,
        },
      },
      { type: 'text', md: '## The space-time diagram' },
      {
        type: 'text',
        md: 'A **space-time diagram** (pipeline diagram) has one row per instruction and one column per clock cycle; each cell says which stage the instruction occupies. Read a column from top to bottom and you see what every stage is doing in that cycle. The first of five independent instructions finishes in cycle 5, and then one more finishes in every cycle — 9 cycles in all, as $(k + N - 1) = 5 + 5 - 1$ predicts.',
      },
      {
        type: 'figure',
        svg: diag(P_IDEAL, { forwarding: true }, {
          label: 'Space-time diagram of five independent instructions: each starts one cycle after the previous one and moves through IF, ID, EX, MEM and WB; the last finishes in cycle 9. In cycle 5 all five stages are busy.',
          band: { cycle: 5, text: 'cycle 5: all five stages are busy' },
        }),
        caption: 'Five independent instructions. Read the outlined column from top to bottom: in cycle 5 the first instruction writes back while the fifth is fetched. From then on one instruction completes every cycle.',
      },
      {
        type: 'text',
        md:
          R`The ideal pipeline completes one instruction per cycle: [[CPI|cycles per instruction]] = 1. Anything that stops an instruction from moving on is a **[[Pipeline hazard|pipeline hazard]]**. The pipeline then inserts a **[[Stall|stall]]** — an empty slot, a *bubble*, that travels down the pipeline like an instruction that does nothing — and CPI rises above 1.`,
      },
      { type: 'text', md: '## Structural hazards: two stages, one resource' },
      {
        type: 'text',
        md: 'A **[[Structural hazard|structural hazard]]** occurs when two instructions need the same piece of hardware in the same cycle. The classic case is a single memory used both for fetching instructions and for loads and stores: in the cycle when a load is in MEM, no instruction can be fetched.',
      },
      {
        type: 'figure',
        svg: diag(P_STRUCT, { forwarding: true, unified: true }, {
          label: 'With one shared memory, the fourth instruction cannot be fetched in cycle 4 because the load uses the memory in its MEM stage; its fetch waits until cycle 5 and all following instructions slip by one cycle: 10 cycles instead of 9.',
          rings: [{ row: 0, cycle: 4 }, { row: 3, cycle: 4 }],
          note: 'Red outlines: in cycle 4 the LOAD (in MEM) and the fetch of OR both need the one memory.',
        }),
        caption: 'One memory for instructions and data: in cycle 4 the LOAD reads data memory, so OR cannot be fetched (dashed cell) and arrives one cycle late — 10 cycles instead of 9.',
      },
      {
        type: 'text',
        md: 'The cure is to duplicate the resource: separate instruction and data memories — in practice separate instruction and data caches — and a register file with enough read and write ports. Real pipelines are designed so that structural hazards hardly ever happen.',
      },
      { type: 'text', md: '## Data hazards: waiting for a result' },
      {
        type: 'text',
        md: 'A **[[Data hazard|data hazard]]** arises when an instruction needs a value that an earlier instruction has not yet written. Here SUB and AND both read R1, which ADD produces:',
      },
      {
        type: 'code',
        lang: 'asm',
        code: 'ADD  R1, R2, R3  ; writes R1 in WB, cycle 5\nSUB  R4, R1, R5  ; wants R1 in cycle 3\nAND  R6, R1, R7  ; wants R1 in cycle 4\nOR   R0, R2, R5  ; independent',
        mark: [2, 3],
        caption: 'A read-after-write (RAW) dependence on R1.',
      },
      {
        type: 'text',
        md:
          'ADD only writes R1 in its WB stage (cycle 5), but SUB reads its registers in ID in cycle 3. Without help, the pipeline must hold SUB in ID until it can read the new value. A common register-file design writes in the first half of a cycle and reads in the second half, so SUB can read R1 in cycle 5 — two **stall** cycles. AND, right behind, is held too and then reads the new R1 without further delay. The four instructions take **10 cycles** instead of 8.',
      },
      {
        type: 'figure',
        svg: diag(P_RAW, { forwarding: false }, {
          label: 'The four instructions without forwarding. ADD writes R1 in its WB stage in cycle 5. SUB is held in ID in cycles 4 and 5 and AND is held in IF; SUB reads R1 in the second half of cycle 5 and executes in cycle 6. The last instruction finishes in cycle 10 instead of cycle 8.',
          rings: [{ row: 0, cycle: 5, c: 'var(--c-good)' }, { row: 1, cycle: 5, c: 'var(--c-good)' }],
          note: 'Green outlines: ADD writes R1 in the first half of cycle 5; SUB, still in ID, reads it in the second half.',
        }),
        caption: 'Without forwarding: SUB waits in ID for two extra cycles (hatched) until ADD has written R1, and everything behind it waits too — 10 cycles instead of 8.',
      },
      {
        type: 'text',
        md:
          '**[[Forwarding]]** (bypassing) avoids most of this wait. ADD’s result already exists at the **end of its EX stage** — it is sitting in the EX/MEM pipeline register long before WB. Multiplexers in front of the ALU take the operand from there (or from MEM/WB, one cycle later) instead of the stale value read from the register file. A small **forwarding unit** compares the source register numbers of the instruction in EX with the destination numbers in EX/MEM and MEM/WB to set the multiplexers. With forwarding, the example runs with no stall at all: 8 cycles.',
      },
      { type: 'figure', svg: forwardFig(), caption: 'Forwarding paths: each ALU input can come from the register file (via ID/EX), from the result of the previous instruction waiting in EX/MEM, or from MEM/WB, which holds the result of the instruction before that or the data of a load.' },
      {
        type: 'figure',
        svg: diag(P_RAW, { forwarding: true }, {
          label: 'The same four instructions with forwarding and no stall. At the start of cycle 4 the result of ADD is forwarded from the EX/MEM register into the EX stage of SUB; at the start of cycle 5 it is forwarded from the MEM/WB register into the EX stage of AND. The last instruction finishes in cycle 8.',
          forward: true,
          cell: 54,
        }),
        caption: 'The same program with forwarding: R1 goes from EX/MEM straight into SUB’s EX stage in cycle 4 and from MEM/WB into AND’s in cycle 5, before ADD has written it back. No stall: 8 cycles.',
      },
      {
        type: 'text',
        md: '**The load-use hazard.** Forwarding cannot travel back in time. A load’s data only arrives at the **end of MEM**, but the very next instruction wants it at the **start of its EX** — in the same cycle. One bubble is unavoidable (two without forwarding):',
      },
      {
        type: 'figure',
        svg: diag(P_LU, { forwarding: true }, {
          label: 'Load-use hazard with forwarding: ADD needs R1 from the load. It is held in ID for one extra cycle (hatched), a bubble enters EX, and R1 is forwarded from MEM/WB when ADD executes in cycle 5. The three instructions take 8 cycles instead of 7.',
          forward: true,
          cell: 54,
        }),
        caption: 'LOAD, then an instruction that uses its result: the data leaves the memory only at the end of cycle 4, so ADD waits one cycle in ID (hatched) even with forwarding; the loaded value is forwarded from MEM/WB into EX in cycle 5.',
      },
      {
        type: 'table',
        head: ['Producer → user', 'Back to back', '1 between', '2+ between'],
        rows: [
          ['ALU result, no forwarding', '2 stalls', '1 stall', '0'],
          ['Load, no forwarding', '2 stalls', '1 stall', '0'],
          ['ALU result, with forwarding', '0', '0', '0'],
          ['Load, with forwarding', '**1 stall**, load-use', '0', '0'],
        ],
        caption: 'Stall cycles for a read-after-write dependence in this five-stage pipeline (operands needed at the start of EX; registers written in the first half of WB and read in the second half of ID).',
      },
      {
        type: 'text',
        md: '**Scheduling.** A compiler can often hide the load-use bubble by moving an independent instruction into the gap. The four instructions below take 10 cycles in the given order (two load-use stalls) and 8 cycles after the second load is moved up — with the same result:',
      },
      {
        type: 'code',
        lang: 'asm',
        code: '; as written: 10 cycles\nLOAD  R1, [R5]\nADD   R2, R1, R3   ; load-use: 1 stall\nLOAD  R4, [R6]\nSUB   R7, R4, R3   ; load-use: 1 stall\n\n; scheduled: 8 cycles\nLOAD  R1, [R5]\nLOAD  R4, [R6]     ; moved into the gap\nADD   R2, R1, R3   ; R1 forwarded (MEM/WB)\nSUB   R7, R4, R3   ; R4 forwarded (MEM/WB)',
        mark: [3, 5, 9],
        caption: 'Reordering independent instructions removes both load-use stalls (with forwarding).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The pipeline has forwarding. `LOAD R2, [R4]` is followed immediately by `ADD R5, R2, R2`. How many stall cycles?',
          choices: ['0', '1', '2', '3'],
          answer: 1,
          fixedOrder: true,
          explain: 'This is the load-use case: the loaded word exists only at the end of MEM, while ADD needs it at the start of EX in the same cycle. One bubble lets the value be forwarded from MEM/WB. Without forwarding it would be 2 stalls (wait for WB).',
        },
      },
      {
        type: 'reveal',
        title: 'Other dependences: write-after-read and write-after-write',
        md: 'Besides read-after-write (RAW, a true dependence), two instructions can conflict when a later one **writes** a register that an earlier one still **reads** (WAR) or also writes (WAW). In this in-order pipeline neither can cause trouble: registers are read early (ID) and written late (WB), always in program order. They matter in processors that execute instructions out of order, which rename registers to remove them.',
      },
      { type: 'text', md: '## Control hazards: which instruction comes next?' },
      {
        type: 'text',
        md:
          'A conditional branch decides the next PC — but in our pipeline the comparison happens in EX, so the outcome is known only at the **end of the branch’s EX stage**, its third clock cycle in the pipe. By then the pipeline has already fetched the next two instructions. This is a **[[Control hazard|control hazard]]**, and the cycles lost on a branch are its **[[Branch penalty|branch penalty]]** (here up to 2). Three simple strategies:\n\n' +
          '* **Stall:** stop fetching as soon as a branch is decoded, until it is resolved. Every branch costs 2 cycles, taken or not.\n' +
          '* **Predict not taken:** keep fetching the following instructions. If the branch is not taken, nothing is lost. If it is taken, the two wrongly fetched instructions are **flushed** (turned into bubbles before they change any register or memory) and fetching restarts at the target: 2 cycles lost.\n' +
          '* **Predict taken:** fetch from the target right away. That needs the target address while the branch is still being fetched, which a small cache of recent branches, the **branch target buffer (BTB)**, provides. A not-taken branch then costs 2 cycles.',
      },
      {
        type: 'figure',
        svg: diag(P_BR, { forwarding: true, branch: 'stall', taken: true }, {
          label: 'Stalling on a branch that is taken: after BNE is fetched in cycle 2, no instruction is fetched in cycles 3 and 4. BNE is resolved at the end of cycle 4 and STORE at the target is fetched in cycle 5. Two cycles are lost.',
          edge: { after: 4, text: 'BNE is resolved at the end of cycle 4' },
        }),
        caption: 'Stall: nothing is fetched while the branch is on its way to the end of EX (dashed cells), then fetching goes on at the right place — here at `skip`. Two cycles lost on every branch.',
      },
      {
        type: 'figure',
        svg: diag(P_BR, { forwarding: true, branch: 'nt', taken: true }, {
          label: 'Predict not taken, branch taken: ADD and OR after the branch are fetched in cycles 3 and 4 and flushed when BNE resolves at the end of cycle 4; STORE at the target is fetched in cycle 5. Two cycles are lost.',
          edge: { after: 4, text: 'BNE is resolved at the end of cycle 4' },
        }),
        caption: 'Predict not taken, and the branch is taken: the two instructions fetched behind BNE are flushed (✕) when it resolves at the end of EX, and fetching restarts at `skip` — a 2-cycle penalty.',
      },
      {
        type: 'text',
        md:
          'Better hardware shrinks the penalty: resolving the branch in ID (with a comparator next to the register file) cuts it to 1 cycle. Older RISC designs (MIPS, SPARC) used a **delayed branch** instead: the instruction right after the branch always executes, and the compiler puts something useful into that *delay slot*.\n\n' +
          '**[[Branch prediction|Dynamic branch prediction]]** learns from history. A **1-bit** predictor remembers the last outcome of each branch. A **2-bit saturating counter** needs two wrong guesses in a row to change its mind, which suits loops: the branch at the bottom of a 10-iteration loop is taken 9 times and then falls through once. A 1-bit predictor misses twice per run of the loop (at the exit, and again at the first iteration of the next run, because it remembered “not taken”); the 2-bit counter only misses at the exit — 90 % instead of 80 % correct.',
      },
      { type: 'figure', svg: predictorFig(), caption: 'A two-bit saturating counter per branch. Taken (T) moves it toward 11, not taken (N) toward 00; the upper two states predict taken.' },
      { type: 'figure', svg: loopFig(), caption: 'The loop branch over two runs of the loop. The 1-bit predictor is wrong at the exit and again at the first iteration of the next run; the 2-bit counter only slips from 11 to 10 at the exit and still predicts taken when the loop starts again.' },
      {
        type: 'sim',
        id: 'pipeline-diagram',
        caption: 'The full bench: a load, two dependent ALU instructions and a branch. Step cycle by cycle and watch the stage band above the diagram — instructions slide through the pipeline registers, bubbles appear on hazards, forwarding paths light up, and flushed instructions turn into bubbles. Switch forwarding off and try the three branch strategies with the branch taken and not taken.',
      },
      { type: 'text', md: '## Putting a number on it: CPI' },
      {
        type: 'formula',
        tex: R`CPI = 1 + f_{lu} \cdot s_{lu} + f_{br} \cdot m \cdot P_{br} \quad t_{instr} = CPI \cdot T_{clk}`,
        caption: 'Average cycles per instruction of a pipeline with load-use stalls and branch penalties',
        where: [
          ['f_{lu}', 'fraction of instructions that are loads followed at once by a user of the loaded value'],
          ['s_{lu}', 'stall cycles per load-use (1 with forwarding)'],
          ['f_{br}', 'fraction of instructions that are branches'],
          ['m', 'fraction of branches that are mispredicted (or that pay the penalty)'],
          ['P_{br}', 'branch penalty in cycles'],
        ],
      },
      {
        type: 'example',
        title: 'Real CPI of the five-stage pipeline',
        problem: 'In a program, 25 % of the instructions are loads and 40 % of those are followed immediately by an instruction that uses the loaded value. 15 % are branches, 60 % of which are taken. The pipeline has forwarding, predicts *not taken* and loses 2 cycles on a taken branch. The clock period is 350 ps (the first worked example). Find the CPI, the average time per instruction and the speedup over the 1050 ps unpipelined design.',
        figure: { svg: cpiGivenFig(), caption: 'The instruction mix as counts out of 100 instructions. Only the two darker groups cost extra cycles.' },
        steps: [
          R`Load-use stalls: $0.25 \times 0.40 \times 1 = 0.10$ cycles per instruction.`,
          R`Branch penalty: only taken branches pay (they are the mispredicted ones): $0.15 \times 0.60 \times 2 = 0.18$ cycles per instruction.`,
          R`$CPI = 1 + 0.10 + 0.18 = 1.28$.`,
          R`Time per instruction: $1.28 \times 350 = 448$ ps. Speedup: $1050 / 448 \approx 2.34$ — less than the ideal 3.0, mostly because of branches.`,
        ],
        answer: 'CPI = 1.28, 448 ps per instruction, a speedup of about 2.34.',
        solved: { svg: cpiSolvedFig(), caption: 'The stalls add 0.28 cycle to every instruction on average, most of it from branches, and the time per instruction grows from the ideal 350 ps to 448 ps.' },
      },
      { type: 'text', md: '## RISC and CISC' },
      {
        type: 'text',
        md: 'How easy it is to pipeline a processor depends a lot on its instruction set. Two design philosophies are usually contrasted:',
      },
      {
        type: 'compare',
        items: [
          {
            title: '[[RISC]] — reduced instruction set computer',
            md: '* Few, simple instructions, most finishing in one pass through the pipeline\n* **Load/store** architecture: only LOAD and STORE touch memory; ALU instructions work on registers\n* **Fixed-length** instructions (typically 32 bits) in a few regular formats\n* Many general-purpose registers (often 32)\n* Few, simple addressing modes\n* **Hardwired** control\n* Examples: ARM, RISC-V, MIPS, Power',
          },
          {
            title: '[[CISC]] — complex instruction set computer',
            md: '* Many instructions, some doing a lot of work (string copy, memory-to-memory arithmetic)\n* ALU instructions may take operands **directly from memory**\n* **Variable-length** instructions (x86: 1 to 15 bytes)\n* Fewer registers (8 in 32-bit x86, 16 in x86-64)\n* Many addressing modes\n* Often **[[Microprogramming|microprogrammed]]** control for the complex instructions\n* Examples: x86, the VAX and 68000 families',
          },
        ],
      },
      {
        type: 'code',
        lang: 'asm',
        code: '; CISC: one instruction, operand in memory\nADD   [R1], R2      ; M[R1] <- M[R1] + R2\n\n; RISC: load, operate, store\nLOAD  R3, [R1]      ; R3 <- M[R1]\nADD   R3, R3, R2    ; R3 <- R3 + R2\nSTORE R3, [R1]      ; M[R1] <- R3',
        mark: [2],
        caption: 'Adding a register to a word in memory. The CISC instruction is shorter to write but reads memory, uses the ALU and writes memory — three different stages’ worth of work in one instruction.',
      },
      { type: 'figure', svg: lengthFig(), caption: 'What the fetch stage sees. With a fixed length the address of the next instruction is known at once, so a new instruction can be fetched every cycle; with variable lengths each instruction has to be partly decoded before the next one can even be found.' },
      {
        type: 'table',
        head: ['Feature', 'Why it helps a pipeline'],
        rows: [
          ['Fixed-length instructions', 'IF always fetches one word; the next PC is known at once; decoding is simple and fast'],
          ['Load/store architecture', 'each instruction touches memory at most once, in MEM — no instruction needs the data memory twice'],
          ['Simple, uniform instructions', 'every instruction fits the same five stages, so one instruction can start every cycle'],
          ['Many registers', 'the compiler keeps values in registers and has room to schedule around load-use and branch delays'],
          ['Hardwired control', 'control signals come straight from decode logic, traveling with the instruction through the pipeline registers'],
        ],
        caption: 'RISC features and the pipeline problems they avoid.',
      },
      {
        type: 'text',
        md: 'CISC programs are smaller and were easy to write by hand in the days of tiny, expensive memories. But variable lengths, memory operands and multi-cycle instructions make a CISC instruction stream hard to pipeline directly. Modern x86 processors therefore **translate** each instruction into simpler RISC-like *micro-operations* (since the mid-1990s) and pipeline those — the CISC instruction set survives for compatibility, the engine inside works like a RISC. Compare the control units in [Control unit](#lesson-control-unit) and the instruction formats in [Instruction sets](#lesson-instruction-sets).',
      },
      {
        type: 'reveal',
        title: 'Beyond five stages',
        md: '* **Deeper pipelines** split the work into more, shorter stages for a faster clock; some processors of the 2000s used 20 to 31 stages. The price is a larger branch penalty and more register overhead.\n* **Superscalar** processors fetch, decode and execute two or more instructions per cycle (CPI below 1), with several ALUs.\n* **Out-of-order execution** lets independent instructions overtake a stalled one; **speculation** executes past predicted branches and throws the work away if the guess was wrong.\n* Modern **branch predictors** combine long histories of many branches and are right far more than 90 % of the time — they have to be, with penalties of 15 cycles or more.',
      },
      {
        type: 'keypoints',
        items: [
          R`A pipeline overlaps the stages of successive instructions. Pipeline registers between the stages, all loaded by one clock, carry each instruction’s data and control bits along.`,
          R`$T_{clk} = \max(t_i) + t_{reg}$; latency $= k \cdot T_{clk}$ (no better than before); $N$ instructions take $(k + N - 1) \cdot T_{clk}$; speedup $\to T_1/T_{clk} < k$.`,
          'Hazards stop the flow: **structural** (two stages need one resource), **data** (a result is not ready yet), **control** (the next instruction is not known yet). Each costs stall cycles (bubbles) and raises CPI above 1.',
          'Forwarding sends a result from EX/MEM or MEM/WB straight to the ALU input. It removes ALU-to-ALU stalls; a load followed at once by a user still costs 1 cycle (load-use), which scheduling can hide.',
          'Branches resolved in EX cost 2 cycles when the pipeline guessed wrong. Stalling pays always; predict-not-taken pays on taken branches; predict-taken (with a BTB) on not-taken ones; dynamic predictors learn each branch’s habit.',
          R`$CPI = 1 + f_{lu} \cdot s_{lu} + f_{br} \cdot m \cdot P_{br}$; time per instruction $= CPI \cdot T_{clk}$.`,
          'RISC (load/store, fixed-length, simple instructions, many registers, hardwired control) is easy to pipeline; CISC processors today translate their instructions into RISC-like micro-operations and pipeline those.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Compared with the same processor without a pipeline, what does a five-stage pipeline improve?',
        choices: [
          'The number of instructions completed per second (throughput)',
          'The time from fetching one instruction to its result (latency)',
          'The number of transistors needed',
          'The number of cycles a single instruction needs',
        ],
        answer: 0,
        explain: 'Instructions overlap, so one can complete every (shorter) cycle: throughput rises. A single instruction still passes through every stage and register, so its latency stays the same or gets a little longer; the pipeline registers add hardware.',
      },
      {
        type: 'numeric',
        q: 'A four-stage pipeline has stage delays of 2.0, 2.5, 1.5 and 2.0 ns, and each pipeline register adds 0.5 ns. How long do 50 instructions take, with no stalls?',
        answer: 159,
        unit: 'ns',
        tolerance: 0.01,
        calc: [{ expr: '2.5+0.5', label: '$T_{clk}$: slowest stage + register, in ns' }, { expr: '(4+50-1)*Ans', label: '$(k + N - 1) \\cdot T_{clk}$' }],
        explain: R`$T_{clk} = 2.5 + 0.5 = 3.0$ ns. $t_N = (k + N - 1) \cdot T_{clk} = (4 + 49) \times 3.0 = 159$ ns. (Unpipelined: $50 \times 8.5 = 425$ ns.)`,
      },
      {
        type: 'tf',
        q: 'In a pipelined processor, each individual instruction finishes sooner than it would in the unpipelined version of the same processor.',
        answer: false,
        explain: 'Latency does not improve: an instruction still goes through every stage, and each stage now takes a full clock period set by the slowest stage plus register overhead. Pipelining wins by finishing more instructions per second.',
      },
      {
        type: 'order',
        q: 'Put the five pipeline stages in the order an instruction passes through them.',
        items: ['IF — fetch the instruction', 'ID — decode and read registers', 'EX — ALU operation or address calculation', 'MEM — read or write data memory', 'WB — write the result to a register'],
        explain: 'Fetch, decode/register read, execute, memory access, write back.',
      },
      {
        type: 'match',
        q: 'Match each situation with the kind of hazard it causes.',
        pairs: [
          ['A load uses the only memory port while an instruction should be fetched', 'Structural hazard'],
          ['SUB needs R1, which the ADD just before it has not written yet', 'Data hazard'],
          ['The pipeline has fetched two instructions behind a branch that turns out to be taken', 'Control hazard'],
        ],
        explain: 'Competition for hardware is structural; waiting for a value is a data hazard; not knowing the next instruction is a control hazard.',
      },
      {
        type: 'numeric',
        q: 'There is **no forwarding**. `ADD R1, R2, R3` is followed immediately by `SUB R4, R1, R5`. How many stall cycles are inserted? (Registers are written in the first half of a cycle and read in the second half.)',
        answer: 2,
        tolerance: 0,
        calc: [{ expr: '5-3', label: 'ADD writes R1 in cycle 5 (its WB); SUB would read it in cycle 3 (its ID)' }],
        explain: 'ADD writes R1 in WB (cycle 5); SUB would read it in ID in cycle 3. SUB is held in ID for cycles 3 and 4 and reads R1 in cycle 5: 2 stalls. With forwarding there would be none.',
      },
      {
        type: 'multi',
        q: 'Which of these reduce the cost of control hazards? (Select all that apply.)',
        choices: [
          'Predicting branches and flushing the wrong instructions only when the guess fails',
          'Deciding branches earlier in the pipeline, for example in ID',
          'Filling a branch delay slot with a useful instruction',
          'A branch target buffer that supplies the target address during fetch',
          'Adding more general-purpose registers',
        ],
        answer: [0, 1, 2, 3],
        explain: 'Prediction, earlier resolution, delay slots and a BTB all reduce the cycles lost per branch. More registers help the compiler with data hazards but do nothing for branches.',
      },
      {
        type: 'mcq',
        q: 'Which feature is typical of a RISC instruction set?',
        choices: [
          'Only load and store instructions access memory',
          'ALU instructions that take both operands directly from memory',
          'Instructions from 1 to 15 bytes long',
          'Microprogrammed control for most instructions',
        ],
        answer: 0,
        explain: 'RISC machines are load/store architectures with fixed-length instructions and hardwired control. Memory operands, variable lengths and microcode are CISC traits.',
      },
      {
        type: 'text',
        q: 'What is the technique called that sends an ALU result from the EX/MEM pipeline register straight to the ALU input of the next instruction, instead of waiting for write-back? (One word.)',
        answer: ['forwarding', 'bypassing', 'forward', 'bypass', 'data forwarding'],
        explain: 'Forwarding (also called bypassing) uses multiplexers in front of the ALU to take operands from EX/MEM or MEM/WB.',
      },
      { type: 'gen', exercise: 'pipeline-timing' },
    ],
  });
})();
