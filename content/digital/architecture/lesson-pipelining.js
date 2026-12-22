/* Digital → Computer design — lesson: Pipelining, RISC and CISC.
 * Every space-time diagram in this file is computed by EL.archKit.pipeline (the same model as the
 * pipeline-diagram bench), so figures, text and sim agree. */
(function () {
  'use strict';
  const R = String.raw;
  const A = EL.archKit;
  const S = A.svg;
  const ST = A.svgStage;
  const MUT = 'var(--c-muted)';
  const ACC = 'var(--c-accent)';
  const DIG = 'var(--c-digital)';
  const GOOD = 'var(--c-good)';
  const PANEL = 'var(--c-panel)';

  const diag = (src, opt, label, nar) => A.pipelineSvg(A.pipeline(A.asm(src), opt), { narrow: nar, label });

  /* ---------- the five-stage pipeline with its pipeline registers */
  function datapathFig(nar) {
    const label = 'A five-stage pipeline: fetch (instruction memory), decode and register read (register file), execute (ALU), memory access (data memory) and write back. Pipeline registers IF/ID, ID/EX, EX/MEM and MEM/WB sit between the stages and are all loaded by the same clock edge. The write-back stage sends its result back to the register file.';
    const stages = [
      { st: 'IF', sub: 'fetch', hw: ['instruction', 'memory'], hwN: 'instruction memory' },
      { st: 'ID', sub: 'decode', hw: ['register file', '(read ports)'], hwN: 'register file' },
      { st: 'EX', sub: 'execute', hw: ['ALU'], hwN: 'ALU' },
      { st: 'MEM', sub: 'memory', hw: ['data', 'memory'], hwN: 'data memory' },
      { st: 'WB', sub: 'write back', hw: ['register file', '(write port)'], hwN: 'register file' },
    ];
    const regs = ['IF/ID', 'ID/EX', 'EX/MEM', 'MEM/WB'];
    if (!nar) {
      const W = 680, H = 250, y0 = 70, h = 120, w = 100;
      let s = S.open(W, H, label);
      const X = (i) => 20 + i * 134;
      stages.forEach((g, i) => {
        const x = X(i), col = ST[g.st];
        s += S.rect(x, y0, w, h, { fill: col, fillOpacity: 0.1, color: col, width: 1.8, rx: 8 });
        s += S.text(x + w / 2, y0 + 20, g.st, { anchor: 'middle', size: 14, weight: 700, color: col });
        s += S.text(x + w / 2, y0 + 37, g.sub, { anchor: 'middle', size: 10.5, color: MUT });
        s += S.rect(x + 10, y0 + 50, w - 20, 54, { fill: PANEL, color: 'var(--c-ink)', width: 1.2, rx: 4 });
        g.hw.forEach((t, k) => (s += S.text(x + w / 2, y0 + 50 + 54 / 2 + 4 + (k - (g.hw.length - 1) / 2) * 15, t, { anchor: 'middle', size: g.hw.length > 1 ? 10.5 : 13, weight: g.hw.length > 1 ? 500 : 700 })));
        if (i < 4) {
          const rx = x + w + 8;
          s += S.rect(rx, 60, 18, 140, { fill: PANEL, color: 'var(--c-ink)', width: 1.6, rx: 2 });
          s += S.poly([[rx + 3, 200], [rx + 9, 191], [rx + 15, 200]], { color: 'var(--c-ink)', width: 1.1 });
          s += S.text(rx + 9, 52, regs[i], { anchor: 'middle', size: 10.5, weight: 700, mono: true });
          s += S.arrow(x + w, y0 + h / 2, rx - 1, y0 + h / 2, { width: 1.6, head: 7 });
          s += S.arrow(rx + 18, y0 + h / 2, X(i + 1) - 1, y0 + h / 2, { width: 1.6, head: 7 });
          s += S.line(rx + 9, 200, rx + 9, 222, { color: MUT, width: 1.2 });
        }
      });
      s += S.line(X(0) + w + 17, 222, X(3) + w + 17, 222, { color: MUT, width: 1.2 });
      s += S.text(X(0) + w + 8, 238, 'one clock loads all pipeline registers together', { size: 10.5, color: MUT });
      // write-back path
      const xw = X(4) + w / 2, xr = X(1) + 82;
      s += S.path('M' + xw + ',' + y0 + ' L' + xw + ',22 L' + xr + ',22', { color: ST.WB, width: 1.8, dash: '5 3' });
      s += S.arrow(xr, 22, xr, y0 + 49, { color: ST.WB, width: 1.8, head: 7 });
      s += S.text((xw + xr) / 2, 16, 'result written back to the register file', { anchor: 'middle', size: 10.5, color: ST.WB, weight: 700 });
      return s + S.close();
    }
    const W = 340, h = 50, gap = 30, x = 14, w = 230;
    const Y = (i) => 14 + i * (h + gap);
    const H = Y(4) + h + 16;
    let s = S.open(W, H, label);
    stages.forEach((g, i) => {
      const y = Y(i), col = ST[g.st];
      s += S.rect(x, y, w, h, { fill: col, fillOpacity: 0.1, color: col, width: 1.8, rx: 7 });
      s += S.text(x + 10, y + 21, g.st, { size: 13.5, weight: 700, color: col });
      s += S.text(x + 10, y + 39, g.sub, { size: 10, color: MUT });
      s += S.text(x + w - 10, y + 30, g.hwN, { anchor: 'end', size: 11.5, weight: 700 });
      if (i < 4) {
        const ry = y + h + 8;
        s += S.rect(x, ry, w, 14, { fill: PANEL, color: 'var(--c-ink)', width: 1.4, rx: 2 });
        s += S.text(x + w / 2, ry + 11, regs[i] + ' register', { anchor: 'middle', size: 9.5, weight: 700, mono: true });
        s += S.line(x + w, ry + 7, 262, ry + 7, { color: MUT, width: 1.1 });
      }
    });
    s += S.line(262, Y(0) + h + 15, 262, Y(3) + h + 15, { color: MUT, width: 1.1 });
    s += S.text(256, Y(0) + h - 2, 'clock', { size: 9.5, color: MUT });
    // write back: from WB up to ID along the right edge
    const yw = Y(4) + h / 2, yr = Y(1) + h / 2;
    s += S.path('M' + (x + w) + ',' + yw + ' L300,' + yw + ' L300,' + yr, { color: ST.WB, width: 1.8, dash: '5 3' });
    s += S.arrow(300, yr, x + w + 2, yr, { color: ST.WB, width: 1.8, head: 7 });
    s += S.text(306, (yw + yr) / 2 - 6, 'write', { size: 10, weight: 700, color: ST.WB });
    s += S.text(306, (yw + yr) / 2 + 8, 'back', { size: 10, weight: 700, color: ST.WB });
    return s + S.close();
  }

  /* ---------- forwarding paths in front of the ALU */
  function forwardFig(nar) {
    const p = nar
      ? { W: 360, H: 262, idex: 14, mx: 74, mw: 22, a0: 120, a1: 162, exmem: 192, d0: 220, d1: 272, memwb: 292, out: 352, fx: 62, fm: 52, sz: 9.5 }
      : { W: 620, H: 262, idex: 30, mx: 122, mw: 30, a0: 200, a1: 260, exmem: 320, d0: 370, d1: 450, memwb: 480, out: 600, fx: 104, fm: 90, sz: 10.5 };
    const label = 'Forwarding (bypassing): multiplexers in front of the two ALU inputs choose between the register value from the ID/EX register, the ALU result waiting in the EX/MEM register, and the value in the MEM/WB register. A forwarding unit compares register numbers and sets the multiplexers.';
    let s = S.open(p.W, p.H, label);
    const reg = (x, name) => {
      s += S.rect(x, 52, 16, 168, { fill: PANEL, color: 'var(--c-ink)', width: 1.6, rx: 2 });
      s += S.text(x + 8, 46, name, { anchor: 'middle', size: p.sz, weight: 700, mono: true });
    };
    reg(p.idex, 'ID/EX');
    reg(p.exmem, 'EX/MEM');
    reg(p.memwb, 'MEM/WB');
    // muxes (3 inputs each)
    const mux = (yt) => {
      s += S.poly([[p.mx, yt], [p.mx + p.mw, yt + 10], [p.mx + p.mw, yt + 50], [p.mx, yt + 60]], { fill: PANEL, color: 'var(--c-ink)', width: 1.4 });
    };
    mux(62);
    mux(152);
    // register operands into input 0
    s += S.arrow(p.idex + 16, 74, p.mx - 1, 74, { width: 1.5, head: 6 });
    s += S.arrow(p.idex + 16, 164, p.mx - 1, 164, { width: 1.5, head: 6 });
    s += S.text(p.idex + 21, 68, 'A', { size: 10, color: MUT, weight: 700 });
    s += S.text(p.idex + 21, 158, 'B', { size: 10, color: MUT, weight: 700 });
    // ALU
    const ym = 125;
    s += S.poly([[p.a0, 66], [p.a1, 100], [p.a1, 150], [p.a0, 184], [p.a0, 138], [p.a0 + 12, ym], [p.a0, 112]], { fill: PANEL, color: ST.EX, width: 1.8 });
    s += S.text((p.a0 + p.a1) / 2 + 6, ym + 5, 'ALU', { anchor: 'middle', size: nar ? 11 : 13, weight: 700, color: ST.EX });
    s += S.arrowPath([[p.mx + p.mw, 92], [p.a0 - 1, 92]], { width: 1.5, head: 6 });
    s += S.arrowPath([[p.mx + p.mw, 182], [(p.mx + p.mw + p.a0) / 2, 182], [(p.mx + p.mw + p.a0) / 2, 160], [p.a0 - 1, 160]], { width: 1.5, head: 6 });
    s += S.arrow(p.a1, ym, p.exmem - 1, ym, { width: 1.6, head: 6 });
    // data memory and the path to MEM/WB
    s += S.rect(p.d0, 100, p.d1 - p.d0, 50, { fill: PANEL, color: ST.MEM, width: 1.6, rx: 4 });
    s += S.text((p.d0 + p.d1) / 2, 121, 'data', { anchor: 'middle', size: p.sz, weight: 700 });
    s += S.text((p.d0 + p.d1) / 2, 136, nar ? 'mem.' : 'memory', { anchor: 'middle', size: p.sz, weight: 700 });
    s += S.arrow(p.exmem + 16, ym, p.d0 - 1, ym, { width: 1.5, head: 6 });
    s += S.arrow(p.d1, ym, p.memwb - 1, ym, { width: 1.5, head: 6 });
    s += S.arrowPath([[p.exmem + 16, 192], [p.memwb - 1, 192]], { width: 1.2, head: 6, color: MUT });
    s += S.arrow(p.memwb + 16, 160, p.out, 160, { width: 1.6, head: 7, color: ST.WB });
    s += S.text(p.out, 152, nar ? 'to WB' : 'to the register file', { anchor: 'end', size: p.sz, color: ST.WB, weight: 700 });
    // forwarding paths
    const tapX = p.exmem + 16 + (nar ? 8 : 14);
    s += S.path('M' + tapX + ',' + ym + ' L' + tapX + ',232 L' + p.fx + ',232 L' + p.fx + ',92', { color: ACC, width: 2 });
    s += S.circle(tapX, ym, 2.8, { fill: ACC, color: ACC });
    s += S.arrow(p.fx, 92, p.mx - 1, 92, { color: ACC, width: 2, head: 6 });
    s += S.arrow(p.fx, 182 - 0, p.mx - 1, 182 - 0, { color: ACC, width: 2, head: 6 });
    const tapM = p.memwb + 16 + (nar ? 10 : 18);
    s += S.path('M' + tapM + ',160 L' + tapM + ',248 L' + p.fm + ',248 L' + p.fm + ',108', { color: GOOD, width: 2 });
    s += S.circle(tapM, 160, 2.8, { fill: GOOD, color: GOOD });
    s += S.arrow(p.fm, 108, p.mx - 1, 108, { color: GOOD, width: 2, head: 6 });
    s += S.arrow(p.fm, 198, p.mx - 1, 198, { color: GOOD, width: 2, head: 6 });
    s += S.text(p.fx + 8, 227, nar ? 'from EX/MEM' : 'forward from EX/MEM (previous result)', { size: p.sz, weight: 700, color: ACC });
    s += S.text(p.fx + 8, 243, nar ? 'from MEM/WB' : 'forward from MEM/WB (load data)', { size: p.sz, weight: 700, color: GOOD });
    // forwarding unit
    s += S.rect(p.mx - 6, 8, nar ? 104 : 226, 24, { fill: PANEL, color: ACC, width: 1.4, rx: 4 });
    s += S.text(p.mx + 4, 24, nar ? 'forwarding unit' : 'forwarding unit (compares registers)', { size: p.sz, weight: 700, color: ACC });
    s += S.line(p.mx + 10, 32, p.mx + 10, 64, { color: ACC, width: 1.2, dash: '3 3' });
    s += S.path('M' + (p.mx + p.mw + 6) + ',32 L' + (p.mx + p.mw + 6) + ',140 L' + (p.mx + 10) + ',140 L' + (p.mx + 10) + ',154', { color: ACC, width: 1.2, dash: '3 3' });
    return s + S.close();
  }

  /* ---------- two-bit saturating counter */
  function predictorFig(nar) {
    const label = 'Two-bit branch predictor: four states 11 strongly taken, 10 weakly taken, 01 weakly not taken and 00 strongly not taken. A taken branch (T) moves one state toward strongly taken, a not-taken branch (N) one state toward strongly not taken. States 11 and 10 predict taken.';
    const st = [
      ['11', 'strongly taken', true],
      ['10', 'weakly taken', true],
      ['01', 'weakly not taken', false],
      ['00', 'strongly not taken', false],
    ];
    const r = 34, d = 8, along = Math.sqrt(r * r - d * d);
    const W = nar ? 340 : 660, H = nar ? 300 : 178;
    const P = nar ? [[86, 92], [254, 92], [254, 220], [86, 220]] : [[90, 92], [250, 92], [410, 92], [570, 92]];
    let s = S.open(W, H, label);
    st.forEach(([code, name, tk], i) => {
      const [x, y] = P[i];
      s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" style="fill:' + (tk ? 'var(--c-good);fill-opacity:0.14' : PANEL) + ';stroke:' + (tk ? GOOD : 'var(--c-ink)') + ';stroke-width:1.8"/>';
      s += S.text(x, y + 2, code, { anchor: 'middle', size: 15, weight: 700, mono: true });
      s += S.text(x, y + 17, tk ? 'predict T' : 'predict N', { anchor: 'middle', size: 9.5, color: tk ? GOOD : MUT, weight: 700 });
      const ny = nar ? (i < 2 ? y - r - 10 : y + r + 18) : y + r + 20;
      s += S.text(x, ny, name, { anchor: 'middle', size: 10.5, color: MUT });
    });
    // parallel arrow pair between two circle centers: N goes from a to b, T from b to a
    const pair = (a, b) => {
      const [x1, y1] = P[a], [x2, y2] = P[b];
      const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
      // N on the left of the direction a→b, T on the right
      const n1 = [x1 + ux * along - nx * d, y1 + uy * along - ny * d], n2 = [x2 - ux * along - nx * d, y2 - uy * along - ny * d];
      const t1 = [x2 - ux * along + nx * d, y2 - uy * along + ny * d], t2 = [x1 + ux * along + nx * d, y1 + uy * along + ny * d];
      s += S.arrow(n1[0], n1[1], n2[0], n2[1], { color: 'var(--c-bad)', width: 1.6, head: 7 });
      s += S.arrow(t1[0], t1[1], t2[0], t2[1], { color: GOOD, width: 1.6, head: 7 });
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      s += S.text(mx - nx * 20, my - ny * 20 + 4, 'N', { anchor: 'middle', size: 11, weight: 700, color: 'var(--c-bad)' });
      s += S.text(mx + nx * 20, my + ny * 20 + 4, 'T', { anchor: 'middle', size: 11, weight: 700, color: GOOD });
    };
    pair(0, 1);
    pair(1, 2);
    pair(2, 3);
    // self loops: T on 11, N on 00 (on the outer left side)
    const loop = (i, txt, col) => {
      const [x, y] = P[i];
      s += S.path('M' + (x - r + 4) + ',' + (y - 16) + ' C' + (x - r - 34) + ',' + (y - 34) + ' ' + (x - r - 34) + ',' + (y + 34) + ' ' + (x - r + 2) + ',' + (y + 14), { color: col, width: 1.6 });
      s += S.arrow(x - r - 4, y + 22, x - r + 1, y + 15, { color: col, width: 1.6, head: 7 });
      s += S.text(x - r - 34, y + 4, txt, { anchor: 'middle', size: 11, weight: 700, color: col });
    };
    loop(0, 'T', GOOD);
    if (nar) loop(3, 'N', 'var(--c-bad)');
    else {
      const [x, y] = P[3];
      s += S.path('M' + (x + r - 4) + ',' + (y - 16) + ' C' + (x + r + 34) + ',' + (y - 34) + ' ' + (x + r + 34) + ',' + (y + 34) + ' ' + (x + r - 2) + ',' + (y + 14), { color: 'var(--c-bad)', width: 1.6 });
      s += S.arrow(x + r + 4, y + 22, x + r - 1, y + 15, { color: 'var(--c-bad)', width: 1.6, head: 7 });
      s += S.text(x + r + 34, y + 4, 'N', { anchor: 'middle', size: 11, weight: 700, color: 'var(--c-bad)' });
    }
    return s + S.close();
  }

  // the programs used in the figures (checked in the scratch scripts against the same model)
  const P_IDEAL = ['ADD R1, R2, R3', 'SUB R4, R5, R6', 'AND R7, R2, R5', 'OR R3, R5, R6', 'ADD R6, R2, #4'];
  const P_STRUCT = ['LOAD R1, [R6]', 'ADD R2, R3, R4', 'SUB R5, R3, R4', 'OR R7, R3, R4', 'AND R0, R3, R4'];
  const P_RAW = ['ADD R1, R2, R3', 'SUB R4, R1, R5', 'AND R6, R1, R7', 'OR R0, R2, R5'];
  const P_LU = ['LOAD R1, [R2]', 'ADD R3, R1, R4', 'OR R5, R6, R7'];
  const P_BR = ['SUB R3, R3, #1', 'BNE R3, R0, skip', 'ADD R1, R1, R2', 'OR R4, R1, R5', 'AND R6, R1, R2', 'skip: STORE R1, [R7]', 'ADD R7, R7, #1'];
  A.LESSON_PIPE = { P_IDEAL, P_STRUCT, P_RAW, P_LU, P_BR }; // for the verification scripts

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
      { type: 'figure', svg: datapathFig(false), svgNarrow: datapathFig(true), caption: 'The five stages separated by pipeline registers (named after the stages on each side). The write-back stage returns its result to the register file used by decode.' },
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
        steps: [
          R`Without pipelining: $T_1 = 200 + 150 + 250 + 300 + 100 + 50 = 1050$ ps (952 MHz).`,
          R`Pipelined: $T_{clk} = \max(\dots) + t_{reg} = 300 + 50 = 350$ ps, so $f = 1/350\text{ ps} \approx 2.86$ GHz.`,
          R`Latency: $5 \times 350 = 1750$ ps — **longer** than the 1050 ps of the unpipelined design. Every instruction pays for the slowest stage five times, plus five registers.`,
          R`100 instructions: unpipelined $100 \times 1050 = 105,000$ ps = 105 ns; pipelined $(5 + 99) \times 350 = 36,400$ ps = 36.4 ns.`,
          R`Speedup $S = 105 / 36.4 \approx 2.88$. For very long programs it approaches $1050 / 350 = 3.0$, well short of 5, because the 300 ps stage forces the other four to wait.`,
        ],
        answer: 'T = 350 ps (2.86 GHz) instead of 1050 ps; latency 1750 ps; 100 instructions take 36.4 ns instead of 105 ns: a speedup of 2.88 (limit 3.0).',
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
        svg: diag(P_IDEAL, { forwarding: true }, 'Space-time diagram of five independent instructions: each starts one cycle after the previous one and moves through IF, ID, EX, MEM and WB; the last finishes in cycle 9.', false),
        svgNarrow: diag(P_IDEAL, { forwarding: true }, 'Space-time diagram of five independent instructions finishing in cycle 9.', true),
        caption: 'Five independent instructions. From cycle 5 on, all five stages are busy and one instruction completes every cycle.',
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
        svg: diag(P_STRUCT, { forwarding: true, unified: true }, 'With one shared memory, the fourth instruction cannot be fetched in cycle 4 because the load uses the memory in its MEM stage; its fetch waits until cycle 5 and all following instructions slip by one cycle: 10 cycles instead of 9.', false),
        svgNarrow: diag(P_STRUCT, { forwarding: true, unified: true }, 'Shared memory: the fourth fetch waits one cycle for the load; 10 cycles instead of 9.', true),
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
          'ADD only writes R1 in its WB stage (cycle 5), but SUB reads its registers in ID in cycle 3. Without help, the pipeline must hold SUB in ID until it can read the new value. A common register-file design writes in the first half of a cycle and reads in the second half, so SUB can read R1 in cycle 5 — two **stall** cycles. AND, right behind, is held too and then reads the new R1 without further delay. The four instructions take **10 cycles** instead of 8.\n\n' +
          '**[[Forwarding]]** (bypassing) avoids most of this wait. ADD’s result already exists at the **end of its EX stage** — it is sitting in the EX/MEM pipeline register long before WB. Multiplexers in front of the ALU take the operand from there (or from MEM/WB, one cycle later) instead of the stale value read from the register file. A small **forwarding unit** compares the source register numbers of the instruction in EX with the destination numbers in EX/MEM and MEM/WB to set the multiplexers. With forwarding, the example runs with no stall at all: 8 cycles.',
      },
      { type: 'figure', svg: forwardFig(false), svgNarrow: forwardFig(true), caption: 'Forwarding paths: the ALU inputs can come from the register file (via ID/EX), from the result waiting in EX/MEM, or from MEM/WB.' },
      {
        type: 'text',
        md: '**The load-use hazard.** Forwarding cannot travel back in time. A load’s data only arrives at the **end of MEM**, but the very next instruction wants it at the **start of its EX** — in the same cycle. One bubble is unavoidable (two without forwarding):',
      },
      {
        type: 'figure',
        svg: diag(P_LU, { forwarding: true }, 'Load-use hazard with forwarding: ADD needs R1 from the load. It is held in ID for one extra cycle (hatched), a bubble enters EX, and R1 is forwarded from MEM/WB when ADD executes in cycle 5. The three instructions take 8 cycles instead of 7.', false),
        svgNarrow: diag(P_LU, { forwarding: true }, 'Load-use hazard: one stall cycle even with forwarding; 8 cycles instead of 7.', true),
        caption: 'LOAD then an instruction that uses its result: ADD waits one cycle in ID (hatched) even with forwarding; the loaded value is forwarded from MEM/WB into EX in cycle 5.',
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
        svg: diag(P_BR, { forwarding: true, branch: 'nt', taken: true }, 'Predict not taken, branch taken: ADD and OR after the branch are fetched in cycles 3 and 4 and flushed when BNE resolves at the end of cycle 4; STORE at the target is fetched in cycle 5. Two cycles are lost.', false),
        svgNarrow: diag(P_BR, { forwarding: true, branch: 'nt', taken: true }, 'Predict not taken, branch taken: two flushed instructions, two cycles lost.', true),
        caption: 'Predict not taken, and the branch is taken: the two instructions fetched behind BNE are flushed (✕) when it resolves at the end of EX, and fetching restarts at `skip` — a 2-cycle penalty.',
      },
      {
        type: 'text',
        md:
          'Better hardware shrinks the penalty: resolving the branch in ID (with a comparator next to the register file) cuts it to 1 cycle. Older RISC designs (MIPS, SPARC) used a **delayed branch** instead: the instruction right after the branch always executes, and the compiler puts something useful into that *delay slot*.\n\n' +
          '**[[Branch prediction|Dynamic branch prediction]]** learns from history. A **1-bit** predictor remembers the last outcome of each branch. A **2-bit saturating counter** needs two wrong guesses in a row to change its mind, which suits loops: the branch at the bottom of a 10-iteration loop is taken 9 times and then falls through once. A 1-bit predictor misses twice per run of the loop (at the exit, and again at the first iteration of the next run, because it remembered “not taken”); the 2-bit counter only misses at the exit — 90 % instead of 80 % correct.',
      },
      { type: 'figure', svg: predictorFig(false), svgNarrow: predictorFig(true), caption: 'A two-bit saturating counter per branch. Taken (T) moves it toward 11, not taken (N) toward 00; the upper two states predict taken.' },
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
        steps: [
          R`Load-use stalls: $0.25 \times 0.40 \times 1 = 0.10$ cycles per instruction.`,
          R`Branch penalty: only taken branches pay (they are the mispredicted ones): $0.15 \times 0.60 \times 2 = 0.18$ cycles per instruction.`,
          R`$CPI = 1 + 0.10 + 0.18 = 1.28$.`,
          R`Time per instruction: $1.28 \times 350 = 448$ ps. Speedup: $1050 / 448 \approx 2.34$ — less than the ideal 3.0, mostly because of branches.`,
        ],
        answer: 'CPI = 1.28, 448 ps per instruction, a speedup of about 2.34.',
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
