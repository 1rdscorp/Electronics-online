/* Sim: interrupt-sequence (animation, lab bench) — a keyboard interrupts a running program.
 * A small processor runs a loop that adds up an array. When the keyboard raises IRQ (by itself every
 * so often, or when you press the key), the CPU finishes the instruction it is executing, acknowledges
 * the request, pushes the return address and the flags on the stack, clears the interrupt-enable flag,
 * fetches the vector and runs the interrupt service routine, which saves R1, reads the key (this clears
 * IRQ), stores it, restores R1 and returns with RETI. A logic-analyser view shows CLK, IRQ, I and INTA.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.archKit;
  const K = EL.blocksKit;

  const MAIN = [
    { a: 0x0100, label: 'loop', op: 'LOAD', txt: 'LOAD R1, [R4]', n: 4, note: 'next array element' },
    { a: 0x0101, op: 'ADD', txt: 'ADD  R2, R2, R1', n: 3, note: 'add it to the sum' },
    { a: 0x0102, op: 'ADD', txt: 'ADD  R4, R4, #1', n: 3, note: 'point to the next one' },
    { a: 0x0103, op: 'SUB', txt: 'SUB  R3, R3, #1', n: 3, note: 'count down (sets Z)' },
    { a: 0x0104, op: 'BNE', txt: 'BNE  loop', n: 3, note: 'again if Z = 0' },
  ];
  const ISR = [
    { a: 0x0200, label: 'isr', op: 'PUSH', txt: 'PUSH R1', n: 4, note: 'save the register it uses' },
    { a: 0x0201, op: 'LOAD', txt: 'LOAD R1, [0xFF00]', n: 4, note: 'read the key: clears IRQ' },
    { a: 0x0202, op: 'STORE', txt: 'STORE R1, [R5]', n: 4, note: 'put it in the buffer' },
    { a: 0x0203, op: 'ADD', txt: 'ADD  R5, R5, #1', n: 3, note: 'next buffer slot (flags change!)' },
    { a: 0x0204, op: 'POP', txt: 'POP  R1', n: 4, note: 'restore R1' },
    { a: 0x0205, op: 'RETI', txt: 'RETI', n: 5, note: 'restore flags and PC' },
  ];
  const ENTRY = [
    ['acknowledge', 'INTA: the keyboard puts its vector number (1) on the data bus'],
    ['push PC', 'SP ← SP − 1, M[SP] ← PC (the return address)'],
    ['push flags', 'SP ← SP − 1, M[SP] ← FLAGS, then I ← 0'],
    ['read vector', 'read entry 1 of the vector table at 0x0001'],
    ['jump', 'PC ← M[0x0001] = 0x0200'],
  ];
  const BYADDR = {};
  MAIN.concat(ISR).forEach((x) => (BYADDR[x.a] = x));
  const DATA = [7, 3, 9, 4, 6, 2, 8, 5];
  const STACK_TOP = 0x1000; // SP starts here: the stack grows down, SP points at the last word pushed
  const AUTO_FIRST = 7, AUTO_EVERY = 70;
  const KEYS = 'HELLO WORLD ';

  EL.sim('interrupt-sequence', {
    title: 'An interrupt, cycle by cycle: finish, save, vector, service, return',
    kind: 'animation',
    category: 'digital',
    subcategory: 'computer',
    description: 'A processor adds up an array while a keyboard raises an interrupt request. Watch it finish the current instruction, push the return address and the flags on the stack, fetch the vector, run the service routine and return — with the stack, the registers and a logic-analyser trace of IRQ, I and INTA.',
    howto:
      '* The **main program** (left, top) adds up an array in a loop. The **interrupt service routine** (ISR) at 0x0200 reads a key from the keyboard’s data register at 0xFF00 and stores it in a buffer.\n' +
      '* **Press a key** raises the keyboard’s interrupt request **IRQ** at any moment you like (with *automatic key presses* on, the keyboard does it by itself every 70 cycles). IRQ stays high until the ISR reads the data register.\n' +
      '* The CPU looks at IRQ only **at the end of each instruction**. If IRQ is high, the keyboard’s mask bit allows it and the **I flag** is 1, the hardware **interrupt entry** takes 5 cycles: acknowledge (INTA), push PC, push the flags and clear I, read the vector, jump.\n' +
      '* **RETI** pops the flags (I is 1 again) and the return address. The **latency** readout counts the cycles from the cycle in which IRQ rose to the first cycle of the ISR.\n' +
      '* **Keyboard interrupt enabled** is the keyboard’s bit in the interrupt **mask** register: with it off, a request waits (pending) until you enable it again.\n' +
      '* Each instruction takes 3–5 clock cycles here (2 to fetch, the rest to execute); the trace at the bottom scrolls with time.',
    defaults: { auto: true },
    create(root, params, ctx) {
      let auto = params.auto !== false;
      let masked = false;
      let S; // machine state
      let tt = 0; // time in cycles
      const say = K.narrator(ctx);

      function reset() {
        S = {
          cycle: 0, // cycles completed
          mode: 'main', // main | entry | isr
          cur: MAIN[0], // instruction being executed
          k: 0, // cycles of it done
          pc: 0x0100,
          sp: STACK_TOP,
          R: [0, 0, 0, 50, 0x0300, 0x0380],
          flags: { I: 1, Z: 0, N: 0, C: 0 },
          mem: {}, // stack words
          memWhat: {},
          irq: false, irqCycle: null, irqTime: null, pendingSince: null,
          lastLatency: null, latencies: [], served: 0, keys: '', keyIx: 0,
          trace: [], // per cycle {c, irq, I, inta, kind, label, first}
          interruptedAt: null, returnAddr: null, savedFlags: null,
          entryStep: -1, inta: false, buffer: [],
          lastEvent: 'start', retiDone: 0, nextAuto: AUTO_FIRST, isrStart: null,
          dataIx: 0,
        };
        tt = 0;
      }
      reset();

      const flagsWord = (f) => (f.I << 3) | (f.Z << 2) | (f.N << 1) | f.C;
      const flagsText = (w) => 'I=' + ((w >> 3) & 1) + ' Z=' + ((w >> 2) & 1) + ' N=' + ((w >> 1) & 1) + ' C=' + (w & 1);
      const setZN = (v) => {
        S.flags.Z = v === 0 ? 1 : 0;
        S.flags.N = v < 0 || v > 0x7fff ? 1 : 0;
      };
      function push(v, what) {
        S.sp -= 1;
        S.mem[S.sp] = v;
        S.memWhat[S.sp] = what;
      }
      function pop() {
        const v = S.mem[S.sp];
        delete S.memWhat[S.sp];
        S.sp += 1;
        return v;
      }
      function raiseIRQ(c) {
        if (S.irq) return;
        S.irq = true;
        S.acked = false;
        S.irqCycle = c; // the cycle in which IRQ went high (1-based)
        S.irqTime = tt;
        S.lastEvent = 'irq';
      }
      /** Apply the effect of an instruction when its last cycle ends. */
      function complete(ins) {
        const R = S.R;
        switch (ins.a) {
          case 0x0100: R[1] = DATA[S.dataIx++ % DATA.length]; break;
          case 0x0101: R[2] = R[2] + R[1]; setZN(R[2]); S.flags.C = 0; break;
          case 0x0102: R[4] = R[4] + 1; setZN(R[4]); break;
          case 0x0103: R[3] = R[3] - 1; if (R[3] <= 0) R[3] = 50; setZN(R[3] === 50 ? 0 : R[3]); break;
          case 0x0104: break; // PC chosen below
          case 0x0200: push(R[1], 'saved R1'); break;
          case 0x0201: R[1] = KEYS.charCodeAt(S.keyIx % KEYS.length); S.keys += KEYS[S.keyIx % KEYS.length]; S.keyIx++; S.irq = false; S.acked = false; S.lastEvent = 'irqCleared'; break;
          case 0x0202: S.buffer.push(R[1]); break;
          case 0x0203: R[5] = R[5] + 1; setZN(R[5]); break;
          case 0x0204: R[1] = pop(); break;
          case 0x0205: {
            const f = pop();
            S.flags = { I: (f >> 3) & 1, Z: (f >> 2) & 1, N: (f >> 1) & 1, C: f & 1 };
            S.pc = pop();
            S.mode = 'main';
            S.retiDone++;
            S.lastEvent = 'reti';
            break;
          }
        }
        if (ins.a === 0x0104) S.pc = S.flags.Z ? 0x0105 : 0x0100;
        if (S.pc === 0x0105) S.pc = 0x0100; // the loop never ends in this demo
      }
      function startNext() {
        const ins = BYADDR[S.pc];
        S.cur = ins;
        S.k = 0;
        S.mode = S.pc >= 0x0200 ? 'isr' : 'main';
      }
      /** Run one clock cycle. */
      function cycle() {
        const c = S.cycle + 1; // the cycle that runs now
        const startI = S.flags.I;
        if (auto && c >= S.nextAuto && !S.irq && S.mode === 'main') {
          raiseIRQ(c);
          S.irqTime = c - 0.5; // the keyboard raises IRQ in the middle of this cycle
          S.nextAuto = c + AUTO_EVERY;
        }
        const startIrq = S.irq;
        const rise = S.irq && S.irqCycle === c ? S.irqTime : null;
        S.inta = false;
        let kind, label, first = false;
        if (S.mode === 'entry') {
          S.entryStep++;
          const st = S.entryStep;
          kind = 'entry';
          label = ENTRY[st][0];
          first = st === 0;
          if (st === 0) {
            S.inta = true;
            S.acked = true;
          }
          if (st === 1) {
            push(S.pc, 'return address');
            S.returnAddr = S.pc;
          }
          if (st === 2) {
            S.savedFlags = flagsWord(S.flags);
            push(S.savedFlags, 'saved flags');
            S.flags.I = 0;
          }
          if (st === 4) {
            S.pc = 0x0200;
            S.mode = 'isr';
            S.entryStep = -1;
            startNext();
            S.isrStart = c + 1;
            S.lastLatency = c + 1 - S.irqCycle;
            S.latencies.push(S.lastLatency);
            S.served++;
            S.lastEvent = 'isr';
          }
        } else {
          const ins = S.cur;
          S.k++;
          kind = S.mode;
          label = ins.op;
          first = S.k === 1;
          if (S.k === 2) S.pc = ins.a + 1; // the fetch is done: PC points at the next instruction
          if (S.k >= ins.n) {
            complete(ins);
            // the interrupt check at the end of every instruction
            const want = S.irq && !masked && S.flags.I === 1;
            if (S.irq && !want && S.pendingSince == null) S.pendingSince = c;
            if (want) {
              S.mode = 'entry';
              S.entryStep = -1;
              S.interruptedAt = ins.a;
              S.pendingSince = null;
              S.lastEvent = 'entry';
            } else startNext();
          }
        }
        S.trace.push({ c, irq: startIrq ? 1 : 0, rise, I: startI, inta: S.inta ? 1 : 0, kind, label, first });
        if (S.trace.length > 400) S.trace.shift();
        S.cycle = c;
      }

      /* ------------------------------------------------------------ layout */
      const wideFor = (W) => W >= 760;
      const heightFor = (W) => (wideFor(W) ? 500 : 866);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        const wide = wideFor(W);
        if (wide) {
          const colW = W * 0.37;
          drawListing({ x: 10, y: 8, w: colW - 14, h: 322 }, true);
          drawCPU({ x: colW + 4, y: 8, w: W * 0.33 - 8, h: 322 }, true);
          drawStack({ x: colW + W * 0.33 + 2, y: 8, w: W - colW - W * 0.33 - 12, h: 322 }, true);
          drawTrace({ x: 10, y: 338, w: W - 20, h: H - 346 }, true);
        } else {
          drawListing({ x: 6, y: 6, w: W - 12, h: 300 }, false);
          drawCPU({ x: 6, y: 312, w: W - 12, h: 214 }, false);
          drawStack({ x: 6, y: 532, w: W - 12, h: 146 }, false);
          drawTrace({ x: 6, y: 684, w: W - 12, h: H - 690 }, false);
        }
        void T;
      }

      function panel(r, title) {
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8 });
        A.text(g, title, r.x + 10, r.y + 14, { size: 11.5, bold: true, color: ctx.theme().muted });
      }

      function drawListing(r, wide) {
        const T = ctx.theme();
        panel(r, 'Memory: program, ISR and vector table');
        const lh = wide ? 19 : 17.5;
        const fs = wide ? 11.5 : 10.5;
        let y = r.y + 34;
        const curA = S.mode === 'entry' ? null : S.cur.a;
        const rowsOf = (list, head) => {
          A.text(g, head, r.x + 10, y, { size: 10, bold: true, color: T.muted });
          y += lh * 0.85;
          list.forEach((ins) => {
            const on = ins.a === curA;
            if (on) {
              g.save();
              g.fillStyle = A.rgba(S.mode === 'isr' ? T.field : T.digital, T.dark ? 0.28 : 0.14);
              EL.draw.roundRect(g, r.x + 4, y - lh / 2, r.w - 8, lh, 4);
              g.fill();
              g.restore();
              A.text(g, '▶', r.x + 8, y, { size: 10, color: S.mode === 'isr' ? T.field : T.digital });
            }
            A.text(g, A.hex(ins.a, 4), r.x + 22, y, { size: fs, mono: true, color: T.muted });
            const lab = ins.label ? ins.label + ':' : '';
            const xl = r.x + 22 + (wide ? 44 : 40);
            if (lab) A.text(g, lab, xl, y, { size: fs, mono: true, color: T.accent });
            const xi = xl + (wide ? 40 : 34);
            A.fitText(g, ins.txt, xi, y, r.w - (xi - r.x) - 6 - (wide ? 0 : 0), { size: fs, mono: true, bold: on });
            if (wide && r.w > 360) A.fitText(g, '; ' + ins.note, r.x + r.w - 8, y, r.w - (xi - r.x) - 150, { size: 9.5, color: T.muted, align: 'right' });
            y += lh;
          });
        };
        rowsOf(MAIN, 'main program');
        y += 2;
        rowsOf(ISR, 'interrupt service routine (keyboard)');
        y += 2;
        A.text(g, 'vector table', r.x + 10, y, { size: 10, bold: true, color: T.muted });
        y += lh * 0.85;
        const vOn = S.mode === 'entry' && S.entryStep >= 3;
        A.text(g, '0001', r.x + 22, y, { size: fs, mono: true, color: T.muted });
        A.text(g, '0200', r.x + 22 + (wide ? 44 : 40) + (wide ? 40 : 34), y, { size: fs, mono: true, bold: vOn, color: vOn ? T.warn : T.ink });
        A.text(g, wide ? '; vector 1: keyboard → ISR' : '; vector 1', r.x + r.w - 8, y, { size: 9.5, color: T.muted, align: 'right' });
      }

      function drawCPU(r, wide) {
        const T = ctx.theme();
        panel(r, 'CPU and keyboard');
        const fs = wide ? 12 : 11;
        let y = r.y + 36;
        const colX = r.x + 12;
        const reg = (name, val, x, yy, hl) => {
          A.text(g, name, x, yy, { size: fs, bold: true, color: T.muted });
          A.text(g, val, x + (wide ? 50 : 40), yy, { size: fs, mono: true, bold: true, color: hl ? T.warn : T.ink });
        };
        reg('PC', A.hex(S.pc, 4), colX, y, S.mode === 'entry' && S.entryStep === 4);
        reg('SP', A.hex(S.sp, 4), colX + (wide ? 118 : r.w / 2), y, S.mode === 'entry' && (S.entryStep === 1 || S.entryStep === 2));
        y += wide ? 22 : 20;
        // flags as boxes
        A.text(g, 'FLAGS', colX, y, { size: fs, bold: true, color: T.muted });
        ['I', 'Z', 'N', 'C'].forEach((f, i) => {
          const x = colX + (wide ? 50 : 46) + i * 30;
          const v = S.flags[f];
          A.box(g, x, y - 9, 26, 18, f === 'I' ? (v ? T.good : T.bad) : T.muted, { r: 3, lw: 1, alpha: f === 'I' ? 0.16 : 0.06 });
          A.text(g, f + '=' + v, x + 13, y, { size: 10, mono: true, bold: f === 'I', align: 'center', color: f === 'I' ? (v ? T.good : T.bad) : T.ink });
        });
        y += wide ? 24 : 22;
        for (let i = 1; i <= 5; i++) {
          const x = colX + ((i - 1) % 3) * (wide ? 82 : (r.w - 24) / 3);
          const yy = y + Math.floor((i - 1) / 3) * (wide ? 20 : 18);
          A.text(g, 'R' + i, x, yy, { size: fs - 1, bold: true, color: T.muted });
          A.text(g, A.hex(S.R[i], 4), x + 22, yy, { size: fs - 1, mono: true });
        }
        y += wide ? 50 : 42;
        // what the CPU is doing now
        let act;
        if (S.mode === 'entry') {
          const st = Math.max(0, S.entryStep);
          act = 'interrupt entry ' + (st + 1) + '/5: ' + ENTRY[st][0];
        } else {
          const ph = S.k <= 1 ? 'fetch' : 'execute';
          act = (S.mode === 'isr' ? 'ISR: ' : '') + S.cur.op + ' (' + ph + ', cycle ' + Math.max(1, S.k) + ' of ' + S.cur.n + ')';
        }
        A.fitText(g, act, colX, y, r.w - 24, { size: fs - 0.5, bold: true, color: S.mode === 'entry' ? T.warn : S.mode === 'isr' ? T.field : T.digital });
        y += wide ? 26 : 22;
        // keyboard
        const kx = colX, ky = y, kw = r.w - 24, kh = wide ? 70 : 66;
        A.box(g, kx, ky, kw, kh, T.muted, { r: 6, lw: 1, alpha: 0.05 });
        A.text(g, 'Keyboard interface', kx + 8, ky + 12, { size: 10.5, bold: true });
        EL.draw.led(g, kx + kw - 16, ky + 13, 6, S.irq, T.bad);
        A.text(g, 'IRQ', kx + kw - 28, ky + 13, { size: 10, bold: true, color: S.irq ? T.bad : T.muted, align: 'right' });
        const nextKey = KEYS[S.keyIx % KEYS.length];
        A.text(g, 'data 0xFF00: ' + (S.irq ? A.hex(KEYS.charCodeAt(S.keyIx % KEYS.length), 2) + ' (‘' + (nextKey === ' ' ? '␣' : nextKey) + '’)' : '—'), kx + 8, ky + 31, { size: 10, mono: true });
        A.text(g, 'mask bit: ' + (masked ? 'off (masked)' : 'on'), kx + 8, ky + 49, { size: 10, color: masked ? T.bad : T.muted });
        A.fitText(g, 'buffer: ' + (S.keys ? '“' + S.keys.slice(-14) + '”' : '(empty)'), kx + kw - 8, ky + 49, kw * 0.55, { size: 10, mono: true, align: 'right', color: T.muted });
      }

      function drawStack(r, wide) {
        const T = ctx.theme();
        panel(r, 'Stack');
        const n = 4;
        const rh = wide ? 34 : 24;
        const x0 = r.x + (wide ? 50 : 74);
        const w = r.w - (wide ? 62 : 172);
        let y = r.y + (wide ? 44 : 32);
        for (let i = 1; i <= n; i++) {
          const a = STACK_TOP - i;
          const used = S.memWhat[a] != null;
          const isTop = a === S.sp;
          A.text(g, A.hex(a, 4), x0 - 6, y + rh / 2, { size: 10.5, mono: true, color: T.muted, align: 'right' });
          A.box(g, x0, y, w, rh - 4, used ? T.accent : T.line, { r: 4, lw: isTop ? 2 : 1, alpha: used ? 0.12 : 0.02 });
          if (used) {
            const v = S.mem[a];
            const what = S.memWhat[a];
            const val = what === 'saved flags' ? flagsText(v) : A.hex(v, 4);
            A.text(g, val, x0 + 8, y + (rh - 4) / 2 + (wide ? -6 : 0), { size: 11, mono: true, bold: true });
            if (wide) A.text(g, what, x0 + 8, y + (rh - 4) / 2 + 8, { size: 9.5, color: T.muted });
            else A.fitText(g, what, x0 + w + 6, y + (rh - 4) / 2, r.x + r.w - (x0 + w + 6) - 4, { size: 9.5, color: T.muted });
          }
          y += rh;
        }
        // SP arrow
        const spIdx = STACK_TOP - S.sp; // 0 = empty
        const ya = spIdx === 0 ? r.y + (wide ? 44 - 10 : 32 - 3) : r.y + (wide ? 44 : 32) + (spIdx - 1) * rh + (rh - 4) / 2;
        if (wide) {
          EL.draw.arrow(g, r.x + 8, ya, x0 - 40, ya, { color: T.warn, width: 2, head: 7 });
          A.text(g, 'SP', r.x + 8, ya - 9, { size: 10, bold: true, color: T.warn });
        } else {
          // narrow: label first, then a short arrow, both left of the address column
          A.text(g, 'SP', r.x + 8, ya, { size: 10, bold: true, color: T.warn });
          EL.draw.arrow(g, r.x + 24, ya, x0 - 36, ya, { color: T.warn, width: 2, head: 7 });
        }
        A.text(g, wide ? 'grows down ↓' : '↓', r.x + r.w - 10, r.y + 14, { size: 10, color: T.muted, align: 'right' });
        if (wide) {
          const ly = r.y + r.h - 46;
          A.text(g, 'latency of the last interrupt', r.x + 12, ly, { size: 10, color: T.muted });
          A.text(g, S.lastLatency != null ? S.lastLatency + ' cycles' : '—', r.x + 12, ly + 18, { size: 13, bold: true, mono: true, color: T.accent });
        }
      }

      function drawTrace(r, wide) {
        const T = ctx.theme();
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8 });
        const lab = wide ? 70 : 46;
        const x0 = r.x + lab, x1 = r.x + r.w - 8;
        const span = wide ? 48 : 26;
        const now = tt;
        const tStart = Math.max(0, now - span + 2);
        const X = (tc) => x0 + ((tc - tStart) / span) * (x1 - x0);
        const lanes = ['CLK', 'IRQ', 'I flag', 'INTA', 'CPU'];
        const lh = (r.h - 16) / 5.2;
        g.save();
        g.beginPath();
        g.rect(x0, r.y, x1 - x0, r.h);
        g.clip();
        lanes.forEach((name, li) => {
          const yb = r.y + 10 + li * lh + lh * 0.8;
          const yt = r.y + 10 + li * lh + lh * 0.25;
          if (name === 'CLK') {
            g.strokeStyle = T.muted;
            g.lineWidth = 1.3;
            g.beginPath();
            for (let cc = Math.floor(tStart); cc <= now + 1; cc++) {
              const xa = X(cc), xm = X(cc + 0.5), xb = X(cc + 1);
              g.moveTo(xa, yt);
              g.lineTo(xm, yt);
              g.lineTo(xm, yb);
              g.lineTo(xb, yb);
              g.lineTo(xb, yt);
            }
            g.stroke();
            return;
          }
          if (name === 'CPU') {
            // activity bar: one segment per instruction / entry
            let seg = null;
            const segs = [];
            S.trace.forEach((e) => {
              if (e.c < tStart - 6) return;
              if (!seg || e.first || e.kind !== seg.kind) {
                seg = { a: e.c - 1, b: e.c, kind: e.kind, label: e.kind === 'entry' ? 'entry' : e.label };
                segs.push(seg);
              } else seg.b = e.c;
            });
            segs.forEach((sg) => {
              const col = sg.kind === 'entry' ? T.warn : sg.kind === 'isr' ? T.field : T.digital;
              const xa = X(sg.a), xb = X(Math.min(sg.b, now));
              if (xb <= xa) return;
              A.box(g, xa + 0.5, yt - 2, xb - xa - 1, yb - yt + 4, col, { r: 3, lw: 1 });
              if (xb - xa > 26) A.fitText(g, sg.label, (xa + xb) / 2, (yt + yb) / 2, xb - xa - 4, { size: 9.5, bold: true, align: 'center' });
            });
            return;
          }
          const key = name === 'IRQ' ? 'irq' : name === 'I flag' ? 'I' : 'inta';
          const col = name === 'IRQ' ? T.bad : name === 'INTA' ? T.warn : T.good;
          // level segments [from, to, value]
          const segs = [];
          S.trace.forEach((e) => {
            if (e.c < tStart - 2) return;
            if (key === 'irq' && e.rise != null) {
              segs.push([e.c - 1, e.rise, 0]);
              segs.push([e.rise, e.c, 1]);
            } else segs.push([e.c - 1, e.c, e[key]]);
          });
          // the cycle in progress
          const cur = key === 'irq' ? (S.irq ? 1 : 0) : key === 'I' ? S.flags.I : 0;
          if (key === 'irq' && S.irq && S.irqTime != null && S.irqTime > S.cycle) {
            segs.push([S.cycle, S.irqTime, 0]);
            segs.push([S.irqTime, now, 1]);
          } else segs.push([S.cycle, now, cur]);
          g.strokeStyle = col;
          g.lineWidth = 2;
          g.beginPath();
          segs.forEach(([a, b, v], i) => {
            const yv = v ? yt : yb;
            if (i === 0) g.moveTo(X(a), yv);
            else g.lineTo(X(a), yv);
            g.lineTo(X(b), yv);
          });
          g.stroke();
        });
        g.restore();
        // lane names and the "now" line
        lanes.forEach((name, li) => A.text(g, name, r.x + 8, r.y + 10 + li * lh + lh * 0.52, { size: wide ? 10.5 : 9.5, bold: true, color: T.muted }));
        g.strokeStyle = A.rgba(T.accent, 0.7);
        g.lineWidth = 1.2;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(X(now), r.y + 4);
        g.lineTo(X(now), r.y + r.h - 4);
        g.stroke();
        g.setLineDash([]);
        A.text(g, 'cycle ' + Math.max(1, Math.ceil(now)), X(now) - 4, r.y + r.h - 8, { size: 9.5, color: T.accent, align: 'right', bg: A.rgba(T.panel, 0.9) });
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        if (S.mode === 'entry') {
          const st = Math.max(0, S.entryStep);
          return say('**Interrupt entry, cycle ' + (st + 1) + ' of 5 — ' + ENTRY[st][0] + ':** ' + ENTRY[st][1].replace(/←/g, '←') + '. The CPU had finished **' + BYADDR[S.interruptedAt].txt.replace(/\s+/g, ' ') + '** at ' + A.hex(S.interruptedAt, 4) + ' before it reacted' + (st >= 1 ? '; the return address ' + A.hex(S.returnAddr, 4) + ' is the instruction after it' : '') + '.');
        }
        if (S.mode === 'isr') {
          const ins = S.cur;
          const extra = {
            0x0200: 'The hardware saved only PC and the flags. The ISR will use R1, so it saves R1 first: the main program must find all its registers unchanged.',
            0x0201: 'Reading the keyboard’s data register hands over the key code and makes the keyboard drop **IRQ**.',
            0x0202: 'The key goes into a buffer in memory, where the main program can pick it up later.',
            0x0203: 'This ADD changes the Z and N flags. If the main program was interrupted between SUB and BNE, its BNE would test the wrong Z — that is why the flags were pushed automatically.',
            0x0204: 'R1 gets the main program’s value back.',
            0x0205: '**RETI** pops the saved flags (so I = 1 again) and the return address. The main program continues as if nothing had happened.',
          }[ins.a];
          const again = S.irq && ins.a > 0x0201 ? ' A **new request** is already waiting: inside the ISR I = 0, so it will be taken right after RETI.' : '';
          return say('**ISR: ' + ins.txt.replace(/\s+/g, ' ') + '** — ' + extra + (S.lastLatency != null && ins.a === 0x0200 ? ' Latency: **' + S.lastLatency + ' cycles** from IRQ to the first ISR cycle.' : '') + again);
        }
        if (S.irq && masked) return say('**IRQ is high but masked:** the keyboard’s bit in the mask register is off, so the CPU ignores the request. It stays **pending** — the keyboard keeps IRQ high — until you enable it again.');
        if (S.irq) return say('**IRQ is high.** The CPU does not drop what it is doing: it finishes **' + S.cur.txt.replace(/\s+/g, ' ') + '** (cycle ' + Math.max(1, S.k) + ' of ' + S.cur.n + ') and checks for interrupts at the end of the instruction.');
        if (S.retiDone && S.lastEvent === 'reti') return say('Back in the main program at ' + A.hex(S.returnAddr, 4) + ', with its registers and flags exactly as they were. Keys received so far: **' + (S.keys || '—').replace(/ /g, '␣') + '**. ' + (auto ? 'The next key press comes automatically.' : 'Press a key again — try it during a different instruction and compare the latency.'));
        return say('The main program adds up an array in a loop: LOAD, ADD, ADD, SUB, BNE. ' + (auto ? 'The keyboard will raise **IRQ** by itself in a moment' : 'Press **a key** to raise **IRQ**') + ' — watch the CPU finish its current instruction first.');
      }

      /* ------------------------------------------------------------ controls */
      const roL = ctx.readout('Latency (cycles)', { color: 'var(--accent)' });
      const roS = ctx.readout('Interrupts served');
      const roK = ctx.readout('Keys received');
      const SPEED = 2.6; // cycles per second at 1×
      const loop = ctx.loop((dt) => {
        if (dt >= 0.99 && !loop.running) runCycles(1);
        else advance(dt * SPEED);
        draw();
        narrate();
        const s = state();
        roL.set(s.lastLatency != null ? String(s.lastLatency) : '—');
        roS.set(String(s.served));
        roK.set(s.keys ? '“' + s.keys.replace(/ /g, '␣') + '”' : '—');
        ctx.emit(s);
      });
      function advance(dc) {
        const target = tt + dc;
        while (S.cycle + 1 <= target) {
          tt = S.cycle + 1;
          cycle();
        }
        tt = target;
      }
      function runCycles(n) {
        for (let i = 0; i < n; i++) {
          tt = S.cycle + 1;
          cycle();
        }
        tt = S.cycle + 0.02;
      }
      ctx.playbar(loop, { reset: () => reset(), stepDt: 1, restartPauses: true }); // Restart leaves the CPU at cycle 0, paused
      const gK = ctx.group('Keyboard');
      ctx.button('Press a key (raise IRQ)', () => { raiseIRQ(S.cycle + 1); K.kick(loop); loop.redraw(); }, 'small primary', null, gK);
      const tgM = ctx.toggle({ label: 'Keyboard interrupt enabled', value: !masked, group: gK, onChange: (v) => { masked = !v; loop.redraw(); } });
      const tgA = ctx.toggle({ label: 'Automatic key presses', value: auto, group: gK, onChange: (v) => { auto = v; if (v) S.nextAuto = S.cycle + 6; loop.redraw(); } });
      const gR = ctx.group('Run');
      ctx.button('Next cycle', () => { loop.pause(); runCycles(1); loop.redraw(); }, 'small', null, gR);
      ctx.button('Finish this instruction', () => { loop.pause(); finishInstr(); loop.redraw(); }, 'small', null, gR);
      function finishInstr() {
        const startMode = S.mode;
        let guard = 0;
        if (startMode === 'entry') {
          while (S.mode === 'entry' && guard++ < 10) runCycles(1);
          return;
        }
        const a = S.cur;
        while (S.cur === a && S.mode === startMode && guard++ < 10) runCycles(1);
      }
      ctx.onSettings(() => loop.redraw());

      function state() {
        const stack = [];
        for (let a = STACK_TOP - 1; a >= S.sp; a--) stack.push({ addr: a, value: S.mem[a], what: S.memWhat[a] });
        return {
          cycle: S.cycle, mode: S.mode, pc: S.pc, sp: S.sp, I: S.flags.I, flags: Object.assign({}, S.flags),
          irq: S.irq, masked, auto, pending: S.irq && !S.acked,
          instr: S.mode === 'entry' ? 'entry' : S.cur.txt.replace(/\s+/g, ' '), instrAddr: S.mode === 'entry' ? null : S.cur.a,
          entryStep: S.mode === 'entry' ? S.entryStep + 1 : 0,
          inISR: S.mode === 'isr', lastLatency: S.lastLatency, latencies: S.latencies.slice(), served: S.served,
          keys: S.keys, interruptedAt: S.interruptedAt, returnAddr: S.returnAddr, irqCycle: S.irqCycle,
          stackDepth: STACK_TOP - S.sp, stack, returned: S.retiDone,
        };
      }
      return {
        state,
        set(p) {
          if (p.reset) reset();
          if (p.auto != null) { auto = !!p.auto; tgA.input.checked = auto; if (auto) S.nextAuto = S.cycle + 6; }
          if (p.mask != null) { masked = !!p.mask; tgM.input.checked = !masked; }
          if (p.cycles) runCycles(p.cycles | 0);
          if (p.irq) raiseIRQ(S.cycle + 1);
          if (p.until) {
            let guard = 0;
            const done = () =>
              p.until === 'entry' ? S.mode === 'entry' :
              p.until === 'isr' ? S.mode === 'isr' :
              p.until === 'reti' ? S.mode === 'isr' && S.cur.a === 0x0205 :
              p.until === 'main' ? S.mode === 'main' && S.retiDone > 0 : true;
            while (!done() && guard++ < 300) runCycles(1);
          }
          if (p.finish) finishInstr();
          if (p.run != null) { if (p.run) loop.play(); else loop.pause(); }
          else loop.pause();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
