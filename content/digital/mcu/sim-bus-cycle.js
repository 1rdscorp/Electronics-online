/* Sim: bus-cycle (animation) — one read or write bus cycle of a small 8-bit microprocessor system,
 * slowed right down. The CPU puts an address on the address bus, a 3-to-8 decoder turns its top lines
 * into one chip select, the CPU pulls ~RD (or ~WR) low, and the selected chip answers on the data bus
 * (or takes the data from it). A slow chip holds READY low and the CPU inserts wait states.
 * The memory map comes from EL.mcuKit's decoder presets; a timing diagram is drawn as time passes.
 * Timing model (ns, t = 0 at the rising clock edge that starts T1, T = clock period):
 *   address valid 30 ns into T1; decoder delay 20 ns; strobe low 15 ns into T2;
 *   read data valid at max(CS + t_acc, strobe + t_OE); the CPU latches the data bus as the strobe
 *   rises at the end of T3 and needs it 20 ns before (setup). Wait states w = fewest whole clocks that
 *   make this work; READY is low through T2 and every Tw that is needed.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const M = EL.memKit;
  const MK = EL.mcuKit;

  const T_ADDR = 30, T_DEC = 20, T_STROBE = 15, T_OE = 40, T_SU = 20, T_HOLD = 15, T_LZ = 10;
  const T_ACC = { ROM: 350, RAM: 100, IO: 150 };
  const SWITCHES0 = 0x3c;
  const romByte = (o) => (0x31 + o * 29 + (o >> 8) * 7) & 0xff;
  const FREQS = [2, 4, 8];

  EL.sim('bus-cycle', {
    title: 'A bus cycle, slowed down',
    kind: 'animation',
    category: 'digital',
    subcategory: 'microcontrollers',
    description:
      'Watch a microprocessor read from and write to its memory and I/O: the address goes out, the decoder selects one chip, the read or write strobe goes low and the data crosses the data bus. A slow chip makes the CPU wait.',
    howto:
      '* The **demo** runs a short sequence: fetch a byte from ROM, read the switches on the I/O port, store it in RAM, read it back, show it on the LEDs, and read an address where nothing is fitted.\n' +
      '* The timing diagram draws itself as time passes: **T1** address out, **T2** strobe low, **Tw** wait states (only when READY is held low), **T3** data taken.\n' +
      '* Choose a **memory map** (the same decoder designs as the address-decoder designer) and a **clock**. At 8 MHz the 350 ns ROM is too slow and needs a wait state.\n' +
      '* To run your own cycle, type an address (hex), pick **Read** or **Write** (and the data to write) and press **Run cycle** — or click the memory map to pick the address. Click the switches on the I/O port to change what it reads.',
    defaults: { map: 'full', fclk: 8, demo: true },
    create(root, params, ctx) {
      let mapId = MK.presets[params.map] ? params.map : 'full';
      let cfg = MK.preset(mapId);
      let A = MK.analyse(cfg);
      let fclk = FREQS.includes(Number(params.fclk)) ? Number(params.fclk) : 8;
      let demo = params.demo !== false;
      let switches = SWITCHES0;
      let leds = 0;
      let ram = {};
      let seqIdx = 0;
      let cyc = null; // the cycle on screen
      let tc = 0; // time inside it (ns)
      let hold = 0; // seconds shown after the end
      let cycles = 0;
      let lastRead = null, lastWrite = null;
      let cpuData = null;
      let manual = { address: 0x0040, op: 'read', data: 0x5a };
      let hits = [];
      const say = K.narrator(ctx);

      const T = () => 1000 / fclk;
      function resetMemory() {
        ram = {};
        cfg.chips.forEach((c) => {
          if (c.kind === 'RAM') ram[c.id] = new Uint8Array(c.size);
        });
      }
      resetMemory();

      /* ---------------------------------------------------------------- the model */
      function readChip(c, off) {
        if (c.kind === 'ROM') return romByte(off);
        if (c.kind === 'RAM') return ram[c.id][off];
        return off === 0 ? leds : off === 1 ? switches : 0x00;
      }
      function makeCycle(address, op, data) {
        address &= 0xffff;
        const s = MK.select(cfg, address);
        const chip = s.chips.length === 1 ? cfg.chips[s.chips[0]] : null;
        const clash = s.chips.length > 1;
        const tCS = T_ADDR + T_DEC;
        const tS = T() + T_STROBE;
        const tacc = chip ? T_ACC[chip.kind] : 0;
        let w = 0;
        if (chip) {
          const tDV = op === 'read' ? Math.max(tCS + tacc, tS + T_OE) : tCS + tacc;
          w = Math.max(0, Math.ceil((tDV + T_SU - 3 * T()) / T() - 1e-9));
        }
        const tEnd = (3 + w) * T();
        const tDV = chip ? Math.max(tCS + tacc, tS + T_OE) : null;
        let value = null;
        if (op === 'read') value = chip ? readChip(chip, s.offset) : clash ? null : 0xff;
        else value = data & 0xff;
        return {
          address, op, data: value, chip, clash, y: s.y, en: s.en, offset: s.offset, w, tCS, tS, tEnd, tDV, tacc,
          tStop: tEnd + 0.45 * T(), applied: false,
        };
      }
      function demoList() {
        // addresses taken from the map: the first image of each chip and a free page
        const first = (id) => {
          const c = A.chips.find((x) => x.id === id);
          return c && c.first ? c.first[0] : null;
        };
        let free = null;
        for (let p = 255; p >= 0; p--)
          if (A.pages[p] === -1) {
            free = (p << 8) | 0x10;
            break;
          }
        const list = [];
        const rom = first('rom'), io = first('io'), r0 = first('ram0');
        if (rom != null) list.push({ address: rom, op: 'read', why: 'fetch' });
        if (io != null) list.push({ address: io + 1, op: 'read', why: 'switches' });
        if (r0 != null) list.push({ address: r0 + 0x40, op: 'write', data: 'sw', why: 'store' });
        if (r0 != null) list.push({ address: r0 + 0x40, op: 'read', why: 'load' });
        if (io != null) list.push({ address: io, op: 'write', data: 'sw', why: 'leds' });
        if (free != null) list.push({ address: free, op: 'read', why: 'free' });
        return list;
      }
      function startNext() {
        const list = demoList();
        if (!list.length) return;
        const d = list[seqIdx % list.length];
        seqIdx++;
        const data = d.data === 'sw' ? (lastRead && lastRead.data != null ? lastRead.data : switches) : d.data || 0;
        begin(makeCycle(d.address, d.op, data));
      }
      function begin(c) {
        cyc = c;
        tc = -0.25 * T();
        hold = 0;
        cpuData = null;
      }
      function apply() {
        if (!cyc || cyc.applied) return;
        cyc.applied = true;
        cycles++;
        const c = cyc;
        if (c.op === 'read') {
          cpuData = c.data;
          lastRead = { address: c.address, data: c.data, chip: c.chip ? c.chip.name : null };
        } else {
          if (c.chip && c.chip.kind === 'RAM') ram[c.chip.id][c.offset] = c.data;
          if (c.chip && c.chip.kind === 'IO' && c.offset === 0) leds = c.data;
          lastWrite = { address: c.address, data: c.data, chip: c.chip ? c.chip.name : null, stored: !!(c.chip && (c.chip.kind === 'RAM' || (c.chip.kind === 'IO' && c.offset === 0))) };
        }
      }
      function phase(t) {
        if (!cyc) return 'idle';
        if (t < 0) return 'idle';
        if (t >= cyc.tEnd) return 'done';
        const n = Math.floor(t / T());
        if (n === 0) return 'T1';
        if (n === 1) return 'T2';
        if (n < 2 + cyc.w) return 'Tw';
        return 'T3';
      }

      /* ---------------------------------------------------------------- canvas and controls */
      const YMAP = 270, YT = 330;
      const ROWS = ['CLK', 'A15–A0', '~CS', '~RD', '~WR', 'READY', 'D7–D0'];
      const RH = 26;
      const heightFor = () => YT + 22 + ROWS.length * RH + 46;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let lastPh = null, lastApplied = null;
      const loop = ctx.loop(frame);
      ctx.playbar(loop, {
        reset: () => {
          seqIdx = 0;
          cycles = 0;
          leds = 0;
          resetMemory();
          lastRead = lastWrite = null;
          if (demo) startNext();
          else begin(makeCycle(manual.address, manual.op, manual.data));
        },
        stepDt: 1 / 10,
      });
      const mapSel = ctx.select({
        label: 'Memory map',
        options: Object.keys(MK.presets).map((k) => [k, MK.presets[k].title]),
        value: mapId,
        onChange: (v) => {
          mapId = v;
          cfg = MK.preset(v);
          A = MK.analyse(cfg);
          resetMemory();
          seqIdx = 0;
          if (demo) startNext();
          else begin(makeCycle(manual.address, manual.op, manual.data));
          K.kick(loop);
          loop.redraw();
          emit();
        },
      });
      const fSel = ctx.select({
        label: 'Clock',
        options: FREQS.map((f) => [f, f + ' MHz (T = ' + 1000 / f + ' ns)']),
        value: fclk,
        onChange: (v) => {
          fclk = Number(v);
          if (cyc) begin(makeCycle(cyc.address, cyc.op, cyc.data == null ? 0 : cyc.data));
          K.kick(loop);
          loop.redraw();
          emit();
        },
      });
      const demoTg = ctx.toggle({
        label: 'Demo sequence',
        value: demo,
        onChange: (v) => {
          demo = v;
          if (demo && (!cyc || tc >= cyc.tStop)) startNext();
          K.kick(loop);
          emit();
        },
      });
      const gMan = ctx.group('Your cycle');
      const addrField = MK.field(ctx, {
        label: 'Address (hex)', value: MK.hex(manual.address, 4), maxlength: 7, width: 92, group: gMan,
        check: (s) => MK.parseAddr(s) != null,
        onCommit: (s) => (manual.address = MK.parseAddr(s)),
      });
      const opSeg = ctx.segmented({ label: 'Operation', options: [['read', 'Read'], ['write', 'Write']], value: manual.op, group: gMan, onChange: (v) => (manual.op = v) });
      const dataField = MK.field(ctx, {
        label: 'Data to write', value: MK.hex(manual.data, 2), maxlength: 10, width: 80, group: gMan,
        check: (s) => MK.parseByte(s).ok,
        onCommit: (s) => (manual.data = MK.parseByte(s).value),
      });
      ctx.button('Run cycle', () => runManual(), 'primary small', 'play', gMan);
      const roPhase = ctx.readout('State');
      const roWait = ctx.readout('Wait states');
      const roData = ctx.readout('Data bus');

      function runManual() {
        const a = MK.parseAddr(addrField.input.value);
        if (a != null) manual.address = a;
        const b = MK.parseByte(dataField.input.value);
        if (b.ok) manual.data = b.value;
        demo = false;
        demoTg.input.checked = false;
        begin(makeCycle(manual.address, manual.op, manual.data));
        if (EL.settings.get('motion') === 'reduced' && !loop.running) {
          tc = cyc.tEnd + 1;
          apply();
          loop.redraw();
        } else loop.play();
        emit();
      }

      /* ---------------------------------------------------------------- loop */
      function frame(dt) {
        if (!cyc) startNext();
        if (dt > 0 && cyc) {
          const rate = T() / 1.15; // one clock period ≈ 1.15 s at 1×
          if (tc < cyc.tStop) {
            tc += dt * rate;
            if (tc >= cyc.tEnd) apply();
          } else {
            hold += dt;
            if (hold > 1.3) {
              if (demo) startNext();
              else loop.pause();
            }
          }
        }
        draw();
        const ph = phase(tc);
        if (ph !== lastPh || (cyc && cyc.applied) !== lastApplied) {
          lastPh = ph;
          lastApplied = cyc && cyc.applied;
          emit();
        }
      }

      /* ---------------------------------------------------------------- drawing */

      function chipBoxes(W) {
        const x0 = 268, xE = W - 12, gap = 10;
        const w = (xE - x0 - gap * 3) / 4;
        return cfg.chips.map((ch, j) => ({ x: x0 + j * (w + gap), y: 178, w, h: 70, ch, j }));
      }

      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        hits = [];
        if (!cyc) return;
        drawBlocks(t, W);
        drawMap(t, W);
        drawTiming(t, W);
        // readouts + narration
        const ph = phase(tc);
        roPhase.set(ph === 'idle' ? 'starting' : ph === 'done' ? 'cycle done' : ph + (cyc.op === 'read' ? ' · read' : ' · write'));
        roWait.set(String(cyc.w));
        const dv = dataNow(tc);
        roData.set(dv === 'Z' ? 'floating (Z)' : dv === 'X' ? 'not valid yet' : MK.hex(dv, 2) + 'h');
        narrate(ph);
      }

      // value on the data bus at time t: number, 'Z' or 'X'
      function dataNow(t) {
        const cc = cyc;
        if (cc.op === 'write') return t >= T() + 5 && t < cc.tEnd + T_HOLD ? cc.data : 'Z';
        if (!cc.chip) return cc.clash && t >= cc.tS + T_LZ && t < cc.tEnd + T_HOLD ? 'X' : 'Z';
        if (t < cc.tS + T_LZ || t >= cc.tEnd + T_HOLD) return 'Z';
        if (t < cc.tDV) return 'X';
        return cc.data;
      }
      const addrValid = (t) => t >= T_ADDR && t < cyc.tEnd + 20;
      const csLow = (t) => cyc.chip && t >= cyc.tCS && t < cyc.tEnd + 20 + T_DEC;
      const rdLow = (t) => cyc.op === 'read' && t >= cyc.tS && t < cyc.tEnd;
      const wrLow = (t) => cyc.op === 'write' && t >= cyc.tS && t < cyc.tEnd;
      const readyLow = (t) => cyc.w > 0 && t >= T() + 30 && t < (2 + cyc.w) * T() + 30;

      function drawBlocks(t, W) {
        const yA = 46, yD = 86, yRD = 118, yWR = 136, yRY = 154;
        const cpu = { x: 12, y: 20, w: 132, h: 150 };
        const xE = W - 12;
        const boxes = chipBoxes(W);
        const dec = { x: 164, y: 178, w: 76, h: 70 };
        const act = t.digital;
        const ph = phase(tc);
        // buses
        const aOn = addrValid(tc);
        M.bus(g, [[cpu.x + cpu.w, yA], [xE, yA]], { color: aOn ? act : K.rgba(t.ink, 0.35), width: 4.5 });
        const dv = dataNow(tc);
        const dOn = typeof dv === 'number';
        M.bus(g, [[cpu.x + cpu.w, yD], [xE, yD]], { color: dOn ? t.analog : dv === 'X' ? t.warn : K.rgba(t.ink, 0.35), width: 4.5 });
        if (dv === 'Z') {
          g.save();
          g.strokeStyle = t.simBg;
          g.lineWidth = 2;
          g.setLineDash([5, 5]);
          g.beginPath();
          g.moveTo(cpu.x + cpu.w, yD);
          g.lineTo(xE, yD);
          g.stroke();
          g.restore();
        }
        const ctl = (y, low, name, col) => {
          D.wire(g, [[cpu.x + cpu.w, y], [xE, y]], { color: low ? col : K.rgba(t.ink, 0.45), width: low ? 2.6 : 1.5 });
          K.lbl(g, name, cpu.x + cpu.w + 6, y - 8, { size: 10.5, bold: true, mono: true, color: low ? col : t.muted, bg: t.simBg });
        };
        ctl(yRD, rdLow(tc), '~RD', t.bad);
        ctl(yWR, wrLow(tc), '~WR', t.bad);
        ctl(yRY, readyLow(tc), 'READY', t.warn);
        D.arrow(g, cpu.x + cpu.w + 60, yRY, cpu.x + cpu.w + 2, yRY, { color: readyLow(tc) ? t.warn : K.rgba(t.ink, 0.45), width: 1.5, head: 7 });
        D.label(g, 'A15–A0', cpu.x + cpu.w + 6, yA - 11, { size: 10.5, bold: true, mono: true, color: aOn ? act : t.muted, bg: t.simBg });
        D.label(g, 'D7–D0', cpu.x + cpu.w + 6, yD - 11, { size: 10.5, bold: true, mono: true, color: dOn ? t.analog : t.muted, bg: t.simBg });
        // value tags on the buses
        const xm = (boxes[1].x + boxes[2].x + boxes[2].w) / 2;
        // (an opaque pill, so that the bus line behind it does not run through the text; the text is in the theme’s ink color)
        const busTag = (text, y, color, size) => {
          g.save();
          g.font = '600 ' + size + 'px ' + t.mono;
          const w = g.measureText(text).width + 18;
          D.roundRect(g, xm - w / 2, y - size * 0.9, w, size * 1.8, size * 0.9);
          g.fillStyle = t.simBg;
          g.fill();
          g.fillStyle = K.rgba(color, t.dark ? 0.25 : 0.14);
          g.fill();
          g.strokeStyle = color;
          g.lineWidth = 1.5;
          g.stroke();
          g.restore();
          D.label(g, text, xm, y + 0.5, { align: 'center', size, bold: true, mono: true, color: t.ink });
        };
        // CPU
        K.panel(g, cpu.x, cpu.y, cpu.w, cpu.h, { r: 8, fill: K.rgba(t.panel, 0.95), stroke: t.ink, lw: 1.5 });
        D.label(g, 'CPU', cpu.x + 10, cpu.y + 16, { size: 13, bold: true, color: t.ink });
        D.label(g, ph === 'idle' || ph === 'done' ? '' : ph, cpu.x + cpu.w - 10, cpu.y + 16, { align: 'right', size: 12, bold: true, mono: true, color: ph === 'Tw' ? t.warn : act });
        const row = (y, k, v, col) => {
          D.label(g, k, cpu.x + 10, y, { size: 10.5, color: t.muted });
          D.label(g, v, cpu.x + cpu.w - 10, y, { align: 'right', size: 12, bold: true, mono: true, color: col || t.ink });
        };
        row(cpu.y + 42, 'operation', cyc.op === 'read' ? 'READ' : 'WRITE', cyc.op === 'read' ? act : t.analog);
        row(cpu.y + 62, 'address', MK.hex(cyc.address, 4) + 'h');
        if (cyc.op === 'read') row(cpu.y + 82, 'data in', cpuData == null ? '—' : MK.hex(cpuData, 2) + 'h', t.analog);
        else row(cpu.y + 82, 'data out', MK.hex(cyc.data, 2) + 'h', t.analog);
        row(cpu.y + 102, 'clock', fclk + ' MHz');
        row(cpu.y + 122, 'cycles done', String(cycles));
        // bus marching dots: address out in T1, data in/out while valid
        const phase8 = (loop.t * 60) % 26;
        if (tc >= T_ADDR && tc < T_ADDR + 0.5 * T()) K.march(g, [[cpu.x + cpu.w, yA], [xE, yA]], phase8, { color: act });
        const sel = boxes.find((b) => cyc.chip && b.ch.id === cyc.chip.id);
        if (dOn && sel) {
          const xs = sel.x + sel.w * 0.42;
          const pts = cyc.op === 'read' ? [[xs, yD], [cpu.x + cpu.w, yD]] : [[cpu.x + cpu.w, yD], [xs, yD]];
          if (cyc.op === 'read' ? tc < cyc.tEnd : tc < cyc.tEnd) K.march(g, pts, phase8, { color: t.analog });
        }
        // the value tags go on top of the marching dots
        if (aOn) busTag(MK.hex(cyc.address, 4) + 'h', yA, act, 11);
        if (dOn) busTag(MK.hex(dv, 2) + 'h', yD, t.analog, 11);
        else if (dv === 'X') busTag(cyc.clash ? 'clash!' : 'not valid yet', yD, t.warn, 10.5);
        // decoder
        const csOn = csLow(tc);
        K.panel(g, dec.x, dec.y, dec.w, dec.h, { r: 6, fill: K.rgba(t.panel, 0.95), stroke: csOn ? act : t.line, lw: csOn ? 2 : 1.2 });
        D.label(g, '3-to-8', dec.x + dec.w / 2, dec.y + 18, { align: 'center', size: 11, bold: true, color: t.ink });
        D.label(g, 'decoder', dec.x + dec.w / 2, dec.y + 32, { align: 'center', size: 11, bold: true, color: t.ink });
        const xin = dec.x + 24;
        M.bus(g, [[xin, yA], [xin, dec.y]], { color: aOn ? act : K.rgba(t.ink, 0.45), width: 2.5 });
        D.dot(g, xin, yA, 3.5, aOn ? act : t.ink);
        const hiTxt = cfg.k === 13 ? 'A15–A13' : 'A15–A' + cfg.k;
        D.label(g, hiTxt, xin + 6, dec.y - 9, { size: 10, bold: true, mono: true, color: aOn ? act : t.muted, bg: t.simBg });
        const yTxt = !cyc.en ? 'disabled' : csOn ? '~Y' + cyc.y + ' low' : tc >= T_ADDR && cyc.chip == null && cyc.en ? '~Y' + cyc.y + ' (free)' : '';
        if (yTxt) K.lbl(g, yTxt, dec.x + dec.w / 2, dec.y + 54, { align: 'center', size: 10.5, bold: true, mono: true, color: csOn ? act : t.muted });
        // chips
        boxes.forEach((b, j) => {
          const ch = b.ch;
          const info = A.chips[j];
          const col = MK.chipCol(t, ch);
          const isSel = sel === b;
          const on = isSel && csOn;
          // stubs to the buses
          const xa = b.x + b.w * 0.18, xd = b.x + b.w * 0.42, xr = b.x + b.w * 0.64, xw = b.x + b.w * 0.84;
          M.bus(g, [[xa, b.y], [xa, yA]], { color: on ? act : K.rgba(t.ink, 0.4), width: 2.5 });
          D.dot(g, xa, yA, 3.2, on ? act : t.ink);
          M.bus(g, [[xd, b.y], [xd, yD]], { color: on && dOn ? t.analog : K.rgba(t.ink, 0.4), width: 2.5 });
          D.dot(g, xd, yD, 3.2, on && dOn ? t.analog : t.ink);
          D.wire(g, [[xr, b.y], [xr, yRD]], { color: on && rdLow(tc) ? t.bad : K.rgba(t.ink, 0.4), width: 1.4 });
          D.dot(g, xr, yRD, 2.6, on && rdLow(tc) ? t.bad : t.ink);
          if (ch.kind !== 'ROM') {
            D.wire(g, [[xw, b.y], [xw, yWR]], { color: on && wrLow(tc) ? t.bad : K.rgba(t.ink, 0.4), width: 1.4 });
            D.dot(g, xw, yWR, 2.6, on && wrLow(tc) ? t.bad : t.ink);
          }
          // chip-select line from the decoder, routed underneath
          if (ch.out != null) {
            const yo = dec.y + 12 + j * 15;
            const yb = b.y + b.h + 6 + j * 4;
            const xo = dec.x + dec.w + 6 + j * 4;
            D.wire(g, [[dec.x + dec.w, yo], [xo, yo], [xo, yb], [b.x + 10, yb], [b.x + 10, b.y + b.h]], { color: on ? act : K.rgba(col, 0.7), width: on ? 2.6 : 1.4 });
          }
          K.panel(g, b.x, b.y, b.w, b.h, { r: 7, fill: on ? K.rgba(col, t.dark ? 0.26 : 0.15) : K.rgba(t.panel, 0.95), stroke: on ? col : t.line, lw: on ? 2.2 : 1.1 });
          D.label(g, ch.name, b.x + 8, b.y + 14, { size: 12, bold: true, color: col });
          if (b.w > 128) D.label(g, T_ACC[ch.kind] + ' ns', b.x + b.w - 8, b.y + 14, { align: 'right', size: 10, mono: true, color: t.muted });
          D.label(g, info.first ? MK.range(info.first[0], info.first[1]) : 'not mapped', b.x + 8, b.y + 30, { size: 10.5, mono: true, color: t.muted });
          if (ch.kind === 'IO') {
            for (let i = 0; i < 8; i++) {
              const bitv = (leds >> (7 - i)) & 1;
              const cx = b.x + 12 + i * Math.min(10, (b.w - 20) / 8);
              D.led(g, cx, b.y + 46, 3.6, !!bitv, t.bad);
              const sv = (switches >> (7 - i)) & 1;
              const sx = cx - 3.5, sy = b.y + 55;
              g.save();
              D.roundRect(g, sx, sy, 7, 10, 2);
              g.fillStyle = sv ? K.rgba(t.high, 0.5) : t.panel;
              g.fill();
              g.strokeStyle = sv ? t.high : t.muted;
              g.lineWidth = 1;
              g.stroke();
              g.restore();
              hits.push({ x: sx - 2, y: sy - 4, w: 11, h: 16, kind: 'sw', bit: 7 - i });
            }
            if (b.w > 128) {
              D.label(g, 'LEDs', b.x + b.w - 8, b.y + 46, { align: 'right', size: 9.5, color: t.muted });
              D.label(g, 'switches', b.x + b.w - 8, b.y + 60, { align: 'right', size: 9.5, color: t.muted });
            }
          } else {
            let txt = '', tc2 = t.muted;
            if (isSel && cyc.offset != null) {
              const v = cyc.op === 'read' ? readChip(ch, cyc.offset) : ch.kind === 'ROM' ? romByte(cyc.offset) : cyc.applied ? cyc.data : ram[ch.id][cyc.offset];
              txt = '[' + MK.hex(cyc.offset, 4) + '] = ' + MK.hex(v, 2);
              tc2 = col;
            } else txt = ch.kind === 'ROM' ? 'read-only' : 'read / write';
            D.label(g, txt, b.x + 8, b.y + 48, { size: 10.5, bold: isSel, mono: true, color: tc2 });
            if (isSel && cyc.op === 'write' && ch.kind === 'ROM') D.label(g, 'write ignored', b.x + 8, b.y + 62, { size: 10, bold: true, color: t.bad });
            else if (!(b.w > 128)) D.label(g, T_ACC[ch.kind] + ' ns', b.x + 8, b.y + 62, { size: 10, mono: true, color: t.muted });
          }
        });
        D.label(g, 'chip selects', dec.x, dec.y + dec.h + 14, { size: 9.5, color: t.muted });
      }

      function drawMap(t, W) {
        const mx0 = 12, mx1 = W - 12, bt = YMAP + 14, bh = 18;
        const X = (a) => mx0 + (a / 65536) * (mx1 - mx0);
        g.save();
        g.fillStyle = K.rgba(t.panel, 0.9);
        g.fillRect(mx0, bt, mx1 - mx0, bh);
        g.restore();
        let p = 0;
        while (p < 256) {
          const own = A.pages[p], pri = A.primary[p];
          let q = p + 1;
          while (q < 256 && A.pages[q] === own && A.primary[q] === pri) q++;
          if (own >= 0) {
            const col = MK.chipCol(t, cfg.chips[own]);
            const xa = X(p << 8), xb = X(q << 8);
            g.save();
            g.fillStyle = K.rgba(col, pri ? (t.dark ? 0.7 : 0.78) : t.dark ? 0.16 : 0.12);
            g.fillRect(xa, bt, xb - xa, bh);
            g.restore();
            if (!pri) M.hatch(g, xa, bt, xb - xa, bh, col, { step: 6, alpha: 0.7 });
          } else if (own === -2) M.hatch(g, X(p << 8), bt, X(q << 8) - X(p << 8), bh, t.bad, { step: 5 });
          p = q;
        }
        g.save();
        g.strokeStyle = t.line;
        g.strokeRect(mx0 + 0.5, bt + 0.5, mx1 - mx0 - 1, bh - 1);
        g.restore();
        A.chips.forEach((ch) => {
          if (!ch.first) return;
          const xa = X(ch.first[0]), xb = X(ch.first[1] + 1);
          g.save();
          g.font = '600 10px ' + t.font;
          const tw = g.measureText(ch.name).width;
          g.restore();
          if (xb - xa > tw + 6) D.label(g, ch.name, (xa + xb) / 2, bt + bh / 2 + 0.5, { align: 'center', size: 10, bold: true, color: t.simBg });
        });
        D.label(g, 'Memory map (click to pick an address for your cycle)', mx0, YMAP + 4, { size: 10.5, bold: true, color: t.muted });
        D.label(g, '0000', mx0, bt + bh + 9, { size: 9.5, mono: true, color: t.muted });
        D.label(g, 'FFFF', mx1, bt + bh + 9, { align: 'right', size: 9.5, mono: true, color: t.muted });
        for (let a = 0x4000; a < 0x10000; a += 0x4000) D.label(g, MK.hex(a, 4), X(a), bt + bh + 9, { align: 'center', size: 9.5, mono: true, color: t.muted });
        const xp = X(cyc.address + 0.5);
        g.save();
        g.fillStyle = t.ink;
        g.beginPath();
        g.moveTo(xp - 5, bt - 7);
        g.lineTo(xp + 5, bt - 7);
        g.lineTo(xp, bt);
        g.closePath();
        g.fill();
        g.strokeStyle = t.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(xp, bt);
        g.lineTo(xp, bt + bh);
        g.stroke();
        g.restore();
        hits.push({ x: mx0, y: bt - 8, w: mx1 - mx0, h: bh + 10, kind: 'map', X0: mx0, X1: mx1 });
      }

      function drawTiming(t, W) {
        const LW = 66;
        const x0 = 12 + LW, x1 = W - 16;
        const Tp = T();
        const tMin = -0.25 * Tp, tMax = cyc.tStop;
        const X = (tt) => x0 + ((tt - tMin) / (tMax - tMin)) * (x1 - x0);
        const y0 = YT + 22;
        const yEnd = y0 + ROWS.length * RH;
        const now = Math.min(tc, tMax);
        // T-state bands
        const nT = 3 + cyc.w;
        for (let n = 0; n < nT; n++) {
          const name = n === 0 ? 'T1' : n === 1 ? 'T2' : n < 2 + cyc.w ? 'Tw' : 'T3';
          g.save();
          g.fillStyle = name === 'Tw' ? K.rgba(t.warn, t.dark ? 0.12 : 0.08) : n % 2 ? K.rgba(t.ink, t.dark ? 0.05 : 0.03) : 'transparent';
          g.fillRect(X(n * Tp), y0 - 4, X((n + 1) * Tp) - X(n * Tp), yEnd - y0 + 4);
          g.restore();
          D.label(g, name, (X(n * Tp) + X((n + 1) * Tp)) / 2, YT + 9, { align: 'center', size: 11.5, bold: true, mono: true, color: name === 'Tw' ? t.warn : t.ink });
        }
        D.label(g, 'Timing', 12, YT + 9, { size: 11.5, bold: true, color: t.muted });
        // the rows: faint in full, then bright up to "now"
        const drawRows = (alpha) => {
          ROWS.forEach((name, i) => {
            const top = y0 + i * RH + 6, bot = y0 + (i + 1) * RH - 6;
            const ink = K.rgba(t.ink, alpha);
            if (name === 'CLK') {
              const ch = [];
              for (let k = -1; k * Tp / 2 <= tMax + Tp; k++) ch.push([(k * Tp) / 2, k % 2 === 0 ? 1 : 0]);
              M.logicRow(g, X, tMin, tMax, ch, top, bot, K.rgba(t.accent, alpha), { lw: 1.6 });
            } else if (name === 'A15–A0') {
              M.busSeg(g, X(tMin) - 4, X(T_ADDR), top, bot, '', ink, { open: false, hatch: K.rgba(t.muted, alpha) });
              M.busSeg(g, X(T_ADDR), X(cyc.tEnd + 20), top, bot, MK.hex(cyc.address, 4), K.rgba(t.digital, alpha), { size: 10.5 });
              M.busSeg(g, X(cyc.tEnd + 20), X(tMax) + 4, top, bot, '', ink, { open: true, hatch: K.rgba(t.muted, alpha) });
            } else if (name === '~CS') {
              const ch = cyc.chip ? [[tMin, 1], [cyc.tCS, 0], [cyc.tEnd + 20 + T_DEC, 1]] : [[tMin, 1]];
              M.logicRow(g, X, tMin, tMax, ch, top, bot, K.rgba(t.ink, alpha));
            } else if (name === '~RD') {
              M.logicRow(g, X, tMin, tMax, cyc.op === 'read' ? [[tMin, 1], [cyc.tS, 0], [cyc.tEnd, 1]] : [[tMin, 1]], top, bot, K.rgba(t.ink, alpha));
            } else if (name === '~WR') {
              M.logicRow(g, X, tMin, tMax, cyc.op === 'write' ? [[tMin, 1], [cyc.tS, 0], [cyc.tEnd, 1]] : [[tMin, 1]], top, bot, K.rgba(t.ink, alpha));
            } else if (name === 'READY') {
              M.logicRow(g, X, tMin, tMax, cyc.w > 0 ? [[tMin, 1], [Tp + 30, 0], [(2 + cyc.w) * Tp + 30, 1]] : [[tMin, 1]], top, bot, K.rgba(t.warn, alpha));
            } else if (name === 'D7–D0') {
              const col = K.rgba(t.analog, alpha);
              if (cyc.op === 'write') {
                M.zLine(g, X(tMin), X(Tp + 5), top, bot, ink);
                M.busSeg(g, X(Tp + 5), X(cyc.tEnd + T_HOLD), top, bot, MK.hex(cyc.data, 2), col, { size: 10.5 });
                M.zLine(g, X(cyc.tEnd + T_HOLD), X(tMax), top, bot, ink);
              } else if (!cyc.chip && !cyc.clash) {
                M.zLine(g, X(tMin), X(tMax), top, bot, ink);
              } else {
                const tv = cyc.clash ? cyc.tEnd : cyc.tDV;
                M.zLine(g, X(tMin), X(cyc.tS + T_LZ), top, bot, ink);
                M.busSeg(g, X(cyc.tS + T_LZ), X(tv), top, bot, '', K.rgba(t.warn, alpha), { open: true, hatch: K.rgba(t.warn, alpha) });
                if (!cyc.clash) M.busSeg(g, X(tv), X(cyc.tEnd + T_HOLD), top, bot, MK.hex(cyc.data, 2), col, { size: 10.5 });
                M.zLine(g, X(cyc.tEnd + T_HOLD), X(tMax), top, bot, ink);
              }
            }
          });
        };
        drawRows(0.22);
        g.save();
        g.beginPath();
        g.rect(0, y0 - 6, X(now), yEnd - y0 + 12);
        g.clip();
        drawRows(1);
        g.restore();
        ROWS.forEach((name, i) => K.lbl(g, name, 12, y0 + i * RH + RH / 2, { size: 11, bold: true, mono: true, color: name === 'D7–D0' ? t.analog : name === 'READY' ? t.warn : t.ink }));
        // the access-time bracket and the latch moment
        const R = EL.regKit;
        if (cyc.chip && cyc.op === 'read' && now >= cyc.tDV) R.bracket(g, X(cyc.tCS), X(cyc.tDV), yEnd + 12, 't_acc = ' + cyc.tacc + ' ns', { color: t.analog, size: 10.5 });
        if (now >= cyc.tEnd) {
          g.save();
          g.strokeStyle = t.good;
          g.lineWidth = 1.6;
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(X(cyc.tEnd), y0 - 2);
          g.lineTo(X(cyc.tEnd), yEnd);
          g.stroke();
          g.restore();
          const lab = cyc.op === 'read' ? 'CPU latches data' : cyc.chip && cyc.chip.kind !== 'ROM' ? 'chip stores data' : 'nothing stores it';
          D.label(g, lab, X(cyc.tEnd) + 4, yEnd + 30, { size: 10.5, bold: true, color: t.good });
        }
        // time cursor
        if (tc >= tMin && tc <= tMax) {
          g.save();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(X(now), y0 - 6);
          g.lineTo(X(now), yEnd + 2);
          g.stroke();
          g.restore();
        }
        D.label(g, 't = ' + Math.max(0, Math.round(now)) + ' ns', x1, YT + 9, { align: 'right', size: 10.5, mono: true, color: t.muted });
      }

      function narrate(ph) {
        const cc = cyc;
        const a = MK.hex(cc.address, 4) + 'h';
        const who = cc.chip ? '**' + cc.chip.name + '**' : 'no chip';
        let s = '';
        if (ph === 'idle' || (ph === 'T1' && tc < T_ADDR)) s = 'A new bus cycle starts with **T1**: the CPU is about to put **' + a + '** on the address bus.';
        else if (tc < cc.tCS && ph === 'T1') s = '**T1**: address **' + a + '** is on the bus. The decoder looks only at the top lines while every chip gets the low lines.';
        else if (ph === 'T1') s = cc.chip ? 'The decoder pulls $\\overline{Y' + cc.y + '}$ low: ' + who + ' is selected and starts looking up offset ' + MK.hex(cc.offset, 4) + 'h. Every other chip ignores the bus.' : cc.clash ? 'Two chips are selected at once — they will fight on the data bus.' : !cc.en ? 'The decoder is not enabled for this address: no chip select goes low.' : 'The decoder output for this block is not wired to anything: no chip is selected.';
        else if (ph === 'T2' || ph === 'Tw') {
          if (cc.op === 'read') s = '**' + ph + '**: $\\overline{RD}$ is low — “put your data on the bus”. ' + (cc.chip ? who + ' needs ' + cc.tacc + ' ns from its select.' : 'Nobody answers.');
          else s = '**' + ph + '**: the CPU drives **' + MK.hex(cc.data, 2) + 'h** onto the data bus and pulls $\\overline{WR}$ low.';
          if (cc.w > 0) s += ' The chip is too slow for ' + fclk + ' MHz, so READY is held low and the CPU adds **' + cc.w + ' wait state' + (cc.w > 1 ? 's' : '') + '** (Tw).';
        } else if (ph === 'T3') s = '**T3**: ' + (cc.op === 'read' ? (cc.chip ? 'the data is valid; ' : '') + 'the CPU takes the data bus at the end of this state.' : 'the strobe rises at the end of T3 — that edge is when the chip stores the data.');
        else if (ph === 'done') {
          if (cc.op === 'read') s = cc.chip ? 'Done: the CPU latched **' + MK.hex(cc.data, 2) + 'h** from ' + who + ' (' + (3 + cc.w) + ' clock periods = ' + (3 + cc.w) * T() + ' ns).' : cc.clash ? 'Done: the CPU read garbage — two chips drove the bus at once.' : 'Done: nobody drove the data bus. This system has pull-up resistors on the data lines, so the CPU read **FFh** — a floating bus is never a reliable value.';
          else s = cc.chip ? (cc.chip.kind === 'ROM' ? 'Done: the ROM was selected but cannot be written — the byte is lost.' : cc.chip.kind === 'IO' && cc.offset !== 0 ? 'Done: this I/O address is read-only; the byte went nowhere.' : 'Done: ' + who + ' stored **' + MK.hex(cc.data, 2) + 'h** on the rising edge of $\\overline{WR}$.' + (cc.chip.kind === 'IO' ? ' The LEDs show it.' : '')) : 'Done: no chip was selected, so the byte went nowhere.';
        }
        say(s);
      }

      /* ---------------------------------------------------------------- input */
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const r = MK.hit(hits, p);
        if (!r) return;
        if (r.kind === 'sw') {
          switches ^= 1 << r.bit;
          loop.redraw();
          emit();
        } else if (r.kind === 'map') {
          const f = Math.max(0, Math.min(0.99999, (p.x - r.X0) / (r.X1 - r.X0)));
          manual.address = Math.floor(f * 65536) & 0xfff0;
          addrField.set(MK.hex(manual.address, 4));
          loop.redraw();
        }
      });
      MK.hover(c, () => hits);

      /* ---------------------------------------------------------------- state */
      function state() {
        const cc = cyc;
        const dv = cc ? dataNow(tc) : 'Z';
        return {
          map: mapId, fclk, period: T(), demo,
          address: cc ? MK.hex(cc.address, 4) : null, op: cc ? cc.op : null,
          chip: cc && cc.chip ? cc.chip.name : cc && cc.clash ? 'clash' : null,
          output: cc && cc.en ? cc.y : null,
          waits: cc ? cc.w : 0, tacc: cc ? cc.tacc : 0, cycleNs: cc ? (3 + cc.w) * T() : 0,
          phase: phase(tc), done: !!(cc && cc.applied), busy: !!(cc && !cc.applied),
          data: cc && cc.data != null ? MK.hex(cc.data, 2) : null, bus: typeof dv === 'number' ? MK.hex(dv, 2) : dv,
          cpuData: cpuData == null ? null : MK.hex(cpuData, 2),
          lastRead: lastRead ? { address: MK.hex(lastRead.address, 4), data: MK.hex(lastRead.data, 2), chip: lastRead.chip } : null,
          lastWrite: lastWrite ? { address: MK.hex(lastWrite.address, 4), data: MK.hex(lastWrite.data, 2), chip: lastWrite.chip, stored: lastWrite.stored } : null,
          leds: MK.hex(leds, 2), switches: MK.hex(switches, 2), cycles,
        };
      }
      const emit = () => ctx.emit(state());

      // a meaningful first frame: the first demo cycle with its data on the bus
      startNext();
      tc = cyc.tDV != null ? Math.min(cyc.tEnd - 5, cyc.tDV + 20) : T() * 2;
      emit();

      return {
        state,
        set(p) {
          if (!p) return;
          if (p.map && MK.presets[p.map] && p.map !== mapId) {
            mapSel.input.value = p.map;
            mapId = p.map;
            cfg = MK.preset(p.map);
            A = MK.analyse(cfg);
            resetMemory();
            seqIdx = 0;
          }
          if (p.fclk != null && FREQS.includes(Number(p.fclk))) {
            fclk = Number(p.fclk);
            fSel.input.value = String(fclk);
          }
          if (p.switches != null) switches = Number(p.switches) & 0xff;
          if (p.address != null) {
            const a = typeof p.address === 'number' ? p.address : MK.parseAddr(p.address);
            if (a != null) {
              manual.address = a;
              addrField.set(MK.hex(a, 4));
            }
          }
          if (p.op === 'read' || p.op === 'write') {
            manual.op = p.op;
            opSeg.set(p.op);
          }
          if (p.data != null) {
            const b = typeof p.data === 'number' ? { ok: true, value: p.data & 0xff } : MK.parseByte(p.data);
            if (b.ok) {
              manual.data = b.value;
              dataField.set(MK.hex(b.value, 2));
            }
          }
          if (p.demo != null) {
            demo = !!p.demo;
            demoTg.input.checked = demo;
            if (demo) {
              startNext();
              K.kick(loop);
            }
          }
          if (p.run) {
            demo = false;
            demoTg.input.checked = false;
            begin(makeCycle(manual.address, manual.op, manual.data));
            if (p.instant) {
              tc = cyc.tEnd + 1;
              apply();
              loop.pause();
            } else loop.play();
          } else if (p.fclk != null && cyc) {
            begin(makeCycle(cyc.address, cyc.op, cyc.data == null ? 0 : cyc.data));
          }
          loop.redraw();
          emit();
        },
        destroy() {},
      };
    },
  });
})();
