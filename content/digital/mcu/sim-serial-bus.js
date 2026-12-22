/* Sim: serial-bus-explorer (interactive) — type a byte and see it sent as a UART frame, an I²C write
 * or read, or an SPI transfer: every bit slot labeled, who drives the line, where the receiver samples.
 * The byte is parsed by EL.mcuKit.parseByte (hex, binary, decimal or a character), never evaluated.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const MK = EL.mcuKit;

  const BAUDS = [1200, 9600, 19200, 115200];
  const I2C_F = [100000, 400000];
  const fmt = (v, u) => EL.util.fmt(v, u, { notation: 'engineering', digits: 3 });

  EL.sim('serial-bus-explorer', {
    title: 'Serial-bus explorer: UART, I²C and SPI',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'microcontrollers',
    description:
      'Type a byte and see it on the wire as a UART frame, an I²C transaction or an SPI transfer — start and stop conditions, parity, acknowledge bits, clock edges and who drives the line in every bit slot.',
    howto:
      '* Type a **byte** as hex (41h, 0x41), binary (0b01000001), decimal (65) or a single character (A), then press Enter.\n' +
      '* **UART**: one wire, no clock. A low **start bit**, the data **LSB first**, an optional **parity** bit, a high **stop bit**. Both ends must agree on the baud rate.\n' +
      '* **I²C**: two open-drain wires. Start and stop are SDA changing while SCL is high; the 7-bit address and the R/W bit go first; the receiver pulls SDA low to **acknowledge** each byte. Colors show who drives SDA.\n' +
      '* **SPI**: the controller selects a peripheral chip with its chip select $\\overline{CS}$ (also called $\\overline{SS}$) and clocks 8 bits out on MOSI while 8 bits come back on MISO. The **mode** sets the clock’s idle level and which edge samples (the arrows).',
    defaults: { proto: 'uart', byte: '0x41', baud: 9600, parity: 'none', stop: 1, bits: 8, addr: '0x48', rw: 0, present: true, i2cf: 100000, mode: 0, reply: '0xA5' },
    create(root, params, ctx) {
      let proto = ['uart', 'i2c', 'spi'].includes(params.proto) ? params.proto : 'uart';
      let byte = MK.parseByte(params.byte).ok ? MK.parseByte(params.byte).value : 0x41;
      let baud = BAUDS.includes(Number(params.baud)) ? Number(params.baud) : 9600;
      let parity = ['none', 'even', 'odd'].includes(params.parity) ? params.parity : 'none';
      let stop = Number(params.stop) === 2 ? 2 : 1;
      let bits = Number(params.bits) === 7 ? 7 : 8;
      let addr = parseAddr7(params.addr);
      if (addr == null) addr = 0x48;
      let rw = Number(params.rw) ? 1 : 0;
      let present = params.present !== false;
      let i2cf = I2C_F.includes(Number(params.i2cf)) ? Number(params.i2cf) : 100000;
      let mode = [0, 1, 2, 3].includes(Number(params.mode)) ? Number(params.mode) : 0;
      let reply = MK.parseByte(params.reply).ok ? MK.parseByte(params.reply).value : 0xa5;
      const say = K.narrator(ctx);

      // a 7-bit address in hex: '48', '0x48', '$48', '48h'
      function parseAddr7(s) {
        const m = String(s == null ? '' : s).trim().replace(/\s/g, '').match(/^(?:0x|\$)?([0-9a-f]{1,2})h?$/i);
        if (!m) return null;
        const v = parseInt(m[1], 16);
        return v <= 0x7f ? v : null;
      }

      /* ---------------------------------------------------------------- controls */
      const protoSeg = ctx.segmented({ label: 'Bus', options: [['uart', 'UART'], ['i2c', 'I²C'], ['spi', 'SPI']], value: proto, onChange: (v) => ((proto = v), sync()) });
      const byteField = MK.field(ctx, {
        label: 'Byte to send', value: MK.hex(byte, 2) + 'h', placeholder: '41h, 65, A', maxlength: 12, width: 104,
        check: (s) => MK.parseByte(s).ok,
        onCommit: (s) => {
          byte = MK.parseByte(s).value;
          sync();
        },
      });
      const gU = ctx.group('UART settings');
      const baudSel = ctx.select({ label: 'Baud rate', options: BAUDS.map((b) => [b, String(b)]), value: baud, group: gU, onChange: (v) => ((baud = Number(v)), sync()) });
      const bitsSel = ctx.select({ label: 'Data bits', options: [[8, '8'], [7, '7']], value: bits, group: gU, onChange: (v) => ((bits = Number(v)), sync()) });
      const parSel = ctx.select({ label: 'Parity', options: [['none', 'none'], ['even', 'even'], ['odd', 'odd']], value: parity, group: gU, onChange: (v) => ((parity = v), sync()) });
      const stopSel = ctx.select({ label: 'Stop bits', options: [[1, '1'], [2, '2']], value: stop, group: gU, onChange: (v) => ((stop = Number(v)), sync()) });
      const gI = ctx.group('I²C settings');
      const addrField = MK.field(ctx, {
        label: '7-bit address (hex)', value: '0x' + MK.hex(addr, 2), placeholder: '0x48', maxlength: 6, width: 86, group: gI,
        check: (s) => parseAddr7(s) != null,
        onCommit: (s) => {
          addr = parseAddr7(s);
          sync();
        },
      });
      const rwSeg = ctx.segmented({ label: 'Direction', options: [[0, 'Write'], [1, 'Read']], value: rw, group: gI, onChange: (v) => ((rw = Number(v)), sync()) });
      const presTg = ctx.toggle({ label: 'A device answers', value: present, group: gI, onChange: (v) => ((present = v), sync()) });
      const fiSel = ctx.select({ label: 'Clock', options: [[100000, '100 kHz'], [400000, '400 kHz']], value: i2cf, group: gI, onChange: (v) => ((i2cf = Number(v)), sync()) });
      const gS = ctx.group('SPI settings');
      const modeSel = ctx.select({ label: 'Mode', options: [[0, '0 (CPOL 0, CPHA 0)'], [1, '1 (CPOL 0, CPHA 1)'], [2, '2 (CPOL 1, CPHA 0)'], [3, '3 (CPOL 1, CPHA 1)']], value: mode, group: gS, onChange: (v) => ((mode = Number(v)), sync()) });
      const replyField = MK.field(ctx, {
        label: 'Device sends back', value: MK.hex(reply, 2) + 'h', maxlength: 12, width: 90,
        check: (s) => MK.parseByte(s).ok,
        onCommit: (s) => {
          reply = MK.parseByte(s).value;
          sync();
        },
      });
      const roBits = ctx.readout('Bits on the wire');
      const roTime = ctx.readout('Time');
      const roExtra = ctx.readout('Note');

      function sync() {
        K.show(gU, proto === 'uart');
        K.show(gI, proto === 'i2c');
        K.show(gS, proto === 'spi');
        K.show(replyField, proto === 'spi' || (proto === 'i2c' && rw === 1));
        draw();
        emit();
      }

      /* ---------------------------------------------------------------- frames */
      function uartSlots() {
        return MK.uart(byte, { bits, parity, stop }).map((s) => ({
          label: s.k === 'start' ? 'start' : s.k === 'stop' ? 'stop' : s.k === 'p' ? 'P' : 'D' + s.i,
          v: s.v, kind: s.k,
        }));
      }
      function i2cSlots() {
        return MK.i2c(addr, rw, rw ? reply : byte, { present }).map((s) => {
          let label = '';
          if (s.k === 'S') label = 'S';
          else if (s.k === 'P') label = 'P';
          else if (s.k === 'a') label = 'A' + s.i;
          else if (s.k === 'rw') label = rw ? 'R' : 'W';
          else if (s.k === 'ack') label = s.v ? 'NACK' : 'ACK';
          else label = 'D' + s.i;
          return Object.assign({ label }, s);
        });
      }
      function frameInfo() {
        if (proto === 'uart') {
          const n = 1 + bits + (parity === 'none' ? 0 : 1) + stop;
          return { bits: n, time: n / baud, extra: Math.floor(baud / n) + ' bytes/s max' };
        }
        if (proto === 'i2c') {
          const clocks = present ? 18 : 9;
          return { bits: clocks, time: (clocks + 1) / i2cf, extra: 'address byte ' + MK.hex(MK.i2cAddrByte(addr, rw), 2) + 'h' };
        }
        const m = MK.spiMode(mode);
        return { bits: 8, time: 8 / 1e6, extra: 'CPOL ' + m.cpol + ', CPHA ' + m.cpha + ' · time for a 1 MHz clock' };
      }

      /* ---------------------------------------------------------------- drawing */
      const heightFor = () => 330;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      c.onResize(() => draw());
      ctx.onSettings(() => draw());

      const LW = 74;
      function cellLabels(t, X, n, y, slots, colorOf) {
        const sw = X(1) - X(0);
        slots.forEach((s, i) => {
          const xc = (X(i) + X(i + 1)) / 2;
          const col = colorOf ? colorOf(s) : t.ink;
          const small = sw < 34 && s.label.length > 2;
          D.label(g, small ? s.label.slice(0, 1) : s.label, xc, y, { align: 'center', size: small ? 9.5 : 10.5, bold: true, color: col });
        });
      }
      function level(g0, pts, col, lw) {
        g.save();
        g.strokeStyle = col;
        g.lineWidth = lw || 2.2;
        g.lineJoin = 'round';
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.stroke();
        g.restore();
      }
      function header(t, W, txt) {
        D.label(g, txt, 12, 16, { size: 12.5, bold: true, color: t.ink });
        const b = MK.parseByte(byteField.input.value);
        const v = proto === 'i2c' && rw ? reply : byte;
        const ch = MK.charOf(v);
        D.label(g, 'data byte: ' + MK.hex(v, 2) + 'h = ' + MK.bin4(v) + ' = ' + v + (ch ? ' = ' + ch : ''), 12, 36, { size: 11.5, mono: true, raw: true, color: t.muted });
        return b;
      }

      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        if (proto === 'uart') drawUart(t, W);
        else if (proto === 'i2c') drawI2c(t, W);
        else drawSpi(t, W);
        const f = frameInfo();
        roBits.set(String(f.bits) + (proto === 'i2c' ? ' clocks' : ''));
        roTime.set(fmt(f.time, 's'));
        roExtra.set(f.extra);
        narrate(f);
      }

      function drawUart(t, W) {
        const slots = uartSlots();
        const n = slots.length + 2; // one idle slot each side
        const x0 = 12 + LW, x1 = W - 14;
        const X = (k) => x0 + ((k + 1) / n) * (x1 - x0);
        header(t, W, 'UART frame, ' + baud + ' baud, ' + bits + (parity === 'none' ? 'N' : parity[0].toUpperCase()) + stop + ' — the receiver samples the middle of each bit');
        const top = 110, bot = 160;
        D.label(g, 'TX line', 12, (top + bot) / 2, { size: 11.5, bold: true, mono: true, color: t.ink });
        D.label(g, 'idle 1', x0 + 2, top - 10, { size: 9.5, color: t.muted });
        // waveform
        const pts = [[x0, top]];
        let lv = 1;
        slots.forEach((s, i) => {
          const y = s.v ? top : bot;
          if (s.v !== lv) pts.push([X(i), lv ? top : bot]);
          pts.push([X(i), y], [X(i + 1), y]);
          lv = s.v;
        });
        pts.push([X(slots.length), lv ? top : bot], [X(slots.length), top], [x1, top]);
        // shading per kind
        slots.forEach((s, i) => {
          const col = s.kind === 'start' || s.kind === 'stop' ? t.analog : s.kind === 'p' ? t.warn : t.digital;
          g.save();
          g.fillStyle = K.rgba(col, t.dark ? 0.12 : 0.07);
          g.fillRect(X(i) + 1, top - 30, X(i + 1) - X(i) - 2, bot - top + 64);
          g.restore();
          // sample point
          const xm = (X(i) + X(i + 1)) / 2;
          g.save();
          g.fillStyle = col;
          g.beginPath();
          g.arc(xm, s.v ? top : bot, 3.2, 0, Math.PI * 2);
          g.fill();
          g.restore();
          D.label(g, String(s.v), xm, bot + 20, { align: 'center', size: 12, bold: true, mono: true, color: col });
        });
        level(g, pts, t.ink, 2.4);
        cellLabels(t, X, slots.length, top - 20, slots, (s) => (s.kind === 'start' || s.kind === 'stop' ? t.analog : s.kind === 'p' ? t.warn : t.digital));
        // bit-time bracket
        const R = EL.regKit;
        R.bracket(g, X(1), X(2), bot + 42, '1 bit = ' + fmt(1 / baud, 's'), { color: t.muted, size: 10.5 });
        D.label(g, 'order on the wire: start, D0 (LSB) … D' + (bits - 1) + (parity === 'none' ? '' : ', parity') + ', stop', x0, bot + 70, { size: 11, color: t.muted });
        if (bits === 7 && byte > 0x7f) D.label(g, 'bit 7 of ' + MK.hex(byte, 2) + 'h is not sent with 7 data bits', x0, bot + 90, { size: 11, bold: true, color: t.bad });
      }

      function drawI2c(t, W) {
        const slots = i2cSlots();
        const n = slots.length + 1;
        const x0 = 12 + LW, x1 = W - 14;
        const X = (k) => x0 + ((k + 0.5) / n) * (x1 - x0);
        header(t, W, 'I²C ' + (rw ? 'read' : 'write') + ' to address ' + MK.hex(addr, 2) + 'h at ' + i2cf / 1000 + ' kHz — SDA may change only while SCL is low');
        const sT = 92, sB = 132, cT = 170, cB = 206;
        D.label(g, 'SDA', 12, (sT + sB) / 2, { size: 11.5, bold: true, mono: true, color: t.ink });
        D.label(g, 'SCL', 12, (cT + cB) / 2, { size: 11.5, bold: true, mono: true, color: t.ink });
        const byCol = (by) => (by === 'slave' ? t.analog : by === 'none' ? t.muted : t.digital);
        // SDA: each slot drawn in the color of its driver; released (pulled up) = muted
        let prevY = sT;
        let xPrev = x0;
        level(g, [[x0, sT], [X(0), sT]], t.muted, 2);
        slots.forEach((s, i) => {
          const xa = X(i), xb = X(i + 1), xm = (xa + xb) / 2;
          let pts;
          let col = byCol(s.by);
          if (s.k === 'S') pts = [[xa, sT], [xm, sT], [xm + 6, sB], [xb, sB]];
          else if (s.k === 'P') pts = [[xa, prevY], [xa + 4, sB], [xm, sB], [xm + 6, sT], [xb, sT]];
          else {
            const y = s.v ? sT : sB;
            pts = [[xa, prevY], [xa + 5, y], [xb, y]];
            if (s.k === 'ack' && s.by === 'none') col = t.bad;
          }
          g.save();
          g.fillStyle = K.rgba(col, t.dark ? 0.14 : 0.08);
          g.fillRect(xa + 1, sT - 28, xb - xa - 2, sB - sT + 30);
          g.restore();
          level(g, pts, col, 2.4);
          prevY = pts[pts.length - 1][1];
          xPrev = xb;
          if (s.k !== 'S' && s.k !== 'P') D.label(g, String(s.v), xm + 2, sB + 14, { align: 'center', size: 10.5, bold: true, mono: true, color: col });
        });
        level(g, [[xPrev, sT], [x1, sT]], t.muted, 2);
        // SCL: high in the middle of every data slot, high through S and P
        const scl = [[x0, cT]];
        slots.forEach((s, i) => {
          const xa = X(i), xb = X(i + 1), w = xb - xa;
          if (s.k === 'S') scl.push([xa, cT], [xm2(xa, xb) + w * 0.3, cT], [xm2(xa, xb) + w * 0.34, cB], [xb, cB]);
          else if (s.k === 'P') scl.push([xa, cB], [xa + w * 0.2, cB], [xa + w * 0.24, cT], [xb, cT]);
          else scl.push([xa, cB], [xa + w * 0.25, cB], [xa + w * 0.29, cT], [xa + w * 0.71, cT], [xa + w * 0.75, cB], [xb, cB]);
        });
        scl.push([x1, cT]);
        level(g, scl, t.accent, 2);
        cellLabels(t, X, slots.length, sT - 16, slots, (s) => (s.k === 'ack' && s.by === 'none' ? t.bad : byCol(s.by)));
        // bracket the address byte and the data byte
        const R = EL.regKit;
        R.bracket(g, X(1), X(9), cB + 22, 'address byte ' + MK.hex(MK.i2cAddrByte(addr, rw), 2) + 'h = ' + MK.bin(addr, 7) + ' + ' + rw, { color: t.digital, size: 10.5 });
        if (present) R.bracket(g, X(10), X(18), cB + 22, 'data ' + MK.hex(rw ? reply : byte, 2) + 'h', { color: rw ? t.analog : t.digital, size: 10.5 });
        // legend
        const ly = cB + 58;
        let x = x0;
        [['controller drives', t.digital], ['device drives', t.analog], ['nobody: pull-up holds it high', t.muted]].forEach(([txt, col]) => {
          g.save();
          g.fillStyle = col;
          g.fillRect(x, ly - 5, 14, 10);
          g.restore();
          x += 20 + D.label(g, txt, x + 20, ly, { size: 10.5, color: t.muted }) + 16;
        });
        if (!present) D.label(g, 'No device has this address: SDA stays high in the ACK slot (NACK), so the controller gives up and sends a stop.', x0, ly + 22, { size: 11, bold: true, color: t.bad });
      }
      const xm2 = (a, b) => (a + b) / 2;

      function drawSpi(t, W) {
        const m = MK.spiMode(mode);
        const n = 10; // idle, 8 bits, idle
        const x0 = 12 + LW, x1 = W - 14;
        const X = (k) => x0 + (k / n) * (x1 - x0); // bit i occupies [X(i+1), X(i+2)]
        header(t, W, 'SPI mode ' + mode + ' (CPOL ' + m.cpol + ', CPHA ' + m.cpha + '), MSB first — one byte out on MOSI, one byte back on MISO');
        const rows = [['~CS', 70], ['SCLK', 122], ['MOSI', 174], ['MISO', 226]];
        const hh = 30;
        rows.forEach(([nm, y]) => K.lbl(g, nm, 12, y + hh / 2, { size: 11.5, bold: true, mono: true, color: nm === 'MISO' ? t.analog : nm === 'MOSI' ? t.digital : t.ink }));
        const hi = (y) => y, lo = (y) => y + hh;
        // SS: low from half a bit before the first to half a bit after the last
        const ssY = rows[0][1];
        level(g, [[x0, hi(ssY)], [X(0.6), hi(ssY)], [X(0.6) + 4, lo(ssY)], [X(9.4), lo(ssY)], [X(9.4) + 4, hi(ssY)], [x1, hi(ssY)]], t.ink, 2.2);
        // SCLK
        const cY = rows[1][1];
        const idle = m.cpol ? hi(cY) : lo(cY), act = m.cpol ? lo(cY) : hi(cY);
        const clk = [[x0, idle]];
        const samples = [];
        for (let i = 0; i < 8; i++) {
          const a = X(i + 1), b = X(i + 2), mid = (a + b) / 2;
          if (m.cpha === 0) {
            clk.push([mid, idle], [mid, act], [b, act], [b, idle]);
            samples.push(mid);
          } else {
            clk.push([a, idle], [a, act], [mid, act], [mid, idle]);
            samples.push(mid);
          }
        }
        clk.push([x1, idle]);
        level(g, clk, t.accent, 2);
        // data lines, MSB first; they change at the start of each bit slot
        const dataRow = (y, val, col) => {
          const top = hi(y), bot = lo(y);
          const pts = [];
          // before and after: undefined (drawn mid-level)
          level(g, [[x0, (top + bot) / 2], [X(1), (top + bot) / 2]], K.rgba(t.muted, 0.6), 1.5);
          let prev = null;
          for (let i = 0; i < 8; i++) {
            const v = (val >> (7 - i)) & 1;
            const yy = v ? top : bot;
            if (prev === null) pts.push([X(1), (top + bot) / 2], [X(1) + 4, yy]);
            else if (prev !== v) pts.push([X(i + 1), prev ? top : bot], [X(i + 1) + 4, yy]);
            pts.push([X(i + 2), yy]);
            prev = v;
            D.label(g, String(v), (X(i + 1) + X(i + 2)) / 2, bot + 11, { align: 'center', size: 10.5, bold: true, mono: true, color: col });
          }
          level(g, pts, col, 2.4);
          level(g, [[X(9), (top + bot) / 2], [x1, (top + bot) / 2]], K.rgba(t.muted, 0.6), 1.5);
        };
        dataRow(rows[2][1], byte, t.digital);
        dataRow(rows[3][1], reply, t.analog);
        // sampling edges
        samples.forEach((xs, i) => {
          g.save();
          g.strokeStyle = K.rgba(t.good, 0.75);
          g.setLineDash([3, 3]);
          g.beginPath();
          g.moveTo(xs, cY - 6);
          g.lineTo(xs, lo(rows[3][1]) + 2);
          g.stroke();
          g.restore();
          const up = (m.cpol === 0) === (m.cpha === 0);
          D.arrow(g, xs, up ? lo(cY) - 2 : hi(cY) + 2, xs, up ? hi(cY) + 4 : lo(cY) - 4, { color: t.good, width: 1.6, head: 6 });
          D.label(g, 'D' + (7 - i), xs, cY - 12, { align: 'center', size: 10, bold: true, color: t.muted });
        });
        const up = (m.cpol === 0) === (m.cpha === 0);
        D.label(g, 'green arrows: both ends sample on the ' + (up ? 'rising' : 'falling') + ' edge; the data changes on the other edge', x0, lo(rows[3][1]) + 30, { size: 11, color: t.good });
      }

      function narrate(f) {
        let s;
        if (proto === 'uart') s = 'A UART frame of **' + MK.hex(byte, 2) + 'h**: ' + f.bits + ' bit times of ' + fmt(1 / baud, 's') + ' each = **' + fmt(f.time, 's') + '**. There is no clock wire — the receiver starts timing at the falling edge of the start bit and samples each bit near its middle, so both ends must use the same baud rate (within a few percent).';
        else if (proto === 'i2c') {
          const ab = MK.i2cAddrByte(addr, rw);
          s = 'The first byte is the 7-bit address **' + MK.hex(addr, 2) + 'h** shifted left with the R/W bit (' + rw + ') at the end: **' + MK.hex(ab, 2) + 'h**. ' + (present ? (rw ? 'The device answers ACK, then drives the data byte; the controller sends NACK after the last byte it wants and then a stop.' : 'The device answers ACK (pulls SDA low), the controller sends the data byte and the device acknowledges it.') : 'Nobody answers: the ACK slot stays high (NACK).');
        } else {
          const m = MK.spiMode(mode);
          s = 'SPI mode ' + mode + ': the clock idles ' + (m.cpol ? 'high' : 'low') + ' and data is sampled on the ' + (m.cpha ? 'second' : 'first') + ' edge of each clock pulse. While **' + MK.hex(byte, 2) + 'h** shifts out on MOSI, the peripheral’s **' + MK.hex(reply, 2) + 'h** shifts in on MISO — every SPI transfer is an exchange. No addresses: the chip-select wire $\\overline{CS}$ picks the peripheral.';
        }
        say(s);
      }

      /* ---------------------------------------------------------------- state */
      function state() {
        const f = frameInfo();
        const st = { proto, byte: MK.hex(byte, 2), byteValue: byte, frameBits: f.bits, frameTime: f.time };
        if (proto === 'uart') Object.assign(st, { baud, bits, parity, stop, bitTime: 1 / baud, frame: uartSlots().map((s) => s.v).join('') });
        if (proto === 'i2c') Object.assign(st, { addr: MK.hex(addr, 2), rw, present, addrByte: MK.hex(MK.i2cAddrByte(addr, rw), 2), ack: present ? 0 : 1, i2cf });
        if (proto === 'spi') Object.assign(st, { mode, cpol: MK.spiMode(mode).cpol, cpha: MK.spiMode(mode).cpha, reply: MK.hex(reply, 2) });
        return st;
      }
      const emit = () => ctx.emit(state());
      sync();

      return {
        state,
        set(p) {
          if (!p) return;
          if (p.proto && ['uart', 'i2c', 'spi'].includes(p.proto)) {
            proto = p.proto;
            protoSeg.set(proto);
          }
          if (p.byte != null) {
            const b = typeof p.byte === 'number' ? { ok: p.byte >= 0 && p.byte <= 255, value: p.byte } : MK.parseByte(p.byte);
            if (b.ok) {
              byte = b.value;
              byteField.set(MK.hex(byte, 2) + 'h');
            }
          }
          if (p.baud != null && BAUDS.includes(Number(p.baud))) {
            baud = Number(p.baud);
            baudSel.input.value = String(baud);
          }
          if (p.bits != null) {
            bits = Number(p.bits) === 7 ? 7 : 8;
            bitsSel.input.value = String(bits);
          }
          if (p.parity && ['none', 'even', 'odd'].includes(p.parity)) {
            parity = p.parity;
            parSel.input.value = parity;
          }
          if (p.stop != null) {
            stop = Number(p.stop) === 2 ? 2 : 1;
            stopSel.input.value = String(stop);
          }
          if (p.addr != null) {
            const a = typeof p.addr === 'number' ? p.addr : parseAddr7(p.addr);
            if (a != null && a <= 0x7f) {
              addr = a;
              addrField.set('0x' + MK.hex(addr, 2));
            }
          }
          if (p.rw != null) {
            rw = Number(p.rw) ? 1 : 0;
            rwSeg.set(rw);
          }
          if (p.present != null) {
            present = !!p.present;
            presTg.input.checked = present;
          }
          if (p.i2cf != null && I2C_F.includes(Number(p.i2cf))) {
            i2cf = Number(p.i2cf);
            fiSel.input.value = String(i2cf);
          }
          if (p.mode != null && [0, 1, 2, 3].includes(Number(p.mode))) {
            mode = Number(p.mode);
            modeSel.input.value = String(mode);
          }
          if (p.reply != null) {
            const b = typeof p.reply === 'number' ? { ok: true, value: p.reply & 0xff } : MK.parseByte(p.reply);
            if (b.ok) {
              reply = b.value;
              replyField.set(MK.hex(reply, 2) + 'h');
            }
          }
          sync();
        },
        destroy() {},
      };
    },
  });
})();
