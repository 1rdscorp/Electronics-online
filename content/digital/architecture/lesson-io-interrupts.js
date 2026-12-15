/* Digital → Computer design — lesson: Input/output and interrupts.
 * The numbers quoted for the sims come from EL.archKit.ioSchedule and the interrupt-sequence model
 * (checked in the scratch scripts); the stack picture matches the interrupt-sequence sim. */
(function () {
  'use strict';
  const R = String.raw;
  const A = EL.archKit;
  const S = A.svg;
  const INK = 'var(--c-ink)';
  const MUT = 'var(--c-muted)';
  const ACC = 'var(--c-accent)';
  const GOOD = 'var(--c-good)';
  const BAD = 'var(--c-bad)';
  const WARN = 'var(--c-warn)';
  const ANA = 'var(--c-analog)';
  const FIELD = 'var(--c-field)';
  const PANEL = 'var(--c-panel)';

  const box = (x, y, w, h, title, sub, o = {}) => {
    let s = S.rect(x, y, w, h, { fill: o.fill || PANEL, fillOpacity: o.fillOpacity, color: o.color || INK, width: o.width || 1.5, rx: o.rx == null ? 6 : o.rx });
    const cy = y + h / 2 + (sub ? -3 : 4);
    if (title) s += S.text(x + w / 2, cy, title, { anchor: 'middle', size: o.size || 12.5, weight: 700, color: o.titleColor || INK });
    if (sub) s += S.text(x + w / 2, cy + 15, sub, { anchor: 'middle', size: o.subSize || 10, color: MUT, mono: !!o.mono });
    return s;
  };

  /* ---------- CPU, bus and an I/O interface with its registers */
  function interfaceFig(nar) {
    const label = 'A processor connected through address, data and control lines to an I/O interface. The interface contains an address decoder that recognises the addresses FF00 to FF03, and a data register at FF00, a status register at FF01 and a control register at FF02. On the other side it connects to a keyboard. The interface can raise an interrupt request line back to the processor.';
    if (!nar) {
      const W = 680, H = 262;
      let s = S.open(W, H, label);
      s += box(20, 50, 100, 150, 'CPU', null, { size: 16 });
      const lines = [[78, 'address (16 bits)'], [126, 'data (8 bits)'], [174, 'control: RD, WR']];
      lines.forEach(([y, t], i) => {
        if (i === 1) s += S.line(120, y, 296, y, { width: 2.4 }) + S.poly([[300, y], [292, y - 5], [292, y + 5]], { fill: INK, color: INK }) + S.poly([[120, y], [128, y - 5], [128, y + 5]], { fill: INK, color: INK });
        else s += S.arrow(120, y, 300, y, { width: i === 0 ? 2.4 : 1.6, head: 8 });
        s += S.text(132, y - 7, t, { size: 10.5, color: MUT });
      });
      // the interface
      s += S.rect(300, 34, 236, 188, { fill: ACC, fillOpacity: 0.05, color: ACC, width: 1.6, rx: 9 });
      s += S.text(418, 24, 'I/O interface (keyboard port)', { anchor: 'middle', size: 11.5, weight: 700, color: ACC });
      s += box(316, 52, 204, 40, 'address decoder', 'FF00–FF03 selects this port', { size: 11.5, subSize: 9.5 });
      const regs = [['data', 'FF00'], ['status', 'FF01'], ['control', 'FF02']];
      regs.forEach(([n, a], i) => (s += box(316 + i * 70, 112, 64, 46, n, a, { size: 11, subSize: 9.5, mono: true })));
      s += S.arrow(418, 92, 418, 111, { width: 1.3, head: 6, color: MUT });
      s += S.text(424, 105, 'select', { size: 9.5, color: MUT });
      s += S.text(418, 182, 'reading data clears “ready”', { anchor: 'middle', size: 9.5, color: MUT });
      s += S.text(418, 196, 'in the status register', { anchor: 'middle', size: 9.5, color: MUT });
      // the device
      s += box(584, 88, 82, 78, 'keyboard', null, { size: 12 });
      s += S.arrow(584, 114, 537, 114, { width: 1.6, head: 7 });
      s += S.text(560, 107, 'code', { anchor: 'middle', size: 9.5, color: MUT });
      s += S.arrow(584, 146, 537, 146, { width: 1.6, head: 7 });
      s += S.text(560, 139, 'strobe', { anchor: 'middle', size: 9.5, color: MUT });
      // interrupt request back to the CPU
      s += S.path('M418,222 L418,244 L70,244', { color: BAD, width: 1.8 });
      s += S.arrow(70, 244, 70, 201, { color: BAD, width: 1.8, head: 7 });
      s += S.text(244, 238, 'IRQ: interrupt request', { anchor: 'middle', size: 10.5, weight: 700, color: BAD });
      return s + S.close();
    }
    const W = 340, H = 356;
    let s = S.open(W, H, label);
    s += box(14, 10, 280, 40, 'CPU', null, { size: 14 });
    const xs = [[70, 'address'], [150, 'data'], [222, 'control']];
    xs.forEach(([x, t], i) => {
      s += S.arrow(x, 50, x, 96, { width: i === 2 ? 1.5 : 2.2, head: 7 });
      if (i === 1) s += S.poly([[x, 50], [x - 5, 58], [x + 5, 58]], { fill: INK, color: INK });
      s += S.text(x + 6, 76, t, { size: 9.5, color: MUT });
    });
    s += S.rect(14, 96, 280, 176, { fill: ACC, fillOpacity: 0.05, color: ACC, width: 1.5, rx: 8 });
    s += S.text(24, 112, 'I/O interface (keyboard port)', { size: 10.5, weight: 700, color: ACC });
    s += box(28, 120, 252, 38, 'address decoder', 'FF00–FF03 selects this port', { size: 11, subSize: 9 });
    [['data', 'FF00'], ['status', 'FF01'], ['control', 'FF02']].forEach(([n, a], i) => (s += box(28 + i * 86, 172, 80, 44, n, a, { size: 10.5, subSize: 9, mono: true })));
    s += S.text(154, 236, 'reading data clears “ready”', { anchor: 'middle', size: 9, color: MUT });
    s += S.text(154, 249, 'in the status register', { anchor: 'middle', size: 9, color: MUT });
    s += box(74, 306, 160, 40, 'keyboard', null, { size: 12 });
    s += S.arrow(120, 306, 120, 273, { width: 1.5, head: 6 });
    s += S.text(114, 294, 'code', { anchor: 'end', size: 9, color: MUT });
    s += S.arrow(190, 306, 190, 273, { width: 1.5, head: 6 });
    s += S.text(196, 294, 'strobe', { size: 9, color: MUT });
    s += S.path('M294,200 L318,200 L318,30', { color: BAD, width: 1.7 });
    s += S.arrow(318, 30, 295, 30, { color: BAD, width: 1.7, head: 6 });
    s += S.text(326, 130, 'IRQ', { size: 10, weight: 700, color: BAD, anchor: 'middle' });
    return s + S.close();
  }

  /* ---------- source-initiated handshake */
  function handshakeFig(nar) {
    const label = 'Timing of a source-initiated handshake. 1: the source puts data on the bus and raises DATA VALID. 2: the destination takes the data and raises DATA ACCEPTED. 3: the source drops DATA VALID and may remove the data. 4: the destination drops DATA ACCEPTED, ready for the next transfer.';
    const W = nar ? 340 : 680, H = 214;
    const x0 = nar ? 104 : 190, x1 = W - 12;
    const X = (t) => x0 + ((x1 - x0) * t) / 100; // time 0..100
    const lab = nar ? [['DATA', '(bus)'], ['DATA VALID', '(source)'], ['ACCEPTED', '(destination)']] : [['DATA', 'bus, from the source'], ['DATA VALID', 'from the source'], ['DATA ACCEPTED', 'from the destination']];
    const rows = [52, 112, 168];
    const hi = (y) => y - 14, lo = (y) => y + 14;
    let s = S.open(W, H, label);
    rows.forEach((y, i) => {
      s += S.text(8, y - 1, lab[i][0], { size: nar ? 10.5 : 12, weight: 700 });
      s += S.text(8, y + 13, lab[i][1], { size: nar ? 9 : 10, color: MUT });
    });
    // data bus: invalid - valid - invalid
    const d0 = 8, d1 = 14, d2 = 72, d3 = 78;
    const yb = rows[0];
    s += S.path('M' + X(0) + ',' + hi(yb) + ' L' + X(d0) + ',' + hi(yb) + ' L' + X(d1) + ',' + lo(yb) + ' L' + X(d2) + ',' + lo(yb) + ' L' + X(d3) + ',' + hi(yb) + ' L' + X(100) + ',' + hi(yb), { color: ACC, width: 1.8 });
    s += S.path('M' + X(0) + ',' + lo(yb) + ' L' + X(d0) + ',' + lo(yb) + ' L' + X(d1) + ',' + hi(yb) + ' L' + X(d2) + ',' + hi(yb) + ' L' + X(d3) + ',' + lo(yb) + ' L' + X(100) + ',' + lo(yb), { color: ACC, width: 1.8 });
    s += S.text((X(d1) + X(d2)) / 2, yb + 4, 'data valid', { anchor: 'middle', size: nar ? 9.5 : 11, weight: 700, color: ACC });
    s += S.text((X(0) + X(d0)) / 2 + 2, yb + 4, '?', { anchor: 'middle', size: 10, color: MUT });
    s += S.text((X(d3) + X(100)) / 2, yb + 4, '?', { anchor: 'middle', size: 10, color: MUT });
    // the two control lines
    const wave = (y, up, down, col) => 'M' + X(0) + ',' + lo(y) + ' L' + X(up) + ',' + lo(y) + ' L' + X(up) + ',' + hi(y) + ' L' + X(down) + ',' + hi(y) + ' L' + X(down) + ',' + lo(y) + ' L' + X(100) + ',' + lo(y);
    const vUp = 20, aUp = 34, vDn = 66, aDn = 84;
    s += S.path(wave(rows[1], vUp, vDn), { color: GOOD, width: 2 });
    s += S.path(wave(rows[2], aUp, aDn), { color: ANA, width: 2 });
    // cause-and-effect arrows
    const ar = (xa, ya, xb, yb2) => S.arrow(xa, ya, xb, yb2, { color: MUT, width: 1.2, head: 6, dash: '4 3' });
    s += ar(X(vUp) + 3, rows[1] - 2, X(aUp) - 3, rows[2] - 4);
    s += ar(X(aUp) + 3, rows[2] - 8, X(vDn) - 3, rows[1] + 4);
    s += ar(X(vDn) + 3, rows[1] + 6, X(aDn) - 3, rows[2] - 2);
    // event numbers
    const num = (x, y, n) => S.circle(x, y, 9, { fill: PANEL, color: INK, width: 1.3 }) + S.text(x, y + 4, String(n), { anchor: 'middle', size: 10.5, weight: 700 });
    s += num(X(vUp), hi(rows[1]) - 13, 1);
    s += num(X(aUp), lo(rows[2]) + 14, 2);
    s += num(X(vDn), hi(rows[1]) - 13, 3);
    s += num(X(aDn), lo(rows[2]) + 14, 4);
    return s + S.close();
  }

  /* ---------- one UART frame: the letter K (0x4B) */
  function uartFig(nar) {
    const label = 'One asynchronous serial frame carrying the letter K, hex 4B. The idle line is 1. A start bit of 0 begins the frame, then the eight data bits follow least significant first: 1, 1, 0, 1, 0, 0, 1, 0. A stop bit of 1 ends it. The receiver samples each bit in its middle.';
    const bits = [0, 1, 1, 0, 1, 0, 0, 1, 0, 1]; // start, D0..D7, stop
    const names = nar ? ['', '0', '1', '2', '3', '4', '5', '6', '7', ''] : ['start', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'stop'];
    const W = nar ? 340 : 680, H = nar ? 158 : 150;
    const cw = nar ? 26 : 46, idle = nar ? 22 : 44, x0 = nar ? 8 : 14;
    const xa = x0 + idle; // start of the frame
    const yH = nar ? 52 : 44, yL = nar ? 86 : 80;
    let s = S.open(W, H, label);
    let d = 'M' + x0 + ',' + yH + ' L' + xa + ',' + yH;
    let prev = 1;
    bits.forEach((b, i) => {
      const x = xa + i * cw;
      if (b !== prev) d += ' L' + x + ',' + (b ? yH : yL);
      d += ' L' + (x + cw) + ',' + (b ? yH : yL);
      prev = b;
    });
    d += ' L' + (xa + 10 * cw + idle) + ',' + yH;
    for (let i = 0; i <= 10; i++) s += S.line(xa + i * cw, yH - 8, xa + i * cw, yL + 8, { color: MUT, width: 0.8, dash: '2 3' });
    s += '<rect x="' + xa + '" y="' + (yH - 8) + '" width="' + cw + '" height="' + (yL - yH + 16) + '" style="fill:' + BAD + ';fill-opacity:.08;stroke:none"/>';
    s += '<rect x="' + (xa + 9 * cw) + '" y="' + (yH - 8) + '" width="' + cw + '" height="' + (yL - yH + 16) + '" style="fill:' + GOOD + ';fill-opacity:.08;stroke:none"/>';
    s += S.path(d, { color: ACC, width: 2.2 });
    bits.forEach((b, i) => {
      const cx = xa + (i + 0.5) * cw;
      s += S.text(cx, yH - 14, String(b), { anchor: 'middle', size: nar ? 10 : 11.5, weight: 700, mono: true, color: i === 0 ? BAD : i === 9 ? GOOD : INK });
      s += S.circle(cx, b ? yH : yL, 2.6, { fill: WARN, color: WARN, width: 1 });
      s += S.text(cx, yL + 22, names[i], { anchor: 'middle', size: nar ? 9 : 10.5, color: i === 0 ? BAD : i === 9 ? GOOD : MUT, weight: i === 0 || i === 9 ? 700 : 500 });
    });
    s += S.text(x0 + idle / 2, yH - 14, 'idle', { anchor: 'middle', size: nar ? 9 : 10, color: MUT });
    s += S.text(xa + 10 * cw + idle / 2, yH - 14, 'idle', { anchor: 'middle', size: nar ? 9 : 10, color: MUT });
    if (nar) {
      s += S.text(xa + cw / 2, yL + 36, 'start', { anchor: 'middle', size: 9, weight: 700, color: BAD });
      s += S.text(xa + 9.5 * cw, yL + 36, 'stop', { anchor: 'middle', size: 9, weight: 700, color: GOOD });
      s += S.text(xa + 5 * cw, yL + 36, 'data bits D0 … D7', { anchor: 'middle', size: 9, color: MUT });
      s += S.text(8, H - 12, 'K = 0x4B = 0100 1011, sent LSB first', { size: 10, color: INK });
    } else {
      s += S.text(xa + 10 * cw + idle + 12, (yH + yL) / 2 - 4, 'K = 0x4B', { size: 11, weight: 700 });
      s += S.text(xa + 10 * cw + idle + 12, (yH + yL) / 2 + 12, '= 0100 1011', { size: 10.5, mono: true });
      s += S.arrow(xa + 1 * cw, H - 14, xa + 2 * cw, H - 14, { color: MUT, width: 1, head: 5 });
      s += S.arrow(xa + 2 * cw, H - 14, xa + 1 * cw, H - 14, { color: MUT, width: 1, head: 5 });
      s += S.text(xa + 2 * cw + 8, H - 10, 'one bit time = 1 / bit rate; dots: where the receiver samples', { size: 10, color: MUT });
    }
    return s + S.close();
  }

  /* ---------- an interrupt: main program, ISR and the stack */
  const MAIN = [['0100', 'LOAD R1, [R4]'], ['0101', 'ADD  R2, R2, R1'], ['0102', 'ADD  R4, R4, #1'], ['0103', 'SUB  R3, R3, #1'], ['0104', 'BNE  loop']];
  const ISR = [['0200', 'PUSH R1'], ['0201', 'LOAD R1, [0xFF00]'], ['0202', 'STORE R1, [R5]'], ['0203', 'ADD  R5, R5, #1'], ['0204', 'POP  R1'], ['0205', 'RETI']];
  const STACK = [['1000', '(old top)', MUT], ['0FFF', '0102  return address', BAD], ['0FFE', 'flags (I = 1)', BAD], ['0FFD', 'R1  (PUSH in the ISR)', ANA]];
  function isrFig(nar) {
    const label = 'The main program at 0100 to 0104 is interrupted while it executes the ADD at 0101. After that instruction the hardware pushes the return address 0102 and the flags onto the stack at 0FFF and 0FFE, clears I and jumps through vector 1 to the service routine at 0200. The routine saves R1 at 0FFD, reads the key, stores it, restores R1 and returns with RETI, which pops the flags and the return address 0102.';
    const listing = (x, y, w, title, rows, hot, o) => {
      const lh = o.lh;
      let s = S.text(x, y - 8, title, { size: o.ts, weight: 700, color: MUT });
      s += S.rect(x, y, w, rows.length * lh + 8, { fill: PANEL, color: INK, width: 1.2, rx: 6 });
      rows.forEach(([a, t], i) => {
        const yy = y + 4 + i * lh;
        if (hot[a]) s += S.rect(x + 3, yy, w - 6, lh, { fill: hot[a], fillOpacity: 0.14, color: hot[a], width: 1.2, rx: 3 });
        s += S.text(x + 8, yy + lh / 2 + 4, a, { size: o.fs, mono: true, color: MUT });
        s += S.text(x + o.code, yy + lh / 2 + 4, t, { size: o.fs, mono: true, weight: 600 });
      });
      return s;
    };
    if (!nar) {
      const W = 680, H = 300, lh = 24, o = { lh, fs: 11.5, ts: 11, code: 50 };
      let s = S.open(W, H, label);
      s += listing(20, 46, 196, 'main program', MAIN, { '0101': WARN, '0102': GOOD }, o);
      s += listing(272, 46, 210, 'interrupt service routine', ISR, { '0200': ACC, '0205': GOOD }, o);
      // stack
      s += S.text(530, 38, 'stack (grows down)', { size: 11, weight: 700, color: MUT });
      STACK.forEach(([a, t, col], i) => {
        const y = 46 + i * 30;
        s += S.text(530, y + 19, a, { size: 10.5, mono: true, color: MUT });
        s += S.rect(566, y, 104, 28, { fill: i ? col : PANEL, fillOpacity: i ? 0.12 : 1, color: i ? col : MUT, width: 1.2, rx: 3, dash: i ? null : '3 3' });
        const parts = t.split('  ');
        s += S.text(618, y + (parts.length > 1 ? 12 : 18), parts[0], { anchor: 'middle', size: 10, weight: 700, mono: i === 1 });
        if (parts[1]) s += S.text(618, y + 23, parts[1], { anchor: 'middle', size: 8.5, color: MUT });
      });
      s += S.text(566, 186, 'SP: 1000 before,', { size: 10, color: MUT });
      s += S.text(566, 200, '0FFE when the ISR', { size: 10, color: MUT });
      s += S.text(566, 214, 'starts, 0FFD after', { size: 10, color: MUT });
      s += S.text(566, 228, 'PUSH R1', { size: 10, color: MUT });
      // IRQ marker and the entry arrow
      const yI = 50 + lh * 1.5, yR = 50 + lh * 2.5, yS = 50 + lh * 0.5, yE = 50 + lh * 5.5;
      s += S.text(20, 220, 'IRQ rises while ADD at 0101 runs:', { size: 10.5, weight: 700, color: WARN });
      s += S.text(20, 235, 'the CPU first finishes it.', { size: 10.5, color: WARN });
      s += S.arrowPath([[216, yI], [244, yI], [244, yS], [271, yS]], { color: BAD, width: 1.8, head: 7 });
      s += S.arrowPath([[482, yE], [500, yE], [500, 262], [244, 262], [244, yR + 4], [217, yR + 4]], { color: GOOD, width: 1.8, head: 7 });
      s += S.text(272, 218, 'entry (hardware): push 0102, push flags,', { size: 10.5, color: BAD, weight: 600 });
      s += S.text(272, 233, 'I ← 0, PC ← M[0001] = 0200', { size: 10.5, color: BAD, weight: 600 });
      s += S.text(254, 280, 'RETI: pop flags (I = 1 again), pop PC = 0102', { size: 10.5, color: GOOD, weight: 600 });
      return s + S.close();
    }
    const W = 340, H = 520, lh = 21, o = { lh, fs: 10.5, ts: 10.5, code: 44 };
    let s = S.open(W, H, label);
    s += listing(10, 24, 230, 'main program', MAIN, { '0101': WARN, '0102': GOOD }, o);
    s += S.text(10, 152, 'IRQ rises while ADD at 0101 runs; after it:', { size: 9.5, weight: 700, color: WARN });
    s += S.text(10, 168, 'entry: push 0102, push flags, I ← 0,', { size: 9.5, color: BAD, weight: 600 });
    s += S.text(10, 181, 'PC ← M[0001] = 0200', { size: 9.5, color: BAD, weight: 600 });
    s += listing(10, 212, 230, 'interrupt service routine', ISR, { '0200': ACC, '0205': GOOD }, o);
    s += S.text(10, 360, 'RETI: pop flags, pop PC = 0102', { size: 9.5, color: GOOD, weight: 600 });
    s += S.arrowPath([[240, 28 + lh * 1.5], [262, 28 + lh * 1.5], [262, 216 + lh * 0.5], [241, 216 + lh * 0.5]], { color: BAD, width: 1.6, head: 6 });
    s += S.arrowPath([[240, 216 + lh * 5.5], [300, 216 + lh * 5.5], [300, 28 + lh * 2.5], [241, 28 + lh * 2.5]], { color: GOOD, width: 1.6, head: 6 });
    s += S.text(10, 392, 'stack (grows down)', { size: 10.5, weight: 700, color: MUT });
    STACK.forEach(([a, t, col], i) => {
      const y = 400 + i * 27;
      s += S.text(10, y + 17, a, { size: 10, mono: true, color: MUT });
      s += S.rect(48, y, 200, 25, { fill: i ? col : PANEL, fillOpacity: i ? 0.12 : 1, color: i ? col : MUT, width: 1.2, rx: 3, dash: i ? null : '3 3' });
      s += S.text(56, y + 17, t.replace('  ', ' · '), { size: 9.5, weight: 600 });
    });
    s += S.text(10, 518, 'SP: 1000 → 0FFE at ISR start → 0FFD after PUSH R1', { size: 9.5, color: MUT });
    return s + S.close();
  }

  /* ---------- daisy chain */
  const CHAIN = [['Disk', 3], ['Network', 2], ['Keyboard', 1], ['Printer', 0]];
  function daisyFig(nar) {
    const label = 'Daisy-chain priority. All interface request lines are wired together onto one INT line to the CPU. The CPU answers with INTACK, which enters the disk interface at PI. Each interface passes it on through PO to the next one only if it is not requesting itself. The first requesting interface keeps the acknowledge and puts its vector on the data bus. The disk is nearest the CPU and has the highest priority, the printer the lowest.';
    if (!nar) {
      const W = 680, H = 236;
      let s = S.open(W, H, label);
      s += box(16, 70, 80, 100, 'CPU', null, { size: 15 });
      const X = (i) => 150 + i * 132, w = 108, y = 84, h = 72;
      s += S.line(56, 34, X(3) + w / 2, 34, { color: BAD, width: 1.8 });
      s += S.arrow(56, 34, 56, 69, { color: BAD, width: 1.8, head: 7 });
      s += S.text(330, 26, 'INT: wired-OR of all requests', { anchor: 'middle', size: 10.5, weight: 700, color: BAD });
      s += S.line(56, 206, X(3) + w / 2, 206, { color: ACC, width: 2.4 });
      s += S.arrow(56, 206, 56, 171, { color: ACC, width: 2, head: 7 });
      s += S.text(330, 226, 'data bus: the vector of the device that kept INTACK', { anchor: 'middle', size: 10.5, color: ACC, weight: 600 });
      s += S.arrow(96, 120, X(0) - 1, 120, { color: GOOD, width: 1.8, head: 7 });
      s += S.text(100, 112, 'INTACK', { size: 9.5, weight: 700, color: GOOD });
      CHAIN.forEach(([n, v], i) => {
        const x = X(i);
        s += S.rect(x, y, w, h, { fill: PANEL, color: INK, width: 1.5, rx: 6 });
        s += S.text(x + w / 2, y + 18, n, { anchor: 'middle', size: 12, weight: 700 });
        s += S.text(x + w / 2, y + 33, 'vector ' + v, { anchor: 'middle', size: 9.5, mono: true, color: MUT });
        s += S.text(x + 5, y + 54, 'PI', { size: 9.5, weight: 700, color: GOOD });
        s += S.text(x + w - 5, y + 54, 'PO', { size: 9.5, weight: 700, color: GOOD, anchor: 'end' });
        s += S.text(x + w / 2, y + 66, 'PO = PI · ¬REQ', { anchor: 'middle', size: 8.5, mono: true, color: MUT });
        s += S.line(x + w / 2, y, x + w / 2, 34, { color: BAD, width: 1.4 });
        s += S.circle(x + w / 2, 34, 2.6, { fill: BAD, color: BAD });
        s += S.line(x + w / 2, y + h, x + w / 2, 206, { color: ACC, width: 1.4 });
        s += S.circle(x + w / 2, 206, 2.6, { fill: ACC, color: ACC });
        if (i < 3) s += S.arrow(x + w, 120, X(i + 1) - 1, 120, { color: GOOD, width: 1.6, head: 6 });
      });
      s += S.text(X(0) + 4, y - 7, 'highest', { size: 9.5, color: MUT });
      s += S.text(X(3) + 4, y - 7, 'lowest', { size: 9.5, color: MUT });
      return s + S.close();
    }
    const W = 340, H = 400;
    let s = S.open(W, H, label);
    s += box(70, 8, 200, 42, 'CPU', null, { size: 14 });
    const Y = (i) => 82 + i * 78, x = 70, w = 200, h = 54;
    s += S.arrow(170, 50, 170, Y(0) - 1, { color: GOOD, width: 1.7, head: 6 });
    s += S.text(176, 70, 'INTACK', { size: 9.5, weight: 700, color: GOOD });
    s += S.line(30, Y(3) + h / 2, 30, 29, { color: BAD, width: 1.7 });
    s += S.arrow(30, 29, 69, 29, { color: BAD, width: 1.7, head: 6 });
    s += S.text(20, 64, 'INT', { size: 9.5, weight: 700, color: BAD, anchor: 'middle' });
    s += S.line(310, Y(3) + h / 2, 310, 29, { color: ACC, width: 2.2 });
    s += S.arrow(310, 29, 271, 29, { color: ACC, width: 1.8, head: 6 });
    s += S.text(318, 64, 'data', { size: 9.5, weight: 700, color: ACC, anchor: 'middle' });
    CHAIN.forEach(([n, v], i) => {
      const y = Y(i);
      s += S.rect(x, y, w, h, { fill: PANEL, color: INK, width: 1.4, rx: 6 });
      s += S.text(x + 10, y + 20, n, { size: 11.5, weight: 700 });
      s += S.text(x + w - 10, y + 20, 'vector ' + v, { size: 9.5, mono: true, color: MUT, anchor: 'end' });
      s += S.text(x + 10, y + 42, 'PI ↓   PO = PI · ¬REQ', { size: 9, mono: true, color: MUT });
      s += S.line(x, y + h / 2, 30, y + h / 2, { color: BAD, width: 1.3 });
      s += S.circle(30, y + h / 2, 2.4, { fill: BAD, color: BAD });
      s += S.line(x + w, y + h / 2, 310, y + h / 2, { color: ACC, width: 1.3 });
      s += S.circle(310, y + h / 2, 2.4, { fill: ACC, color: ACC });
      if (i < 3) s += S.arrow(170, y + h, 170, Y(i + 1) - 1, { color: GOOD, width: 1.5, head: 6 });
    });
    s += S.text(170, H - 6, 'first in the chain = highest priority', { size: 9.5, color: MUT, anchor: 'middle' });
    return s + S.close();
  }

  /* ---------- DMA */
  function dmaFig(nar) {
    const label = 'Direct memory access. CPU, memory, a DMA controller and an I/O device share the address and data buses. The DMA controller holds an address register, a word count register and a control register. It asks the CPU for the bus with BR (bus request); the CPU answers BG (bus grant) and lets go of the bus. The device asks the controller for a transfer with DREQ and is told to drive or take the data with DACK.';
    if (!nar) {
      const W = 680, H = 286;
      let s = S.open(W, H, label);
      const yA = 236, yD = 262;
      s += S.line(20, yA, 664, yA, { color: INK, width: 2.4 });
      s += S.line(20, yD, 664, yD, { color: ACC, width: 2.4 });
      s += S.text(150, yA - 6, 'address bus', { size: 10, color: MUT });
      s += S.text(150, yD + 16, 'data bus', { size: 10, color: ACC });
      const drop = (x, y) => S.line(x, y, x, yD, { color: MUT, width: 1.3 }) + S.circle(x, yA, 2.6, { fill: INK, color: INK }) + S.circle(x, yD, 2.6, { fill: ACC, color: ACC });
      s += box(20, 70, 120, 110, 'CPU', 'drivers float while', { size: 15, subSize: 9.5 });
      s += S.text(80, 151, 'the DMA owns the bus', { anchor: 'middle', size: 9.5, color: MUT });
      s += drop(80, 180);
      s += box(176, 70, 120, 110, 'memory', null, { size: 13 });
      s += drop(236, 180);
      s += S.rect(340, 56, 190, 140, { fill: ACC, fillOpacity: 0.05, color: ACC, width: 1.6, rx: 8 });
      s += S.text(435, 76, 'DMA controller', { anchor: 'middle', size: 12.5, weight: 700, color: ACC });
      [['address register', '+1 per word'], ['word count', '−1 per word'], ['control', 'direction, mode']].forEach(([a, b], i) => {
        s += S.rect(354, 86 + i * 34, 162, 28, { fill: PANEL, color: INK, width: 1.1, rx: 3 });
        s += S.text(362, 104 + i * 34, a, { size: 10.5, weight: 700 });
        s += S.text(508, 104 + i * 34, b, { size: 9, color: MUT, anchor: 'end' });
      });
      s += drop(435, 196);
      s += box(576, 90, 88, 80, 'I/O device', 'disk, network', { size: 11.5, subSize: 9 });
      s += drop(620, 170);
      s += S.arrow(576, 116, 531, 116, { color: WARN, width: 1.6, head: 6 });
      s += S.text(553, 109, 'DREQ', { size: 9, weight: 700, color: WARN, anchor: 'middle' });
      s += S.arrow(531, 146, 576, 146, { color: WARN, width: 1.6, head: 6 });
      s += S.text(553, 139, 'DACK', { size: 9, weight: 700, color: WARN, anchor: 'middle' });
      // bus request / grant
      s += S.path('M400,56 L400,22 L60,22', { color: BAD, width: 1.7 });
      s += S.arrow(60, 22, 60, 69, { color: BAD, width: 1.7, head: 7 });
      s += S.text(230, 16, 'BR: bus request (DMA → CPU)', { anchor: 'middle', size: 10.5, weight: 700, color: BAD });
      s += S.path('M110,70 L110,42 L470,42', { color: GOOD, width: 1.7 });
      s += S.arrow(470, 42, 470, 55, { color: GOOD, width: 1.7, head: 7 });
      s += S.text(300, 37, 'BG: bus grant (CPU → DMA)', { anchor: 'middle', size: 10.5, weight: 700, color: GOOD });
      return s + S.close();
    }
    const W = 340, H = 392;
    let s = S.open(W, H, label);
    const xA = 16, xD = 30;
    s += S.line(xA, 14, xA, 372, { color: INK, width: 2.2 });
    s += S.line(xD, 14, xD, 372, { color: ACC, width: 2.2 });
    s += S.text(6, 388, 'address', { size: 9, color: MUT });
    s += S.text(52, 388, '/ data buses', { size: 9, color: ACC });
    const tap = (y, x) => S.line(xA, y, x, y, { color: MUT, width: 1.2 }) + S.circle(xA, y, 2.4, { fill: INK, color: INK }) + S.circle(xD, y, 2.4, { fill: ACC, color: ACC });
    s += box(56, 14, 200, 46, 'CPU', null, { size: 13.5 });
    s += tap(37, 56);
    s += box(56, 76, 200, 40, 'memory', null, { size: 12 });
    s += tap(96, 56);
    s += S.rect(56, 134, 200, 140, { fill: ACC, fillOpacity: 0.05, color: ACC, width: 1.5, rx: 8 });
    s += S.text(66, 152, 'DMA controller', { size: 11.5, weight: 700, color: ACC });
    [['address register', '+1'], ['word count', '−1'], ['control', 'mode']].forEach(([a, b], i) => {
      s += S.rect(66, 162 + i * 34, 180, 28, { fill: PANEL, color: INK, width: 1.1, rx: 3 });
      s += S.text(74, 180 + i * 34, a, { size: 10, weight: 700 });
      s += S.text(238, 180 + i * 34, b, { size: 9, color: MUT, anchor: 'end' });
    });
    s += tap(204, 56);
    s += box(56, 318, 200, 44, 'I/O device', null, { size: 12 });
    s += tap(340, 56);
    s += S.arrow(120, 317, 120, 275, { color: WARN, width: 1.5, head: 6 });
    s += S.text(114, 302, 'DREQ', { size: 9, weight: 700, color: WARN, anchor: 'end' });
    s += S.arrow(190, 275, 190, 317, { color: WARN, width: 1.5, head: 6 });
    s += S.text(196, 302, 'DACK', { size: 9, weight: 700, color: WARN });
    s += S.path('M256,170 L318,170 L318,28', { color: BAD, width: 1.6 });
    s += S.arrow(318, 28, 257, 28, { color: BAD, width: 1.6, head: 6 });
    s += S.text(326, 110, 'BR', { size: 9.5, weight: 700, color: BAD, anchor: 'middle' });
    s += S.path('M257,48 L292,48 L292,150', { color: GOOD, width: 1.6 });
    s += S.arrow(292, 150, 257, 150, { color: GOOD, width: 1.6, head: 6 });
    s += S.text(284, 110, 'BG', { size: 9.5, weight: 700, color: GOOD, anchor: 'end' });
    return s + S.close();
  }

  EL.lesson({
    id: 'io-interrupts',
    subcategory: 'computer',
    title: 'Input/output and interrupts',
    summary: 'How a processor talks to its devices: interface registers at port addresses, memory-mapped and isolated I/O, handshakes and serial frames, then polling, interrupts and DMA — with the interrupt sequence, vectors, masks, latency and priority schemes.',
    level: 'advanced',
    minutes: 55,
    objectives: [
      'Describe what an I/O interface does and compare memory-mapped with isolated I/O',
      'Explain strobe and handshake transfers and the frame of an asynchronous serial link',
      'Compare programmed I/O (polling), interrupt-driven I/O and DMA, and calculate the share of CPU time each costs',
      'Trace what the hardware and the service routine do during an interrupt, including the stack, the vector and the worst-case latency',
      'Explain how software polling, a daisy chain and a priority encoder decide which of several requests is served first',
    ],
    references: [
      { book: 'mano', where: 'Chapter 11, sections 11-1 and 11-3 (computer I/O, I/O interfaces, ports, strobing and handshaking)' },
      { book: 'mano', where: 'Section 11-4 (serial communication)' },
      { book: 'mano', where: 'Sections 11-5 and 11-6 (modes of transfer, priority interrupt: daisy chain and parallel priority)' },
      { book: 'mano', where: 'Section 11-7 (direct memory access)' },
      { book: 'mano', where: 'Section 9-9 (program interrupt: types of interrupt and how they are processed)' },
      { book: 'kleitz', where: 'Chapter 17, Microprocessor Fundamentals (17-5 Hardware Requirements for Basic I/O Programming)' },
      { book: 'maini', where: 'Chapter 13, Microprocessors (13.14 Peripheral Devices); Chapter 15, Computer Fundamentals (15.8 Input and Output Ports)' },
    ],
    tags: ['I/O', 'interface', 'memory-mapped I/O', 'handshake', 'UART', 'polling', 'interrupt', 'ISR', 'vector', 'DMA', 'daisy chain', 'priority'],
    blocks: [
      {
        type: 'text',
        md:
          'You are expecting a parcel. You could walk to the front door every few minutes to look — and get nothing else done. You could fit a doorbell and carry on with your work until it rings. Or, for a big delivery, you could give the courier a key to the store-room, let them carry the boxes in without you, and only check the delivery note at the end.\n\n' +
          'A processor talks to its keyboard, disk, network card and sensors in exactly these three ways: **[[Polling|polling]]** (programmed I/O), **[[Interrupt|interrupts]]** and **[[DMA|direct memory access]]**. This lesson first looks at the hardware between the processor and a device — the interface, its registers and addresses, the handshake — and then at the three transfer modes, at what happens when an interrupt is taken, and at how several devices that ask at the same time are put in order.',
      },
      { type: 'text', md: '## The I/O interface: registers at addresses' },
      {
        type: 'text',
        md:
          'Peripherals are slow, varied and run on their own clocks. A keyboard produces a few characters a second, a disk delivers bytes in bursts of megabytes per second, a sensor sends 16-bit words over a serial line. None of them can be wired straight onto the processor’s bus. Between bus and device sits an **[[I/O interface]]** (interface unit, device controller). It\n\n' +
          '* decodes the address, so that it answers only to its own addresses;\n' +
          '* holds a few registers that the processor reads and writes — typically a **data** register, a **status** register (data ready? busy? error?) and a **control** register (mode, interrupt enable);\n' +
          '* converts signal levels and timing between the bus and the device, and buffers data so that neither side has to wait for the other.\n\n' +
          'Each interface register the processor can address is an **[[I/O port]]**. The keyboard interface used throughout this lesson has its data register at `0xFF00`, its status register at `0xFF01` (bit 0 = a key is ready) and its control register at `0xFF02`.',
      },
      { type: 'figure', svg: interfaceFig(false), svgNarrow: interfaceFig(true), caption: 'An I/O interface between the processor’s bus and a keyboard. The processor only ever sees the three registers; the interface deals with the device.' },
      {
        type: 'compare',
        items: [
          {
            title: '[[Memory-mapped I/O]]',
            md: '* The ports get addresses inside the normal [[memory map]]; the interface’s decoder simply claims a few of them.\n* Ordinary LOAD and STORE instructions — with every addressing mode — read and write the devices.\n* No extra control lines or instructions are needed.\n* The port addresses are lost for memory, and a cache must be told never to keep copies of device registers.\n* Used by almost all RISC processors and microcontrollers — and by the EO-8 in the [CPU simulator](#sim-cpu-sim): switches at `F0`, LEDs at `F1`, display at `F2`.',
          },
          {
            title: '[[Isolated I/O]]',
            md: '* Devices live in a separate I/O address space. A control line (often called IO/M̄), or separate I/O-read and I/O-write strobes, tells memory and interfaces which space an address belongs to.\n* Special instructions, such as IN and OUT, with few addressing modes.\n* The whole memory address space stays free for memory.\n* Used, next to memory-mapped I/O, by the x86 family.',
          },
        ],
      },
      {
        type: 'text',
        md: 'An interface’s address decoder compares the upper address bits with a fixed pattern. For the keyboard port at `0xFF00`–`0xFF03` it needs $A_{15} \\dots A_2$ = 1111 1111 0000 00 — fourteen bits, the job of one wide AND gate — and passes $A_1A_0$ to a 2-to-4 decoder (see [Decoders and encoders](#lesson-decoders-encoders)) that picks the register; `0xFF03` is unused. A decoder that ignores some address bits answers to several addresses (*partial decoding*): fewer gates, but address space wasted.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A memory-mapped interface is selected when $A_{15} \\dots A_3$ = 1111 1110 0001 0 on a 16-bit address bus; $A_2A_1A_0$ choose one of its registers. Which addresses does it occupy?',
          choices: ['`0xFE10` – `0xFE17`', '`0xFE08` – `0xFE0F`', '`0xFE10` – `0xFE1F`', '`0xFE20` – `0xFE27`'],
          answer: 0,
          explain: 'Group the bits in fours from $A_{15}$: 1111 = F, 1110 = E, 0001 = 1, and $A_3 = 0$ followed by any three bits gives 0 to 7. So the interface answers to `FE10` … `FE17`: eight registers.',
        },
      },
      { type: 'text', md: '## Strobes and handshakes' },
      {
        type: 'text',
        md:
          'Processor and device do not share a clock, so each transfer between them is *asynchronous*: each side has to tell the other when something has happened. With a single **strobe** line, the source puts data on the bus and pulses the strobe (“the data is valid now”), or the destination pulses it to ask for data. That is simple, but the source never learns whether the destination really took the data.\n\n' +
          '**[[Handshaking]]** adds a second line that answers back. In the source-initiated version:\n\n' +
          '1. The source puts the data on the bus and raises DATA VALID.\n' +
          '2. The destination latches the data and raises DATA ACCEPTED.\n' +
          '3. The source sees this, drops DATA VALID and may remove the data.\n' +
          '4. The destination drops DATA ACCEPTED. Both lines are 0 again and the next transfer can start.\n\n' +
          'Every edge is caused by the edge before it, so the transfer runs exactly as fast as the slower of the two allows — and if one side never answers, a timeout detects the fault.',
      },
      { type: 'figure', svg: handshakeFig(false), svgNarrow: handshakeFig(true), caption: 'A source-initiated handshake. The dashed arrows show which edge causes which: 1 → 2 → 3 → 4.' },
      {
        type: 'text',
        md:
          'Many devices sit on a serial line rather than a parallel bus. Inside their interface a shift register converts between the two, as in [Registers and shift registers](#lesson-shift-registers) (the [serial link](#sim-serial-link) sim shows a byte crossing a single wire). A synchronous link such as SPI sends a clock along with the data. An asynchronous link — the **UART** (universal asynchronous receiver/transmitter) behind most “serial ports” — sends none.\n\n' +
          'The line rests at 1. A character begins with a **start bit** (0), whose falling edge tells the receiver to start timing. Then come the data bits, least significant first, an optional parity bit and one or two **stop bits** (1). The receiver times each bit with its own clock, usually 16 times faster than the bit rate, and samples it near the middle. Because the start bit resynchronises it for every character, the two clocks only have to agree to within a few per cent.',
      },
      { type: 'figure', svg: uartFig(false), svgNarrow: uartFig(true), caption: 'One frame with 8 data bits, no parity and one stop bit: 10 bit times for each character.' },
      {
        type: 'formula',
        tex: R`t_{bit} = \frac{1}{f_{baud}} \quad r_{char} = \frac{f_{baud}}{n_{frame}}`,
        caption: 'Bit time and character rate of an asynchronous serial link',
        where: [
          ['f_{baud}', 'bit rate in bit/s (baud)'],
          ['n_{frame}', 'bits per character: start + data + parity + stop (10 for “8N1”)'],
          ['r_{char}', 'characters per second at full speed'],
        ],
      },
      { type: 'text', md: '## Three ways to move the data' },
      {
        type: 'text',
        md: '### Programmed I/O: polling\n\nThe processor does all the work itself. It reads the status register in a loop until the ready bit says a key has arrived, then reads the data register, which also clears the ready bit in the interface:',
      },
      {
        type: 'code',
        lang: 'asm',
        code: '; wait for a key, then read it\nwait: LOAD R1, [0xFF01] ; status register\n      AND  R1, R1, #1   ; bit 0 = ready\n      BEQ  wait         ; Z = 1: no key yet\n      LOAD R2, [0xFF00] ; key, clears ready',
        mark: [2, 3, 4],
        caption: 'A polling loop. The three marked instructions repeat until a key arrives.',
      },
      {
        type: 'text',
        md:
          'The loop is short and obvious — and while it waits, the processor does nothing useful. With a keyboard that sends ten characters a second, a processor running this loop spends more than 99.99 % of its time spinning. Polling makes sense when the device is very fast (the data is ready by the time you look), when several devices are checked now and then from a timer routine, or when the processor has nothing else to do.\n\n' +
          '### Interrupt-driven I/O\n\n' +
          'The interface raises an **interrupt request** (IRQ) when it has a byte (or room for one). The processor carries on with its program. At the end of the current instruction it notices the request, saves just enough state to come back, and jumps to an **[[Interrupt service routine|interrupt service routine]]** (ISR) that moves the byte and returns. Each transfer costs the entry, the routine and the return — tens to hundreds of cycles — but between transfers the processor is free.\n\n' +
          '### Direct memory access\n\n' +
          'Fast devices that move whole blocks — disks, network cards, audio, displays — would need an interrupt every few microseconds. A **[[DMA|DMA controller]]** does the copying instead. The processor writes three things into it: the memory start address, the number of words and the direction, and goes back to work. For each word the controller asks for the bus with **BR** (bus request). The processor finishes its current bus cycle, switches its bus drivers to high impedance ([[Tri-state buffer|tri-state]]) and answers **BG** (bus grant). The controller puts its address on the bus, tells the device to drive (or take) the data and the memory to write (or read) it, then adds one to the address and subtracts one from the count. When the count reaches zero it raises a single interrupt: block done.',
      },
      { type: 'figure', svg: dmaFig(false), svgNarrow: dmaFig(true), caption: 'A DMA controller shares the buses with the processor. BR/BG hand the bus over; DREQ/DACK pace the device.' },
      {
        type: 'text',
        md:
          'Two ways to share the bus:\n\n' +
          '* **[[Cycle stealing]]** — the controller takes the bus for one cycle per word and gives it straight back. The processor is slowed a little while the block trickles in.\n' +
          '* **Burst mode** — the controller keeps the bus until the whole block has moved. That is the fastest for the device, but meanwhile the processor cannot use the bus (and, without a cache, cannot run at all).',
      },
      {
        type: 'sim',
        id: 'io-transfer-modes',
        caption: 'The same block of 8 bytes, one byte every 60 cycles, moved three ways. Polling keeps the CPU busy for all 492 cycles; interrupts cost 160 cycles (32 %); DMA with cycle stealing only 40 (8 %). Make the device faster (P below 20) and see the interrupt-driven CPU fall behind, or switch DMA to burst mode.',
      },
      {
        type: 'formula',
        tex: R`U = \frac{r \cdot C}{f}`,
        caption: 'Share of the processor’s time spent on I/O when each transfer (or each interrupt) costs C cycles',
        where: [
          ['U', 'fraction of CPU time used (× 100 for %)'],
          ['r', 'transfers or interrupts per second'],
          ['C', 'CPU cycles per transfer: entry + service routine + return'],
          ['f', 'clock frequency of the processor'],
        ],
      },
      {
        type: 'example',
        title: 'A serial port at full speed',
        problem: 'A UART receives a continuous stream at **115 200 bit/s**, 8N1 (10 bits per character). The processor runs at **16 MHz**. (a) How often does a character arrive? (b) What share of the CPU does it cost if every character interrupts and each interrupt costs **250 cycles**? (c) The UART gets a 16-byte receive buffer (FIFO) and interrupts once per 16 characters; that interrupt costs **400 cycles**. What share now?',
        steps: [
          R`$r_{char} = 115\,200 / 10 = 11\,520$ characters per second, one every $1 / 11\,520 = 86.8$ µs, which is $86.8 \text{ µs} \times 16 \text{ MHz} \approx 1389$ cycles.`,
          R`(b) $U = 11\,520 \times 250 / (16 \times 10^6) = 0.18$: **18 %** of the processor. Polling instead would tie up 100 %, because the CPU could never leave the loop for more than 86.8 µs.`,
          R`(c) $r = 11\,520 / 16 = 720$ interrupts per second: $U = 720 \times 400 / (16 \times 10^6) = 0.018$, only **1.8 %**. A small buffer saves most of the entry and return overhead.`,
        ],
        answer: '86.8 µs per character; 18 % of the CPU with one interrupt per character; 1.8 % with a 16-byte FIFO.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A sensor interface interrupts **2000 times a second**. Each interrupt costs 400 clock cycles in total, and the processor runs at 8 MHz. What percentage of the processor’s time goes into these interrupts?',
          answer: 10,
          unit: '%',
          tolerance: 0.01,
          calc: '100*2000*400/8e6',
          explain: R`$U = r \cdot C / f = 2000 \times 400 / (8 \times 10^6) = 0.10$, i.e. **10 %**.`,
        },
      },
      { type: 'text', md: '## An interrupt, step by step' },
      {
        type: 'text',
        md:
          '1. A device raises IRQ. The line stays high until the processor has dealt with it.\n' +
          '2. The processor **finishes the instruction** it is executing. It looks at requests only between instructions, so no instruction is ever left half done.\n' +
          '3. If interrupts are enabled — the global enable flag I is 1 and the device’s bit in the **[[Interrupt mask|mask register]]** allows it — the processor accepts the request and acknowledges it (INTA).\n' +
          '4. The hardware pushes the **return address** — the [[program counter]], which already points at the next instruction — and the **flags** onto the [[stack]], and clears I so that the routine is not interrupted again at once.\n' +
          '5. It fetches the **[[Interrupt vector|interrupt vector]]**: the device supplies its number during the acknowledge, and the processor reads the start address of that device’s ISR from the **vector table**.\n' +
          '6. The ISR saves every register it is going to change, services the device (reading the data register usually clears the request), restores the registers and ends with **RETI**.\n' +
          '7. RETI pops the flags (I is 1 again) and the return address. The interrupted program continues as if nothing had happened.',
      },
      { type: 'figure', svg: isrFig(false), svgNarrow: isrFig(true), caption: 'One interrupt, with the same program, addresses and stack as the sim below: the [[stack pointer]] starts at 1000, the hardware pushes the return address and the flags, and the ISR pushes R1.' },
      {
        type: 'code',
        lang: 'asm',
        code: 'isr: PUSH  R1           ; save R1\n     LOAD  R1, [0xFF00] ; key, clears IRQ\n     STORE R1, [R5]     ; into the buffer\n     ADD   R5, R5, #1   ; next slot\n     POP   R1           ; restore R1\n     RETI               ; pop flags and PC',
        mark: [1, 5],
        caption: 'The keyboard’s service routine. Everything it changes is put back, except the buffer and its pointer R5, which belong to the ISR.',
      },
      {
        type: 'text',
        md: 'Why must the flags be saved? Suppose the request arrives just after `SUB R3, R3, #1`, which has set Z for the `BNE loop` that follows. The routine’s own `ADD R5, R5, #1` changes Z. Without the saved flags the BNE would test the ISR’s result, and the loop could stop early or never stop. An ISR is invisible to the program only if it puts back everything it touches. A [[Subroutine|subroutine]] call is different: the program chooses the moment, so it can plan around it — an interrupt can strike between any two instructions.',
      },
      {
        type: 'sim',
        id: 'interrupt-sequence',
        caption: 'The keyboard interrupts the array-summing loop. Step cycle by cycle through the entry, watch SP move and the stack fill, and read the latency from the IRQ edge to the first ISR cycle. Switch off the keyboard’s mask bit to see a request wait.',
      },
      { type: 'text', md: '### Vectors, masks and kinds of interrupt' },
      {
        type: 'text',
        md:
          'With **vectored** interrupts each device identifies itself, so the processor jumps straight to the right routine. A **non-vectored** design always jumps to one fixed address, and the software there has to find out who asked (see polling below).\n\n' +
          'The global enable flag (set and cleared by instructions such as EI and DI) switches all **maskable** interrupts on and off — a program disables them for a few instructions while it updates data that an ISR also uses. A **non-maskable interrupt** (NMI) cannot be switched off. It is kept for emergencies such as a failing power supply or a watchdog timer that has run out.',
      },
      {
        type: 'table',
        head: ['Kind', 'Caused by', 'Examples'],
        rows: [
          ['External (hardware)', 'a signal from outside the processor, at any moment', 'key pressed, timer tick, disk transfer finished, power failing'],
          ['Internal (exception, trap)', 'the instruction being executed', 'division by zero, illegal opcode, overflow, page fault, access to a protected address'],
          ['Software', 'an instruction that interrupts on purpose', 'a system call (TRAP, SVC) into the operating system'],
        ],
        caption: 'Three kinds of interrupt. All use the same mechanism: save, vector, service routine, return.',
      },
      {
        type: 'text',
        md: 'Internal interrupts are *synchronous*: run the program again with the same data and they happen at the same place. External ones are *asynchronous*. After some exceptions — a page fault (see [Cache and virtual memory](#lesson-memory-hierarchy)) is the classic case — the instruction must run again once the problem is fixed, so the processor saves the address of the faulting instruction rather than of the next one.',
      },
      {
        type: 'text',
        md: R`**[[Interrupt latency]]** is the time from the request to the first instruction of the ISR. In the worst case the request arrives just after the program has disabled interrupts, they stay off for the longest critical section, then the longest instruction has to finish, and then the entry sequence runs:`,
      },
      {
        type: 'formula',
        tex: R`t_{lat,max} = t_{disabled} + t_{instr,max} + t_{entry}`,
        caption: 'Worst-case interrupt latency',
        where: [
          ['t_{disabled}', 'longest time the program keeps interrupts disabled (0 if never)'],
          ['t_{instr,max}', 'longest instruction (the request may arrive just after it started)'],
          ['t_{entry}', 'hardware entry: acknowledge, save PC and flags, fetch the vector'],
        ],
      },
      {
        type: 'example',
        title: 'How quickly will the routine start?',
        problem: 'A processor runs at **20 MHz**. Its longest instruction takes **12 cycles**, and the interrupt entry takes **5 cycles**. The main program sometimes disables interrupts for up to **40 cycles** while it updates a counter that the ISR also uses. What is the worst-case latency? What would it be without the disabled section?',
        steps: [
          R`$t_{lat,max} = 40 + 12 + 5 = 57$ cycles.`,
          R`At 20 MHz one cycle is 50 ns: $57 \times 50 \text{ ns} = 2.85$ µs.`,
          R`Without the critical section: $12 + 5 = 17$ cycles = 0.85 µs. Keeping interrupts disabled only as long as really necessary matters more than the instruction lengths.`,
        ],
        answer: '57 cycles = 2.85 µs; 17 cycles = 0.85 µs without the disabled section.',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'Before an interrupt, SP = `0x0800`. The stack grows down and a push does SP ← SP − 1, then M[SP] ← value. The hardware pushes the return address, then the flags. At which address (hex) is the return address stored?',
          answer: ['07FF', '0x07FF', '7FF', '0x7FF', '$07FF', '07FFh'],
          explain: 'The first push decrements SP to `0x07FF` and stores the return address there. The flags go to `0x07FE`, and the ISR starts with SP = `0x07FE`.',
        },
      },
      { type: 'text', md: '## Several devices: who goes first?' },
      {
        type: 'text',
        md:
          'When several devices can interrupt, two questions must be answered: which request is served first, and which vector is used. Three classic answers:\n\n' +
          '**Polling in software.** All devices share one IRQ line and one routine. The routine reads the status register of each device in turn; the order of the checks is the priority. Cheap — but with many devices the last one in the list waits for all the checks before it.\n\n' +
          '**[[Daisy chain]].** The request lines are wired together onto one INT line, and the processor’s acknowledge, **INTACK**, is passed from interface to interface in order of priority. An interface that is not requesting passes it on (priority out = priority in AND NOT request); the first one that is requesting keeps it and puts its vector on the data bus. The device nearest the processor always wins. The scheme is simple and easy to extend, but the priority is fixed by the wiring and the acknowledge has to ripple through every interface.',
      },
      { type: 'figure', svg: daisyFig(false), svgNarrow: daisyFig(true), caption: 'A daisy chain of four interfaces. If the network card and the printer both request, INTACK passes the disk, stops at the network card, and vector 2 goes onto the data bus.' },
      {
        type: 'text',
        md: '**Parallel priority.** Each request is ANDed with its bit in a mask register, and a [[Priority encoder|priority encoder]] — the circuit from [Decoders and encoders](#lesson-decoders-encoders) — picks the highest active input. Its output bits form the vector number; its valid output V, ANDed with the global enable, drives INT. All requests are compared at once, and software can decide which devices may interrupt just by writing the mask.',
      },
      {
        type: 'sim',
        id: 'priority-interrupt',
        caption: 'Four interfaces, two priority schemes. Click request lamps, then Acknowledge: in the daisy chain INTACK ripples from the disk towards the printer; with the priority encoder the mask bits and IEN decide what reaches INT.',
      },
      {
        type: 'table',
        head: ['Method', 'Priority from', 'Speed', 'Hardware'],
        rows: [
          ['Software polling', 'the order of the checks in the ISR', 'slow: one status read per device', 'none (one shared IRQ line)'],
          ['[[Daisy chain]]', 'position in the chain (fixed)', 'fast; INTACK ripples through the chain', 'two gates per interface'],
          ['Parallel priority', 'encoder wiring; mask chosen by software', 'fastest: all compared at once', 'mask register + [[priority encoder]]'],
        ],
        caption: 'Three ways to decide which request is served first.',
      },
      {
        type: 'reveal',
        title: 'Nested interrupts, and interrupts in a pipeline',
        md: '* A long ISR can execute EI early, so that more urgent devices may interrupt it. It first sets the mask so that devices of its own or lower priority stay blocked. Each level of nesting needs more stack.\n* In a pipelined processor (see [Pipelining, RISC and CISC](#lesson-pipelining)) several instructions are in flight when a request arrives. Processors make interrupts **precise**: all instructions before some point complete, everything after it is flushed like the wrong path of a branch, and the saved PC is the first instruction that did not complete.\n* The EO-8 in the [CPU simulator](#sim-cpu-sim) has a single interrupt with a fixed vector at address `FF`; its program *Interrupts: IRQ button* shows the same push-PC, push-flags, RETI sequence in an 8-bit machine.',
      },
      { type: 'text', md: '## Try it on EO-8\n\nThe [CPU simulator](#cpu) has the same mechanism in a smaller form. EO-8 keeps the handler address at FF (its one-entry vector table), saves PC and the flags on the stack when it accepts a request, clears IE so the handler is not interrupted again, and returns with RETI. Below, the main loop counts on the LEDs. Press **Run** (▷), then the **IRQ** button a few times: each press runs the handler once and adds one to the display. Watch SP drop by two while the handler runs and come back after RETI.' },
      {
        type: 'sim',
        id: 'cpu-sim',
        params: { program: 'interrupt', panels: ['code', 'registers', 'memory', 'io'], mode: 'instruction', speed: 10 },
        caption: 'EO-8 with an interrupt handler. Run it, then press IRQ: the handler counts the presses on the display.',
      },
      {
        type: 'keypoints',
        items: [
          'An I/O interface decodes its addresses, holds data, status and control registers (the ports) and adapts the device to the bus. Memory-mapped I/O uses ordinary loads and stores; isolated I/O has its own address space and IN/OUT instructions.',
          'Strobe transfers are one-way; a handshake (DATA VALID, DATA ACCEPTED) confirms every step. An asynchronous serial frame is start bit, data bits LSB first, optional parity, stop bit.',
          'Polling keeps the CPU busy-waiting; interrupt-driven I/O costs entry + ISR + return per transfer; DMA costs a set-up, one bus cycle per word (cycle stealing) or the whole burst, and one interrupt per block.',
          R`CPU share $U = r \cdot C / f$. Buffers (FIFOs) and DMA reduce the number of interrupts $r$.`,
          'An interrupt is taken between instructions: push the return address and flags, clear I, fetch the vector, run the ISR, RETI. The ISR must restore everything it changes.',
          R`$t_{lat,max} = t_{disabled} + t_{instr,max} + t_{entry}$. Exceptions and software interrupts use the same mechanism; an NMI cannot be masked.`,
          'Several requests are ordered by software polling, a daisy chain (position = priority) or a mask register and priority encoder (all compared at once).',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the main property of **memory-mapped I/O**?',
        choices: [
          'Device registers have ordinary memory addresses and are read and written with the normal load and store instructions',
          'Devices have their own address space, reached with special IN and OUT instructions',
          'The device copies its data into memory without the processor (direct memory access)',
          'Every device has its own private bus to the processor',
        ],
        answer: 0,
        explain: 'Memory-mapped I/O puts the ports into the memory map, so any load or store (with any addressing mode) can reach them. A separate space with IN/OUT is isolated I/O; copying without the CPU is DMA.',
      },
      {
        type: 'tf',
        q: 'While a processor waits for a slow device by polling its status register, it can go on running other parts of the program.',
        answer: false,
        explain: 'Polling is a busy-wait: the processor executes the status-reading loop until the device is ready and does nothing else meanwhile. Interrupts and DMA free it.',
      },
      {
        type: 'order',
        q: 'Put the steps of servicing an interrupt in order.',
        items: [
          'The device raises its interrupt request',
          'The processor finishes the current instruction',
          'The return address and the flags are pushed on the stack and I is cleared',
          'The vector is fetched and the service routine starts',
          'The routine services the device and ends with RETI',
          'The flags and the return address are popped; the program continues',
        ],
        explain: 'Request, finish the instruction, save PC and flags, vector, service routine, return.',
      },
      {
        type: 'numeric',
        q: 'A UART runs at 9600 bit/s with 1 start bit, 8 data bits, no parity and 1 stop bit. How many characters per second can it carry at most?',
        answer: 960,
        tolerance: 0,
        calc: '9600/10',
        explain: R`Each character takes 10 bit times: $r_{char} = 9600 / 10 = 960$ characters per second (about 1.04 ms each).`,
      },
      {
        type: 'match',
        q: 'Match each event with the kind of interrupt it causes.',
        pairs: [
          ['A timer reaches zero and signals the processor', 'External interrupt'],
          ['An instruction divides by zero', 'Internal interrupt (exception)'],
          ['A program executes a TRAP instruction to ask the operating system for a file', 'Software interrupt'],
        ],
        explain: 'Signals from outside the processor are external; problems caused by the instruction itself are internal (exceptions); an instruction that interrupts on purpose is a software interrupt.',
      },
      {
        type: 'multi',
        q: 'Which of these does the **hardware** do automatically when it accepts an interrupt in the processor of this lesson? (Select all that apply.)',
        choices: [
          'Finish the instruction that is executing',
          'Push the return address onto the stack',
          'Push the flags and clear the interrupt-enable flag I',
          'Save R1 and every other general-purpose register',
          'Read the device’s data register',
        ],
        answer: [0, 1, 2],
        explain: 'The hardware finishes the instruction, saves PC and flags and disables further interrupts. Saving the general registers it uses and reading the device are the job of the service routine.',
      },
      {
        type: 'mcq',
        q: 'In the daisy chain Disk → Network → Keyboard → Printer (disk nearest the CPU), the keyboard and the printer request at the same moment. What happens when the CPU sends INTACK?',
        choices: [
          'The keyboard keeps INTACK and puts its vector on the bus; the printer waits',
          'The printer is served first because it requested last',
          'Both vectors are put on the bus at once',
          'INTACK goes back to the CPU unused',
        ],
        answer: 0,
        explain: 'The disk and network interfaces are not requesting, so they pass INTACK on. The keyboard is the first requesting interface in the chain: it blocks INTACK (its PO stays 0) and supplies its vector. The printer is served at the next acknowledge.',
      },
      {
        type: 'numeric',
        q: 'A processor at 50 MHz has a longest instruction of 10 cycles and an interrupt entry of 8 cycles. A critical section keeps interrupts disabled for up to 32 cycles. What is the worst-case interrupt latency?',
        answer: 1,
        unit: 'µs',
        tolerance: 0.01,
        calc: '(32+10+8)/50e6',
        explain: R`$t_{lat,max} = 32 + 10 + 8 = 50$ cycles; at 50 MHz one cycle is 20 ns, so $50 \times 20 \text{ ns} = 1$ µs.`,
      },
      { type: 'gen', exercise: 'interrupt-stack' },
      { type: 'gen', exercise: 'io-overhead' },
    ],
  });
})();
