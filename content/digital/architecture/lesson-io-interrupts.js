/* Digital → Computer design — lesson: Input/output and interrupts.
 * The numbers quoted for the sims come from EL.archKit.ioSchedule and the interrupt-sequence model
 * (checked in the scratch scripts); the stack picture matches the interrupt-sequence sim. */
(function () {
  'use strict';
  const R = String.raw;
  const A = EL.archKit;

  /* ---------- CPU, bus and an I/O interface with its registers */
  function interfaceFig() {
    const W = 760, H = 292;
    const b = A.fig(W, H, 'A processor connected through address, data and control lines to an I/O interface. The interface contains an address decoder that recognizes the addresses FF00 to FF03, and a data register at FF00, a status register at FF01 and a control register at FF02. On the other side it connects to a keyboard. The interface can raise an interrupt request line back to the processor.');
    const C = b.C;
    b.block(20, 60, 110, 164, 'CPU', null, { sz: 17 });
    b.busline([[130, 92], [330, 92]], { head: 'end', n: 16, at: 0.72 });
    b.text(142, 82, 'address', { a: 'l', sz: 12.5, c: C.digital });
    b.busline([[130, 144], [330, 144]], { head: 'both', n: 8, at: 0.72 });
    b.text(146, 134, 'data', { a: 'l', sz: 12.5, c: C.digital });
    b.arrow(130, 196, 330, 196, { w: 2.2, head: 9 });
    b.text(142, 187, 'control: RD, WR', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    // the interface
    b.tint(330, 40, 262, 208, C.accent, { fop: 0.05, r: 10 });
    b.text(461, 30, 'I/O interface (keyboard port)', { sz: 13, c: C.accent });
    b.block(346, 56, 230, 50, 'address decoder', 'FF00–FF03 select this port', { w: 1.6 });
    [['data', 'FF00'], ['status', 'FF01'], ['control', 'FF02']].forEach(([n, a], k) => b.block(346 + k * 78, 132, 74, 52, n, a, { w: 1.6, sz: 12.5, submono: 1 }));
    b.arrow(461, 106, 461, 131, { w: 1.6, head: 7, c: C.muted });
    b.text(468, 123, 'select', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.lines(461, 208, ['reading the data register clears', '“ready” in the status register'], { sz: 12, b: 0, c: C.muted, lh: 16 });
    // the device
    b.block(642, 100, 104, 88, 'keyboard', null, { sz: 13.5 });
    b.arrow(642, 126, 593, 126, { w: 2, head: 8 });
    b.text(617, 118, 'code', { sz: 12, b: 0, c: C.muted });
    b.arrow(642, 162, 593, 162, { w: 2, head: 8 });
    b.text(617, 154, 'strobe', { sz: 12, b: 0, c: C.muted });
    // interrupt request back to the CPU
    b.wire([[461, 248], [461, 274], [75, 274], [75, 236]], { c: C.bad, w: 2.2 });
    b.arrow(75, 240, 75, 225, { c: C.bad, w: 2.2, head: 9 });
    b.text(268, 266, 'IRQ: interrupt request', { sz: 12.5, c: C.bad });
    return b.svg();
  }

  /* ---------- memory-mapped against isolated I/O on address maps (not to scale) */
  function mapFig() {
    const W = 740, H = 326;
    const b = A.fig(W, H, 'Two address maps. Memory-mapped I/O: one 16-bit address space from 0000 to FFFF; memory takes most of it and the keyboard port claims FF00 to FF03, with data at FF00, status at FF01 and control at FF02; an ordinary LOAD reads it. Isolated I/O: a memory address space from 0000 to FFFF that is all memory, and a separate, small I/O address space for the ports; a control line IO/M says which space an address belongs to, and the ports are reached with IN and OUT instructions.');
    const C = b.C;
    const region = (x, y, w, h, text, c, q) => {
      b.rect(x, y, w, h, { fill: c, fop: (q && q.fop) || 0.12, c, w: 1.8, r: 0 });
      if (text) b.text(x + w / 2, y + h / 2 + 4.5, text, { sz: 12.5, b: (q && q.b) || 0 });
    };
    const adr = (x, y, t) => b.text(x - 8, y + 4, t, { a: 'r', sz: 12, mono: 1, b: 0, c: C.muted });
    // memory-mapped
    b.panel(8, 8, 356, 310, 'Memory-mapped I/O', { sub: 'one address space; LOAD and STORE reach the ports' });
    region(70, 66, 120, 34, 'other ports', C.muted, { fop: 0.08 });
    region(70, 100, 120, 40, 'keyboard port', C.accent, { fop: 0.2, b: 2 });
    region(70, 140, 120, 120, 'memory', C.good);
    b.text(130, 220, '(RAM, ROM)', { sz: 12, b: 0, c: C.muted });
    adr(70, 66, 'FFFF');
    adr(70, 100, 'FF04');
    adr(70, 140, 'FF00');
    adr(70, 260, '0000');
    b.wire([[190, 104], [204, 104], [204, 136], [190, 136]], { c: C.accent, w: 1.6 });
    b.line(204, 120, 216, 120, { c: C.accent, w: 1.6 });
    [['FF00', 'data'], ['FF01', 'status'], ['FF02', 'control']].forEach(([a, n], k) => {
      b.text(222, 104 + k * 18, a, { a: 'l', sz: 12.5, mono: 1, c: C.accent });
      b.text(262, 104 + k * 18, n, { a: 'l', sz: 12.5, b: 0 });
    });
    b.rect(204, 222, 150, 38, { fill: C.panel, c: C.line, w: 1.2, r: 5 });
    b.text(279, 238, 'LOAD R2, [0xFF00]', { sz: 12.5, mono: 1 });
    b.text(279, 254, 'reads the keyboard', { sz: 11.5, b: 0, c: C.muted });
    b.text(22, 300, 'The port claims 4 of the 65,536 addresses.', { a: 'l', sz: 12, b: 0, c: C.muted });
    // isolated
    b.panel(376, 8, 356, 310, 'Isolated I/O', { sub: 'two address spaces; IN and OUT reach the ports' });
    region(432, 66, 110, 194, 'memory', C.good);
    b.text(487, 182, '(all of it)', { sz: 12, b: 0, c: C.muted });
    adr(432, 66, 'FFFF');
    adr(432, 260, '0000');
    b.text(487, 278, 'memory space', { sz: 12, b: 0, c: C.muted });
    region(610, 150, 104, 34, 'other ports', C.muted, { fop: 0.08 });
    region(610, 184, 104, 40, 'keyboard port', C.accent, { fop: 0.2, b: 2 });
    region(610, 224, 104, 36, 'other ports', C.muted, { fop: 0.08 });
    adr(610, 150, 'FF');
    adr(610, 260, '00');
    b.text(662, 278, 'I/O space', { sz: 12, b: 0, c: C.muted });
    // the line that tells the two spaces apart
    b.text(628, 80, 'IO/', { a: 'r', sz: 13, mono: 1, b: 2, c: C.bad });
    b.bar(628, 80, 'M', { a: 'l', sz: 13, b: 2, c: C.bad });
    b.text(576, 97, '0: memory', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(576, 113, '1: I/O port', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.arrow(596, 118, 546, 140, { c: C.bad, w: 1.6, head: 7 });
    b.arrow(640, 120, 656, 147, { c: C.bad, w: 1.6, head: 7 });
    b.text(390, 300, 'The same address can mean a memory word or a port.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- the address decoder of the keyboard port */
  function decoderFig() {
    const W = 740, H = 296;
    const b = A.fig(W, H, 'Address decoding for the keyboard port at FF00 to FF03. The sixteen address bits are 1111 1111 0000 00 followed by two bits that can be anything. The upper fourteen bits, A15 to A2, go to a 14-input AND gate with six inverted inputs; its output enables a 2-to-4 decoder. The lower two bits, A1 and A0, are the select inputs of that decoder: 00 selects the data register at FF00, 01 the status register at FF01, 10 the control register at FF02, and 11, address FF03, is not used.');
    const C = b.C;
    const bits = '11111111000000xx'.split('');
    const cs = b.cells(24, 58, bits, {
      w: 30, h: 34, group: 4, gap: 10, size: 15,
      fill: (k) => (k < 14 ? 'var(--c-panel)' : 'none'),
      stroke: (k) => (k < 14 ? C.accent : C.good),
      color: (k) => (k < 14 ? C.ink : C.good),
    });
    bits.forEach((v, k) => b.text(cs.cx[k], 50, 'A_{' + (15 - k) + '}', { sz: 15.2, mono: 1, b: 0, c: C.muted }));
    ['F', 'F', '0', '0 to 3'].forEach((t, k) => b.text((cs.cx[4 * k] + cs.cx[4 * k + 3]) / 2, 24, t, { sz: 13, mono: 1, b: 2 }));
    b.text(cs.cx[15] + 28, 24, 'hex', { a: 'l', sz: 12, b: 0, c: C.muted });
    // upper 14 bits -> AND
    const xa = (cs.cx[0] + cs.cx[13]) / 2, xs = (cs.cx[14] + cs.cx[15]) / 2;
    b.wire([[cs.cx[0] - 15, 96], [cs.cx[0] - 15, 106], [cs.cx[13] + 15, 106], [cs.cx[13] + 15, 96]], { c: C.accent, w: 1.6 });
    b.busline([[xa, 106], [xa, 156]], { c: C.accent, n: 14, head: 'end' });
    b.block(xa - 126, 156, 176, 52, '14-input AND', 'the six 0 bits are inverted', { c: C.ink });
    b.arrow(xa + 50, 182, 410, 182, { w: 2.2, head: 9 });
    b.text((xa + 50 + 410) / 2, 173, 'port selected', { sz: 12, b: 0, c: C.muted });
    // lower 2 bits -> 2-to-4 decoder
    b.wire([[cs.cx[14] - 15, 96], [cs.cx[14] - 15, 106], [cs.cx[15] + 15, 106], [cs.cx[15] + 15, 96]], { c: C.good, w: 1.6 });
    b.busline([[xs, 106], [xs, 146]], { c: C.good, n: 2, head: 'end' });
    b.rect(410, 146, 124, 132, { fill: C.panel, c: C.ink, w: 1.8, r: 6 });
    b.text(454, 206, '2-to-4', { sz: 13, b: 2 });
    b.text(454, 223, 'decoder', { sz: 13, b: 2 });
    b.text(418, 186, 'EN', { a: 'l', sz: 12, mono: 1, c: C.muted });
    [['00', 'data register', 'FF00'], ['01', 'status register', 'FF01'], ['10', 'control register', 'FF02'], ['11', 'not used', 'FF03']].forEach(([code, name, a], k) => {
      const y = 166 + k * 31, off = k === 3;
      b.text(526, y + 4.5, code, { a: 'r', sz: 12.5, mono: 1, c: C.good });
      b.arrow(534, y, 580, y, { w: 2, head: 8, c: off ? C.muted : C.ink, dash: off ? '4 3' : undefined });
      b.text(588, y + 4.5, a, { a: 'l', sz: 12.5, mono: 1, c: off ? C.muted : C.ink });
      b.text(628, y + 4.5, name, { a: 'l', sz: 12.5, b: 0, c: off ? C.muted : C.ink });
    });
    b.text(24, 248, 'The upper 14 bits decide whether this port is meant;', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(24, 266, 'the lower 2 pick one of its registers.', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- strobe and source-initiated handshake */
  function handshakeFig() {
    const W = 760, H = 254;
    const b = A.fig(W, H, 'Two timing diagrams. Strobe: the source puts data on the bus and pulses the strobe line while the data is valid; nothing comes back. Handshake: 1, the source puts data on the bus and raises DATA VALID. 2, the destination takes the data and raises DATA ACCEPTED. 3, the source drops DATA VALID and may remove the data. 4, the destination drops DATA ACCEPTED, ready for the next transfer.');
    const C = b.C;
    const name = (x, y, t, sub) => {
      b.text(x, y + (sub ? -2 : 4.5), t, { a: 'l', sz: 12.5, b: 2 });
      if (sub) b.text(x, y + 13, sub, { a: 'l', sz: 11.5, b: 0, c: C.muted });
    };
    // strobe
    b.panel(8, 8, 232, 238, 'Strobe: one way');
    const Xs = (t) => 96 + t * 1.32;
    name(22, 72, 'DATA');
    b.zline(Xs(0), Xs(14), 72);
    b.busv(Xs(14), Xs(86), 72, 'valid', { c: C.accent, tc: C.accent });
    b.zline(Xs(86), Xs(100), 72);
    name(22, 124, 'STROBE');
    b.steps(Xs, 137, 111, [[0, 0], [34, 1], [62, 0]], 100, { c: C.good, w: 2.4 });
    b.lines(22, 172, ['The source pulses the strobe', 'while the data is valid. It never', 'learns whether the data was', 'really taken.'], { a: 'l', sz: 12, b: 0, c: C.muted, lh: 16 });
    // handshake
    b.panel(252, 8, 500, 238, 'Handshake: every step is answered');
    const X = (t) => 404 + t * 3.3;
    const rows = [72, 130, 192];
    name(266, rows[0], 'DATA', 'bus, from the source');
    name(266, rows[1], 'DATA VALID', 'from the source');
    name(266, rows[2], 'DATA ACCEPTED', 'from the destination');
    b.zline(X(0), X(10), rows[0]);
    b.busv(X(10), X(72), rows[0], 'data valid', { c: C.accent, tc: C.accent });
    b.zline(X(72), X(100), rows[0]);
    const vUp = 18, aUp = 36, vDn = 62, aDn = 82;
    b.steps(X, rows[1] + 13, rows[1] - 13, [[0, 0], [vUp, 1], [vDn, 0]], 100, { c: C.good, w: 2.4 });
    b.steps(X, rows[2] + 13, rows[2] - 13, [[0, 0], [aUp, 1], [aDn, 0]], 100, { c: C.analog, w: 2.4 });
    // which edge causes which
    const cause = (x1, y1, x2, y2) => b.arrow(x1, y1, x2, y2, { c: C.muted, w: 1.5, head: 7, dash: '4 3' });
    cause(X(vUp) + 4, rows[1] - 2, X(aUp) - 4, rows[2] - 4);
    cause(X(aUp) + 4, rows[2] - 9, X(vDn) - 4, rows[1] + 5);
    cause(X(vDn) + 4, rows[1] + 8, X(aDn) - 4, rows[2] - 2);
    b.num(X(vUp), rows[1] - 28, 1);
    b.num(X(aUp), rows[2] + 30, 2);
    b.num(X(vDn), rows[1] - 28, 3);
    b.num(X(aDn), rows[2] + 30, 4);
    return b.svg();
  }

  /* ---------- one UART frame: the letter K (0x4B) */
  function uartFig() {
    const bits = [0, 1, 1, 0, 1, 0, 0, 1, 0, 1]; // start, D0..D7, stop
    const names = ['start', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'stop'];
    const W = 760, H = 176, x0 = 20, idle = 36, cw = 52, xa = x0 + idle, yH = 58, yL = 98;
    const b = A.fig(W, H, 'One asynchronous serial frame carrying the letter K, hex 4B. The idle line is 1. A start bit of 0 begins the frame, then the eight data bits follow least significant first: 1, 1, 0, 1, 0, 0, 1, 0. A stop bit of 1 ends it. The receiver samples each bit in its middle.');
    const C = b.C;
    const xe = xa + 10 * cw;
    b.rect(xa, yH - 9, cw, yL - yH + 18, { fill: C.bad, fop: 0.1, c: 'none', w: 0 });
    b.rect(xa + 9 * cw, yH - 9, cw, yL - yH + 18, { fill: C.good, fop: 0.1, c: 'none', w: 0 });
    for (let k = 0; k <= 10; k++) b.line(xa + k * cw, yH - 9, xa + k * cw, yL + 9, { c: C.muted, w: 1, dash: '2 3', cap: 'butt' });
    const pts = [[x0, yH], [xa, yH]];
    let prev = 1;
    bits.forEach((v, k) => {
      const x = xa + k * cw, y = v ? yH : yL;
      if (v !== prev) pts.push([x, y]);
      pts.push([x + cw, y]);
      prev = v;
    });
    pts.push([xe + idle, yH]);
    b.wire(pts, { c: C.accent, w: 2.6 });
    bits.forEach((v, k) => {
      const cx = xa + (k + 0.5) * cw, col = k === 0 ? C.bad : k === 9 ? C.good : C.ink;
      b.text(cx, yH - 16, String(v), { sz: 14, b: 2, mono: 1, c: col });
      b.dot(cx, v ? yH : yL, { r: 3.6, c: C.warn });
      b.text(cx, yL + 27, names[k], { sz: 12.5, b: k === 0 || k === 9 ? 2 : 0, c: k === 0 ? C.bad : k === 9 ? C.good : C.muted });
    });
    b.text(x0 + idle / 2, yH - 16, 'idle', { sz: 12, b: 0, c: C.muted });
    b.text(xe + idle / 2, yH - 16, 'idle', { sz: 12, b: 0, c: C.muted });
    b.text(xe + idle + 14, 68, 'K = 0x4B', { a: 'l', sz: 13.5, b: 2 });
    b.text(xe + idle + 14, 86, '= 0100 1011', { a: 'l', sz: 12.5, mono: 1 });
    b.text(xe + idle + 14, 103, 'sent LSB first', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.dim(xa + cw, xa + 2 * cw, 152, '', {});
    b.text(xa + 2 * cw + 12, 156, 'one bit time = 1 / bit rate. Dots: where the receiver samples each bit.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- DMA: the blocks on the buses */
  function dmaFig() {
    const W = 760, H = 324, yA = 270, yD = 298;
    const b = A.fig(W, H, 'Direct memory access. CPU, memory, a DMA controller and an I/O device share the address and data buses. The DMA controller holds an address register, a word count register and a control register. It asks the CPU for the bus with BR (bus request); the CPU answers BG (bus grant) and lets go of the bus. The device asks the controller for a transfer with DREQ and is told to drive or take the data with DACK.');
    const C = b.C;
    b.line(20, yA, 742, yA, { c: C.ink, w: 3.4, cap: 'butt' });
    b.line(20, yD, 742, yD, { c: C.digital, w: 3.4, cap: 'butt' });
    b.text(150, yA - 8, 'address bus', { sz: 12, b: 0, c: C.muted });
    b.text(150, yD + 18, 'data bus', { sz: 12, b: 0, c: C.digital });
    const drop = (x, y) => {
      b.line(x, y, x, yD, { c: C.wire, w: 1.8 });
      b.dot(x, yA, { r: 4, c: C.ink });
      b.dot(x, yD, { r: 4, c: C.digital });
    };
    b.rect(20, 84, 132, 120, { fill: C.panel, c: C.ink, w: 1.8, r: 6 });
    b.text(86, 122, 'CPU', { sz: 17, b: 2 });
    b.lines(86, 150, ['its bus drivers float', 'during a DMA cycle'], { sz: 11.5, b: 0, c: C.muted, lh: 15 });
    drop(86, 204);
    b.block(190, 84, 122, 120, 'memory', null, { sz: 14 });
    drop(251, 204);
    b.tint(352, 62, 216, 152, C.accent, { fop: 0.05, r: 10 });
    b.text(460, 84, 'DMA controller', { sz: 13.5, b: 2, c: C.accent });
    [['address register', '+1 per word'], ['word count', '−1 per word'], ['control', 'direction, mode']].forEach(([n, t], k) => {
      b.rect(364, 96 + k * 37, 192, 31, { fill: C.panel, c: C.ink, w: 1.4, r: 4 });
      b.text(372, 116 + k * 37, n, { a: 'l', sz: 12.5 });
      b.text(548, 116 + k * 37, t, { a: 'r', sz: 11.5, b: 0, c: C.muted });
    });
    drop(460, 214);
    b.block(632, 100, 110, 86, 'I/O device', 'disk, network', { sz: 13 });
    drop(687, 186);
    b.arrow(632, 126, 569, 126, { c: C.warn, w: 2, head: 8 });
    b.text(601, 118, 'DREQ', { sz: 12, b: 2, c: C.warn });
    b.arrow(569, 162, 632, 162, { c: C.warn, w: 2, head: 8 });
    b.text(601, 154, 'DACK', { sz: 12, b: 2, c: C.warn });
    // bus request and bus grant
    b.wire([[520, 62], [520, 24], [60, 24], [60, 72]], { c: C.bad, w: 2.2 });
    b.arrow(60, 70, 60, 84, { c: C.bad, w: 2.2, head: 9 });
    b.text(240, 16, 'BR: bus request (DMA → CPU)', { sz: 12.5, c: C.bad });
    b.wire([[112, 84], [112, 46], [400, 46], [400, 52]], { c: C.good, w: 2.2 });
    b.arrow(400, 48, 400, 62, { c: C.good, w: 2.2, head: 9 });
    b.text(256, 40, 'BG: bus grant (CPU → DMA)', { sz: 12.5, c: C.good });
    return b.svg();
  }

  /* ---------- DMA: handing the buses over for one word (cycle stealing) */
  function dmaTimeFig() {
    const W = 740, H = 282;
    const b = A.fig(W, H, 'Timing of one cycle-stealing DMA transfer. 1: the device has a byte and raises DREQ. 2: the DMA controller raises BR to ask for the buses. 3: the CPU finishes its bus cycle, lets its bus drivers float and raises BG. 4: the DMA controller drives the address and raises DACK; the device puts the byte on the data bus and the memory stores it. 5: the controller drops BR, the CPU drops BG and uses the buses again.');
    const C = b.C;
    const X = (t) => 172 + t * 5.5;
    const rows = { DREQ: 44, BR: 88, BG: 132, BUS: 178, DACK: 236 };
    const name = (y, t, sub) => {
      b.text(14, y - 1, t, { a: 'l', sz: 13, b: 2, mono: t !== 'buses' });
      b.text(14, y + 14, sub, { a: 'l', sz: 11.5, b: 0, c: C.muted });
    };
    name(rows.DREQ, 'DREQ', 'device → DMA');
    name(rows.BR, 'BR', 'DMA → CPU');
    name(rows.BG, 'BG', 'CPU → DMA');
    name(rows.BUS, 'buses', 'driven by');
    name(rows.DACK, 'DACK', 'DMA → device');
    const t1 = 8, t2 = 16, t3 = 34, t4 = 40, t5 = 64, t6 = 70;
    [t1, t2, t3, t4, t5].forEach((t) => b.line(X(t), 26, X(t), 254, { c: C.grid, w: 1.4 }));
    const sig = (y, pts, c) => b.steps(X, y + 12, y - 12, pts, 100, { c, w: 2.4 });
    sig(rows.DREQ, [[0, 0], [t1, 1], [t4 + 6, 0]], C.warn);
    sig(rows.BR, [[0, 0], [t2, 1], [t5, 0]], C.bad);
    sig(rows.BG, [[0, 0], [t3, 1], [t6, 0]], C.good);
    sig(rows.DACK, [[0, 0], [t4, 1], [t5 - 4, 0]], C.warn);
    b.busv(X(0), X(t3 - 2), rows.BUS, 'CPU finishes its bus cycle', { c: C.ink, sz: 12 });
    b.zline(X(t3 - 2), X(t3 + 3), rows.BUS);
    b.busv(X(t3 + 3), X(t5), rows.BUS, 'DMA: one word copied', { c: C.accent, tc: C.accent, fill: C.accent, fop: 0.1, sz: 12 });
    b.zline(X(t5), X(t6), rows.BUS);
    b.busv(X(t6), X(100), rows.BUS, 'CPU continues', { c: C.ink, sz: 12 });
    b.num(X(t1), rows.DREQ - 24, 1);
    b.num(X(t2), rows.BR - 24, 2);
    b.num(X(t3), rows.BG - 24, 3);
    b.num(X(t4), rows.DACK - 24, 4);
    b.num(X(t5), rows.BR - 24, 5);
    b.text(X(100), 272, 'time →', { a: 'r', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- the serial-port example: as given, then the processor's time to scale */
  const U = { baud: 115200, bits: 10, f: 16e6, c1: 250, n: 16, cN: 400 };
  function uartGivenFig() {
    const W = 720, H = 196, x0 = 24, fw = 42;
    const b = A.fig(W, H, 'A continuous stream of characters, each 10 bits long at 115,200 bits per second. In case b every character raises an interrupt that costs 250 cycles. In case c a 16-byte buffer collects 16 characters and then raises one interrupt that costs 400 cycles.');
    const C = b.C;
    const row = (y, title, ticks) => {
      b.text(x0, y - 10, title, { a: 'l', sz: 13, b: 2 });
      for (let k = 0; k < U.n; k++) b.rect(x0 + k * fw + 1, y, fw - 2, 26, { fill: C.accent, fop: 0.1, c: C.accent, w: 1.4, r: 3 });
      ticks.forEach((k) => {
        const x = x0 + (k + 1) * fw;
        b.poly([[x, y + 30], [x - 6, y + 42], [x + 6, y + 42]], { fill: C.bad, c: 'none', w: 0 });
      });
    };
    const all = [];
    for (let k = 0; k < U.n; k++) all.push(k);
    row(40, '(b) every character interrupts: 250 cycles each', all);
    b.text(x0 + fw / 2, 58, 'char', { sz: 11.5, b: 0, c: C.accent });
    b.text(x0 + fw * 1.5, 58, 'char', { sz: 11.5, b: 0, c: C.accent });
    b.text(x0 + fw * 2.5, 58, '…', { sz: 12, b: 0, c: C.accent });
    row(124, '(c) a 16-byte FIFO interrupts once per 16 characters: 400 cycles', [U.n - 1]);
    b.poly([[x0 + 6, 178], [x0, 190], [x0 + 12, 190]], { fill: C.bad, c: 'none', w: 0 });
    b.text(x0 + 20, 190, 'interrupt', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.rect(x0 + 100, 177, 22, 14, { fill: C.accent, fop: 0.1, c: C.accent, w: 1.4, r: 3 });
    b.text(x0 + 130, 190, 'one character: start bit + 8 data bits + stop bit = 10 bits at 115,200 bit/s', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }
  function uartSolvedFig() {
    const per = U.f / (U.baud / U.bits); // CPU cycles per character
    const total = per * U.n;
    const W = 720, H = 226, x0 = 24, k = 672 / total;
    const pct = (v) => (Math.round(v * 1000) / 10) + ' %';
    const b = A.fig(W, H, 'The processor’s time over 16 characters, 22,222 clock cycles, to scale. With one interrupt per character, 250 of every 1389 cycles go into interrupts: 18 percent. With one interrupt per 16 characters, 400 of 22,222 cycles: 1.8 percent.');
    const C = b.C;
    b.text(x0, 22, '(b) one interrupt per character: ' + U.c1 + ' of every ' + Math.round(per) + ' cycles = ' + pct(U.c1 / per), { a: 'l', sz: 13, b: 2 });
    for (let i = 0; i < U.n; i++) {
      const x = x0 + i * per * k;
      b.rect(x, 34, (per - U.c1) * k, 30, { fill: C.good, fop: 0.14, c: C.good, w: 1.2, r: 0 });
      b.rect(x + (per - U.c1) * k, 34, U.c1 * k, 30, { fill: C.bad, fop: 0.55, c: C.bad, w: 1.2, r: 0 });
    }
    b.dim(x0, x0 + per * k, 78, '', {});
    b.text(x0 + per * k + 10, 82, 'one character: 86.8 µs = ' + Math.round(per) + ' cycles at 16 MHz', { a: 'l', sz: 12.5, b: 0 });
    b.text(x0, 124, '(c) one interrupt per ' + U.n + ' characters: ' + U.cN + ' of ' + Math.round(total).toLocaleString('en-US') + ' cycles = ' + pct(U.cN / total), { a: 'l', sz: 13, b: 2 });
    b.rect(x0, 136, (total - U.cN) * k, 30, { fill: C.good, fop: 0.14, c: C.good, w: 1.2, r: 0 });
    b.rect(x0 + (total - U.cN) * k, 136, U.cN * k, 30, { fill: C.bad, fop: 0.55, c: C.bad, w: 1.2, r: 0 });
    b.dim(x0, x0 + total * k, 180, '16 characters = ' + Math.round(total).toLocaleString('en-US') + ' cycles', { below: true, sz: 12.5, c: C.ink });
    b.rect(x0, 206, 22, 14, { fill: C.bad, fop: 0.55, c: C.bad, w: 1.2, r: 0 });
    b.text(x0 + 30, 218, 'interrupt: entry + service routine + return', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.rect(x0 + 310, 206, 22, 14, { fill: C.good, fop: 0.14, c: C.good, w: 1.2, r: 0 });
    b.text(x0 + 340, 218, 'free for the program', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- an interrupt: main program, ISR and the stack */
  const MAIN = [['0100', 'LOAD R1, [R4]'], ['0101', 'ADD  R2, R2, R1'], ['0102', 'ADD  R4, R4, #1'], ['0103', 'SUB  R3, R3, #1'], ['0104', 'BNE  loop']];
  const ISR = [['0200', 'PUSH R1'], ['0201', 'LOAD R1, [0xFF00]'], ['0202', 'STORE R1, [R5]'], ['0203', 'ADD  R5, R5, #1'], ['0204', 'POP  R1'], ['0205', 'RETI']];
  function isrFig() {
    const W = 760, H = 336, lh = 27;
    const b = A.fig(W, H, 'The main program at 0100 to 0104 is interrupted while it executes the ADD at 0101. After that instruction the hardware pushes the return address 0102 and the flags onto the stack at 0FFF and 0FFE, clears I and jumps through vector 1 to the service routine at 0200. The routine saves R1 at 0FFD, reads the key, stores it, restores R1 and returns with RETI, which pops the flags and the return address 0102.');
    const C = b.C;
    const listing = (x, y, w, title, rows, hot) => {
      b.text(x, y - 9, title, { a: 'l', sz: 12.5, c: C.muted });
      b.rect(x, y, w, rows.length * lh + 8, { fill: C.panel, c: C.ink, w: 1.6, r: 6 });
      rows.forEach(([a, t], k) => {
        const yy = y + 4 + k * lh;
        if (hot[a]) b.tint(x + 4, yy + 1, w - 8, lh - 2, hot[a], { fop: 0.16, w: 1.6, r: 4 });
        b.text(x + 12, yy + lh / 2 + 4.5, a, { a: 'l', sz: 12.5, mono: 1, b: 0, c: C.muted });
        b.text(x + 58, yy + lh / 2 + 4.5, t.replace(/\s+/, ' '), { a: 'l', sz: 12.5, mono: 1 });
      });
    };
    listing(20, 50, 210, 'main program', MAIN, { '0101': C.warn, '0102': C.good });
    listing(292, 50, 232, 'interrupt service routine', ISR, { '0200': C.accent, '0205': C.good });
    // the stack
    b.text(566, 41, 'stack (grows down)', { a: 'l', sz: 12.5, c: C.muted });
    [['1000', '(old top)', C.muted], ['0FFF', 'return address 0102', C.bad], ['0FFE', 'flags (I = 1)', C.bad], ['0FFD', 'R1, pushed by the ISR', C.analog]].forEach(([a, t, col], k) => {
      const y = 50 + k * 34;
      b.text(566, y + 20, a, { a: 'l', sz: 12.5, mono: 1, b: 0, c: C.muted });
      if (k) b.tint(608, y, 138, 30, col, { fop: 0.13, w: 1.6, r: 4 });
      else b.rect(608, y, 138, 30, { c: C.muted, w: 1.4, r: 4, dash: '4 3' });
      b.text(677, y + 19.5, t, { sz: 12, b: k ? 1 : 0, c: k ? C.ink : C.muted });
    });
    b.lines(566, 210, ['SP = 1000 before the interrupt,', '0FFE when the ISR starts,', '0FFD after PUSH R1'], { a: 'l', sz: 12, b: 0, c: C.muted, lh: 16 });
    // request, entry and return
    const yI = 54 + lh * 1.5, yR = 54 + lh * 2.5, yS = 54 + lh * 0.5, yE = 54 + lh * 5.5;
    b.lines(20, 218, ['IRQ rises while the ADD at 0101', 'runs: the CPU finishes it first.'], { a: 'l', sz: 12.5, c: C.warn, lh: 17 });
    b.route([[230, yI], [266, yI], [266, yS], [292, yS]], { c: C.bad, w: 2.2, head: 9 });
    b.route([[524, yE], [544, yE], [544, 300], [250, 300], [250, yR], [230, yR]], { c: C.good, w: 2.2, head: 9 });
    b.lines(292, 246, ['entry (hardware): push 0102,', 'push the flags, I ← 0,', 'PC ← M[0001] = 0200'], { a: 'l', sz: 12.5, c: C.bad, lh: 17 });
    b.text(262, 322, 'RETI: pop the flags (I = 1 again), pop PC = 0102', { a: 'l', sz: 12.5, c: C.good });
    return b.svg();
  }

  /* ---------- vectored against non-vectored interrupts */
  function vectorFig() {
    const W = 740, H = 252;
    const b = A.fig(W, H, 'Vectored and non-vectored interrupts. Vectored: during the acknowledge the keyboard interface gives its vector number 1; the processor reads entry 1 of the vector table at address 0001, which holds 0200, the start of the keyboard service routine, and jumps there. Non-vectored: every request leads to one fixed address, where a common routine reads the status register of each device in turn until it finds the one that asked.');
    const C = b.C;
    b.panel(8, 8, 424, 236, 'Vectored: the device says who it is');
    b.block(22, 92, 100, 56, 'keyboard', 'interface', { w: 1.6 });
    b.arrow(122, 120, 190, 120, { c: C.accent, w: 2.2, head: 9 });
    b.text(156, 104, 'vector', { sz: 12, c: C.accent });
    b.text(156, 140, 'number 1', { sz: 12, c: C.accent });
    b.text(190, 52, 'vector table', { a: 'l', sz: 12.5, c: C.muted });
    [['0000', 'printer ISR'], ['0001', '0200'], ['0002', 'network ISR'], ['0003', 'disk ISR']].forEach(([a, v], k) => {
      const y = 60 + k * 30, hot = k === 1;
      b.rect(190, y, 142, 30, { fill: hot ? C.accent : C.panel, fop: hot ? 0.16 : 1, c: hot ? C.accent : C.ink, w: hot ? 2 : 1.4, r: 0 });
      b.text(198, y + 20, a, { a: 'l', sz: 12.5, mono: 1, b: 0, c: C.muted });
      b.text(244, y + 20, hot ? v : '→ ' + v, { a: 'l', sz: hot ? 13 : 12, mono: hot, b: hot ? 2 : 0, c: hot ? C.ink : C.muted });
    });
    b.arrow(332, 105, 358, 105, { c: C.accent, w: 2.2, head: 9 });
    b.block(358, 80, 62, 50, 'ISR', '0200', { w: 1.6, c: C.accent, tc: C.ink, submono: 1 });
    b.text(22, 206, 'PC ← M[0001] = 0200: straight to the routine of the', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(22, 222, 'device that asked.', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.panel(444, 8, 288, 236, 'Non-vectored: one fixed address');
    b.rect(458, 50, 260, 138, { fill: C.panel, c: C.ink, w: 1.6, r: 6 });
    b.text(470, 72, 'common routine: who asked?', { a: 'l', sz: 12.5, b: 2 });
    [['disk status?', 'not ready', false], ['network status?', 'not ready', false], ['keyboard status?', 'ready: serve it', true]].forEach(([n, r, ok], k) => {
      const y = 84 + k * 32;
      b.rect(470, y, 236, 26, { fill: ok ? C.good : 'none', fop: 0.14, c: ok ? C.good : C.line, w: ok ? 1.8 : 1.2, r: 4 });
      b.text(478, y + 18, n, { a: 'l', sz: 12, b: 0 });
      b.text(698, y + 18, r, { a: 'r', sz: 12, c: ok ? C.good : C.muted, b: ok ? 2 : 0 });
    });
    b.text(458, 206, 'The routine has to poll the devices; the', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(458, 222, 'order of the checks is the priority.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- the latency example: the three parts as given, then the sums */
  const LAT = { off: 40, ins: 12, entry: 5, f: 20e6 };
  function latencyFig(solved) {
    const W = 720, H = solved ? 236 : 150, x0 = 30, k = 10.6;
    const b = A.fig(W, H, solved
      ? 'The worst-case latency to scale: 40 cycles with interrupts disabled, then the 12-cycle longest instruction, then 5 cycles of entry, 57 cycles in all, 2.85 microseconds at 20 megahertz. Without the disabled section only the instruction and the entry remain: 17 cycles, 0.85 microseconds.'
      : 'The worst case as a time line: the request arrives just after interrupts were disabled. They stay off for up to 40 cycles, then the longest instruction of 12 cycles has to finish, then the entry sequence takes 5 cycles, and only then does the service routine start.');
    const C = b.C;
    const ns = 1e9 / LAT.f;
    const bar = (y, withOff) => {
      let x = x0 + (withOff ? 0 : LAT.off * k);
      if (withOff) {
        b.seg(x, y, LAT.off * k, 34, C.warn, 'interrupts disabled: ' + LAT.off + ' cycles', { fop: 0.16 });
        x += LAT.off * k;
      }
      b.seg(x, y, LAT.ins * k, 34, C.muted, 'instruction: ' + LAT.ins, { fop: 0.12 });
      x += LAT.ins * k;
      b.seg(x, y, LAT.entry * k, 34, C.bad, 'entry: ' + LAT.entry, { fop: 0.22, sz: 12 });
      x += LAT.entry * k;
      b.seg(x, y, 44, 34, C.accent, 'ISR', { fop: 0.16, b: 2 });
      return x;
    };
    const irq = (x, y) => {
      b.arrow(x, y - 26, x, y - 2, { c: C.bad, w: 2.2, head: 9 });
      b.text(x + 8, y - 14, 'IRQ', { a: 'l', sz: 12.5, b: 2, c: C.bad });
    };
    if (!solved) {
      b.text(x0 + 46, 22, 'arrives at the worst moment: interrupts have just been disabled', { a: 'l', sz: 12.5, b: 0, c: C.muted });
      irq(x0, 62);
      bar(62, true);
      b.text(x0, 120, 'critical section', { a: 'l', sz: 12, b: 0, c: C.muted });
      b.text(x0 + LAT.off * k, 120, 'the longest instruction has to finish', { a: 'l', sz: 12, b: 0, c: C.muted });
      b.text(x0, 140, 'How long from IRQ to the first instruction of the ISR?', { a: 'l', sz: 12.5, c: C.accent });
      return b.svg();
    }
    const tot = LAT.off + LAT.ins + LAT.entry, tot2 = LAT.ins + LAT.entry;
    b.text(x0 + 46, 22, 'With the critical section', { a: 'l', sz: 13, b: 2 });
    irq(x0, 44);
    const xe = bar(44, true);
    b.dim(x0, xe, 92, LAT.off + ' + ' + LAT.ins + ' + ' + LAT.entry + ' = ' + tot + ' cycles × ' + ns + ' ns = ' + (tot * ns) / 1000 + ' µs', { below: true, sz: 12.5, c: C.ink, b: 1 });
    b.text(x0 + LAT.off * k + 46, 146, 'Interrupts never disabled', { a: 'l', sz: 13, b: 2 });
    irq(x0 + LAT.off * k, 168);
    bar(168, false);
    b.dim(x0 + LAT.off * k, xe, 216, LAT.ins + ' + ' + LAT.entry + ' = ' + tot2 + ' cycles = ' + (tot2 * ns) / 1000 + ' µs', { below: true, sz: 12.5, c: C.ink, b: 1 });
    return b.svg();
  }

  /* ---------- daisy chain: the network card and the printer are requesting */
  const CHAIN = [['Disk', 3, 0], ['Network', 2, 1], ['Keyboard', 1, 0], ['Printer', 0, 1]]; // name, vector, request
  function daisyFig() {
    const W = 760, H = 276;
    const b = A.fig(W, H, 'Daisy-chain priority with the network card and the printer requesting. All request lines are wired together onto one INT line to the CPU. The CPU answers with INTACK, which enters the disk interface at PI. The disk is not requesting and passes it on: its PO is 1. The network card is requesting, keeps the acknowledge, sets its PO to 0 and puts its vector 2 on the data bus. The keyboard and the printer see PI equal to 0; the printer has to wait. The disk is nearest the CPU and has the highest priority, the printer the lowest.');
    const C = b.C;
    const X = (k) => 160 + k * 150, w = 122, y = 92, h = 92, yInt = 44, yBus = 232;
    b.block(16, 84, 88, 108, 'CPU', null, { sz: 17 });
    b.line(60, yInt, X(3) + w / 2, yInt, { c: C.bad, w: 2.2 });
    b.arrow(60, yInt, 60, 84, { c: C.bad, w: 2.2, head: 9 });
    b.text(72, 33, 'INT = 1: wired-OR of all requests', { a: 'l', sz: 12.5, c: C.bad });
    b.text(W - 14, 33, 'every interface: PO = PI AND NOT REQ', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.line(60, yBus, X(3) + w / 2, yBus, { c: C.digital, w: 3.4 });
    b.arrow(60, yBus, 60, 192, { c: C.digital, w: 2.6, head: 10 });
    b.text(72, 256, 'data bus: vector 2, from the first requesting interface in the chain', { a: 'l', sz: 12.5, c: C.digital });
    b.arrow(104, 138, X(0), 138, { c: C.good, w: 2.4, head: 9 });
    b.text(131, 129, 'INTACK', { sz: 12, b: 2, c: C.good });
    let pi = 1;
    CHAIN.forEach(([n, v, req], k) => {
      const x = X(k), po = pi && !req ? 1 : 0, win = pi && req;
      b.rect(x, y, w, h, { fill: win ? C.accent : C.panel, fop: win ? 0.12 : 1, c: win ? C.accent : C.ink, w: win ? 2.4 : 1.8, r: 6 });
      b.text(x + w / 2, y + 20, n, { sz: 13.5, b: 2 });
      b.text(x + w / 2, y + 37, 'vector ' + v, { sz: 12, mono: 1, b: 0, c: C.muted });
      b.text(x + w / 2, y + 57, 'REQ = ' + req, { sz: 12.5, mono: 1, b: 2, c: req ? C.bad : C.muted });
      b.text(x + 7, y + 81, 'PI=' + pi, { a: 'l', sz: 12, mono: 1, c: pi ? C.good : C.muted });
      b.text(x + w - 7, y + 81, 'PO=' + po, { a: 'r', sz: 12, mono: 1, c: po ? C.good : C.muted });
      b.line(x + w / 2, y, x + w / 2, yInt, { c: req ? C.bad : C.muted, w: req ? 2.2 : 1.4 });
      b.dot(x + w / 2, yInt, { r: 3.6, c: C.bad });
      b.line(x + w / 2, y + h, x + w / 2, yBus, { c: win ? C.digital : C.muted, w: win ? 3 : 1.4 });
      b.dot(x + w / 2, yBus, { r: 3.6, c: C.digital });
      if (k < 3) b.arrow(x + w, 138, X(k + 1), 138, { c: po ? C.good : C.muted, w: po ? 2.4 : 1.6, head: 8, dash: po ? undefined : '4 3' });
      if (win) b.text(x + w / 2, y + h + 18, 'keeps INTACK', { sz: 12, c: C.accent, halo: 1 });
      else if (req) b.text(x + w / 2, y + h + 18, 'waits', { sz: 12, c: C.bad, halo: 1 });
      pi = po;
    });
    b.text(X(0) + 3, y - 8, 'highest', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(X(3) + 3, y - 8, 'lowest', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- parallel priority: mask register and priority encoder, same requests */
  function priorityFig() {
    const W = 740, H = 300;
    const b = A.fig(W, H, 'Parallel priority with the network card and the printer requesting. Each of the four request lines is ANDed with its bit of the mask register, here all ones. The four results go to the inputs I3 (disk, highest) to I0 (printer) of a priority encoder. The highest active input is I2, so the encoder outputs A1 A0 equal to 1 0, vector 2, and its valid output V is 1. V is ANDed with the global enable IEN, which is 1, to give INT equal to 1.');
    const C = b.C;
    const val = (x, y, v, q) => b.text(x, y, String(v), Object.assign({ sz: 12.5, mono: 1, b: 2, c: v ? C.bad : C.muted }, q));
    b.text(14, 30, 'request', { a: 'l', sz: 12.5, c: C.muted });
    b.text(168, 30, 'mask register', { sz: 12.5, c: C.muted });
    b.rect(330, 44, 110, 216, { fill: C.panel, c: C.ink, w: 1.8, r: 6 });
    b.text(394, 158, 'priority', { sz: 13, b: 2 });
    b.text(394, 175, 'encoder', { sz: 13, b: 2 });
    CHAIN.forEach(([n, v, req], k) => {
      const y = 76 + k * 50;
      b.text(14, y + 4.5, n, { a: 'l', sz: 13, b: 2 });
      const g = b.gate('and', 228, y + 8, { h: 34 });
      b.wire([[86, y], [g.ins[0][0], g.ins[0][1]]], { c: req ? C.bad : C.wire, w: req ? 2.4 : 1.8 });
      val(104, y - 7, req);
      b.rect(154, y + 4, 28, 26, { fill: C.panel, c: C.ink, w: 1.6, r: 3 });
      b.text(168, y + 22, '1', { sz: 13, mono: 1, b: 2 });
      b.wire([[182, g.ins[1][1]], [g.ins[1][0], g.ins[1][1]]], { c: C.wire, w: 1.8 });
      b.wire([[g.out[0], g.out[1]], [330, g.out[1]]], { c: req ? C.bad : C.wire, w: req ? 2.4 : 1.8 });
      val(300, g.out[1] - 7, req);
      b.text(338, g.out[1] + 5, 'I_{' + v + '}', { a: 'l', sz: 15.2, mono: 1, c: v === 2 ? C.accent : C.muted });
    });
    b.text(14, 284, 'The disk, on the top input, has the highest priority.', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    // outputs: the vector number and the valid bit
    [['A_{1}', 1, 84], ['A_{0}', 0, 122]].forEach(([nm, v, y]) => {
      b.text(432, y + 5, nm, { a: 'r', sz: 15.2, mono: 1, c: C.muted });
      b.arrow(440, y, 620, y, { c: C.accent, w: 2.2, head: 9 });
      val(470, y - 7, v, { c: C.accent });
    });
    b.text(628, 100, 'vector number', { a: 'l', sz: 12.5, c: C.accent });
    b.text(628, 117, '10 = 2: network', { a: 'l', sz: 12.5, mono: 1, c: C.accent });
    b.text(432, 214.5, 'V', { a: 'r', sz: 12.5, mono: 1, c: C.muted });
    const gi = b.gate('and', 548, 219, { h: 36 });
    b.wire([[440, 210], [gi.ins[0][0], gi.ins[0][1]]], { c: C.bad, w: 2.4 });
    val(470, 203, 1);
    b.wire([[500, 252], [500, gi.ins[1][1]], [gi.ins[1][0], gi.ins[1][1]]], { c: C.bad, w: 2.4 });
    b.text(500, 270, 'IEN = 1', { sz: 12.5, mono: 1, b: 2, c: C.bad });
    b.text(500, 286, 'global enable', { sz: 12, b: 0, c: C.muted });
    b.arrow(gi.out[0], gi.out[1], 650, gi.out[1], { c: C.bad, w: 2.4, head: 9 });
    b.text(658, gi.out[1] - 3, 'INT = 1', { a: 'l', sz: 12.5, mono: 1, b: 2, c: C.bad });
    b.text(658, gi.out[1] + 13, 'to the CPU', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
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
          'You are expecting a package. You could walk to the front door every few minutes to look — and get nothing else done. You could install a doorbell and keep working until it rings. Or, for a big delivery, you could give the driver a key to the storeroom, let them carry the boxes in without you, and only check the packing slip at the end.\n\n' +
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
      { type: 'figure', svg: interfaceFig(), caption: 'An I/O interface between the processor’s bus and a keyboard. The processor only ever sees the three registers; the interface deals with the device.' },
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
      { type: 'figure', svg: mapFig(), caption: 'The same keyboard port in both schemes (maps not to scale). Memory-mapped, it takes four addresses away from memory; isolated, it lives in a second, much smaller address space and a control line says which space is meant.' },
      {
        type: 'text',
        md: 'An interface’s address decoder compares the upper address bits with a fixed pattern. For the keyboard port at `0xFF00`–`0xFF03` it needs $A_{15} \\dots A_2$ = 1111 1111 0000 00 — fourteen bits, the job of one wide AND gate — and passes $A_1A_0$ to a 2-to-4 decoder (see [Decoders and encoders](#lesson-decoders-encoders)) that picks the register; `0xFF03` is unused. A decoder that ignores some address bits answers to several addresses (*partial decoding*): fewer gates, but address space wasted.',
      },
      { type: 'figure', svg: decoderFig(), caption: 'The decoder of the keyboard port. Fourteen address bits have to match one fixed pattern before the port answers at all; the last two only choose among its registers.' },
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
      { type: 'figure', svg: handshakeFig(), caption: 'A strobe transfer and a source-initiated handshake. In the handshake the dashed arrows show which edge causes which: 1 → 2 → 3 → 4.' },
      {
        type: 'text',
        md:
          'Many devices sit on a serial line rather than a parallel bus. Inside their interface a shift register converts between the two, as in [Registers and shift registers](#lesson-shift-registers) (the [serial link](#sim-serial-link) sim shows a byte crossing a single wire). A synchronous link such as SPI sends a clock along with the data. An asynchronous link — the **UART** (universal asynchronous receiver/transmitter) behind most “serial ports” — sends none.\n\n' +
          'The line rests at 1. A character begins with a **start bit** (0), whose falling edge tells the receiver to start timing. Then come the data bits, least significant first, an optional parity bit and one or two **stop bits** (1). The receiver times each bit with its own clock, usually 16 times faster than the bit rate, and samples it near the middle. Because the start bit resynchronizes it for every character, the two clocks only have to agree to within a few percent.',
      },
      { type: 'figure', svg: uartFig(), caption: 'One frame with 8 data bits, no parity and one stop bit: 10 bit times for each character.' },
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
      { type: 'figure', svg: dmaFig(), caption: 'A DMA controller shares the buses with the processor. BR/BG hand the bus over; DREQ/DACK pace the device.' },
      { type: 'figure', svg: dmaTimeFig(), caption: 'One word by cycle stealing. (1) The device has a byte. (2) The controller asks for the buses. (3) The processor finishes its bus cycle, lets its drivers float and grants them. (4) The controller drives the address and the byte goes from the device straight into memory. (5) The controller gives the buses back.' },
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
        problem: 'A UART receives a continuous stream at **115,200 bit/s**, 8N1 (10 bits per character). The processor runs at **16 MHz**. (a) How often does a character arrive? (b) What share of the CPU does it cost if every character interrupts and each interrupt costs **250 cycles**? (c) The UART gets a 16-byte receive buffer (FIFO) and interrupts once per 16 characters; that interrupt costs **400 cycles**. What share now?',
        figure: { svg: uartGivenFig(), caption: 'Sixteen characters of the stream in both cases, with the moments at which the UART interrupts.' },
        steps: [
          R`$r_{char} = 115,200 / 10 = 11,520$ characters per second, one every $1 / 11,520 = 86.8$ µs, which is $86.8 \text{ µs} \times 16 \text{ MHz} \approx 1389$ cycles.`,
          R`(b) $U = 11,520 \times 250 / (16 \times 10^6) = 0.18$: **18 %** of the processor. Polling instead would tie up 100 %, because the CPU could never leave the loop for more than 86.8 µs.`,
          R`(c) $r = 11,520 / 16 = 720$ interrupts per second: $U = 720 \times 400 / (16 \times 10^6) = 0.018$, only **1.8 %**. A small buffer saves most of the entry and return overhead.`,
        ],
        answer: '86.8 µs per character; 18 % of the CPU with one interrupt per character; 1.8 % with a 16-byte FIFO.',
        solved: { svg: uartSolvedFig(), caption: 'The processor’s time over the same 16 characters, to scale. Sixteen entries and returns cost ten times as much as one slightly longer interrupt.' },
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
      { type: 'figure', svg: isrFig(), caption: 'One interrupt, with the same program, addresses and stack as the sim below: the [[stack pointer]] starts at 1000, the hardware pushes the return address and the flags, and the ISR pushes R1.' },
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
      { type: 'figure', svg: vectorFig(), caption: 'With vectors, the number the device supplies selects an entry of the vector table, and that entry is the address of its routine. Without them, one routine has to ask the devices one after the other.' },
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
        figure: { svg: latencyFig(false), caption: 'The worst case: three delays in a row between the request and the service routine.' },
        steps: [
          R`$t_{lat,max} = 40 + 12 + 5 = 57$ cycles.`,
          R`At 20 MHz one cycle is 50 ns: $57 \times 50 \text{ ns} = 2.85$ µs.`,
          R`Without the critical section: $12 + 5 = 17$ cycles = 0.85 µs. Keeping interrupts disabled only as long as really necessary matters more than the instruction lengths.`,
        ],
        answer: '57 cycles = 2.85 µs; 17 cycles = 0.85 µs without the disabled section.',
        solved: { svg: latencyFig(true), caption: 'Both cases to one scale: the critical section is by far the largest part of the wait.' },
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
      { type: 'figure', svg: daisyFig(), caption: 'A daisy chain of four interfaces, with the network card and the printer both requesting: INTACK passes the disk (PO = 1), stops at the network card (PO = 0), and vector 2 goes onto the data bus. The printer is served at the next acknowledge.' },
      {
        type: 'text',
        md: '**Parallel priority.** Each request is ANDed with its bit in a mask register, and a [[Priority encoder|priority encoder]] — the circuit from [Decoders and encoders](#lesson-decoders-encoders) — picks the highest active input. Its output bits form the vector number; its valid output V, ANDed with the global enable, drives INT. All requests are compared at once, and software can decide which devices may interrupt just by writing the mask.',
      },
      { type: 'figure', svg: priorityFig(), caption: 'The same two requests with a mask register and a priority encoder: the network card on input I₂ beats the printer on I₀, so the vector is 10. Clear the network card’s mask bit and the printer wins; clear IEN and INT stays 0 whatever the devices do.' },
      {
        type: 'sim',
        id: 'priority-interrupt',
        caption: 'Four interfaces, two priority schemes. Click request lamps, then Acknowledge: in the daisy chain INTACK ripples from the disk toward the printer; with the priority encoder the mask bits and IEN decide what reaches INT.',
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
          'Polling keeps the CPU busy-waiting; interrupt-driven I/O costs entry + ISR + return per transfer; DMA costs a setup, one bus cycle per word (cycle stealing) or the whole burst, and one interrupt per block.',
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
