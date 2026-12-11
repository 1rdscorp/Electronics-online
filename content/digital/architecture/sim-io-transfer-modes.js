/* Sim: io-transfer-modes (interactive) — the same block of bytes moved three ways: programmed I/O
 * (polling), interrupt-driven I/O and DMA (cycle stealing or burst). Three time lanes show, cycle by
 * cycle, what the CPU is doing; a cursor sweeps along them. Model: EL.archKit.ioSchedule (verified
 * against an independent event-based model in the scratch scripts).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.archKit;
  const K = EL.blocksKit;
  const C = A.IO_COST;

  const KIND = {
    work: { name: 'program runs', say: 'runs the program' },
    poll: { name: 'polling (busy wait)', say: 'reads the status flag again and again (busy-waiting)' },
    copy: { name: 'copy one byte', say: 'copies a byte from the data register to memory' },
    entry: { name: 'interrupt entry / return', say: 'enters the interrupt: saves PC and flags, fetches the vector' },
    isr: { name: 'service routine', say: 'runs the service routine (reads the byte, stores it, counts)' },
    exit: { name: 'interrupt entry / return', say: 'returns from the interrupt (restores flags and PC)' },
    setup: { name: 'set up DMA', say: 'programs the DMA controller (address, count, start)' },
    stolen: { name: 'bus given to DMA', say: 'loses one bus cycle: the DMA controller moves a byte (cycle stealing)' },
    burst: { name: 'bus given to DMA', say: 'is stalled: the DMA controller holds the bus for the whole burst' },
    free: { name: '', say: 'has finished the transfer and is free for the program' },
  };
  const color = (kind, T) =>
    ({ work: T.good, poll: T.warn, copy: T.digital, entry: T.bad, exit: T.bad, isr: T.analog, setup: T.muted, stolen: T.field, burst: T.field }[kind] || T.muted);

  EL.sim('io-transfer-modes', {
    title: 'Three ways to move a block: polling, interrupts, DMA',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'computer',
    description: 'A device delivers a block of bytes, one every P clock cycles. Compare, cycle by cycle, how much CPU time programmed I/O (polling), interrupt-driven I/O and DMA cost — and see which one keeps up with a fast device.',
    howto:
      '* Each lane shows what the **CPU** does in every clock cycle while the same block arrives. Green = the CPU runs its own program; every other colour is time spent on the transfer. The small marks above a lane show when a byte arrives.\n' +
      '* **Polling** loops on the status flag (4 cycles a pass) and copies each byte (6 cycles): the CPU does nothing else until the block is done.\n' +
      '* **Interrupts** cost 20 cycles per byte (6 to enter, 10 for the service routine, 4 to return), but the program runs in between. The CPU only accepts an interrupt at the end of an instruction (3 cycles each).\n' +
      '* **DMA** costs 12 cycles to set up the controller, one stolen bus cycle per byte (or the whole time from first to last byte in **burst** mode) and one 20-cycle interrupt at the end of the block.\n' +
      '* Make the device fast (P below 20) and watch the interrupt-driven CPU fall behind: the device has to wait (handshake) because the next byte cannot be delivered before the last one was taken.',
    defaults: { N: 8, P: 60, dma: 'steal', view: 'all' },
    create(root, params, ctx) {
      let N = params.N || 8;
      let P = params.P || 60;
      let dma = params.dma === 'burst' ? 'burst' : 'steal';
      let view = params.view === 'start' ? 'start' : 'all';
      let res = null;
      let tc = 0; // cursor (cycles)
      const say = K.narrator(ctx);
      const LANES = [
        { key: 'poll', name: 'Polling (programmed I/O)', short: 'Polling' },
        { key: 'irq', name: 'Interrupt-driven I/O', short: 'Interrupts' },
        { key: 'dma', name: 'DMA', short: 'DMA' },
      ];
      function compute() {
        res = {
          poll: A.ioSchedule({ N, P, mode: 'poll' }),
          irq: A.ioSchedule({ N, P, mode: 'irq' }),
          dma: A.ioSchedule({ N, P, mode: 'dma', dma }),
        };
        res.maxDone = Math.max(res.poll.done, res.irq.done, res.dma.done);
      }
      compute();
      const horizon = () => {
        if (view === 'start') return Math.min(res.maxDone, Math.max(60, 2 * P + 50));
        return Math.ceil(res.maxDone * 1.04);
      };
      const narrowFor = (W) => W < 600;
      const c = K.canvas(ctx, root, (W) => (narrowFor(W) ? 380 : 330));
      const g = c.g;

      function tickStep(span, px) {
        const want = span / Math.max(3, Math.floor(px / 80));
        const p = Math.pow(10, Math.floor(Math.log10(want)));
        for (const m of [1, 2, 5, 10]) if (m * p >= want) return m * p;
        return 10 * p;
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W;
        const nar = narrowFor(W);
        const pad = nar ? 8 : 14;
        const labW = nar ? 0 : 172;
        const x0 = pad + labW, x1 = W - pad - (nar ? 4 : 10);
        const Hz = horizon();
        const X = (t) => x0 + ((x1 - x0) * t) / Hz;
        const laneH = nar ? 26 : 30;
        const step = nar ? 84 : 74;
        const top = nar ? 34 : 26;
        LANES.forEach((L, i) => {
          const s = res[L.key];
          const yb = top + i * step; // bar top
          const lab = L.key === 'dma' ? 'DMA (' + (dma === 'burst' ? 'burst' : 'cycle stealing') + ')' : L.name;
          const busy = Math.round(s.frac * 100) + ' % of the CPU';
          if (nar) {
            A.text(g, lab, pad, yb - 21, { size: 11.5, bold: true });
            A.text(g, busy, x1, yb - 21, { size: 11, bold: true, color: s.frac > 0.6 ? T.bad : s.frac > 0.3 ? T.warn : T.good, align: 'right' });
          } else {
            A.text(g, lab, pad, yb + 8, { size: 12, bold: true });
            A.text(g, busy, pad, yb + 25, { size: 11, bold: true, color: s.frac > 0.6 ? T.bad : s.frac > 0.3 ? T.warn : T.good });
          }
          // lane background: after the block is done the CPU is free (shown as program time)
          g.save();
          g.fillStyle = A.rgba(T.line, 0.25);
          g.fillRect(x0, yb, x1 - x0, laneH);
          g.restore();
          for (const sg of s.segs) {
            if (sg.a >= Hz) break;
            const xa = X(sg.a), xb = Math.max(xa + 0.9, X(Math.min(sg.b, Hz)));
            const col = color(sg.kind, T);
            if (sg.kind === 'work') {
              g.fillStyle = A.rgba(col, T.dark ? 0.28 : 0.2);
              g.fillRect(xa, yb, xb - xa, laneH);
            } else if (sg.kind === 'poll' || sg.kind === 'burst') {
              g.fillStyle = A.rgba(col, T.dark ? 0.3 : 0.22);
              g.fillRect(xa, yb, xb - xa, laneH);
              A.hatch(g, xa, yb, xb - xa, laneH, col, { alpha: 0.7 });
            } else {
              g.fillStyle = col;
              g.fillRect(xa, yb, xb - xa, laneH);
            }
          }
          if (s.done < Hz) {
            g.fillStyle = A.rgba(T.good, T.dark ? 0.28 : 0.2);
            g.fillRect(X(s.done), yb, x1 - X(s.done), laneH);
          }
          g.strokeStyle = T.line;
          g.lineWidth = 1;
          g.strokeRect(x0 + 0.5, yb + 0.5, x1 - x0 - 1, laneH - 1);
          // byte arrivals (marks above the lane), if they are not too dense
          const dense = s.arrive.length > 1 && X(s.arrive[1]) - X(s.arrive[0]) < 4;
          if (!dense)
            s.arrive.forEach((t) => {
              if (t > Hz) return;
              const x = X(t);
              g.fillStyle = T.ink;
              g.beginPath();
              g.moveTo(x - 3.5, yb - 7);
              g.lineTo(x + 3.5, yb - 7);
              g.lineTo(x, yb - 1);
              g.closePath();
              g.fill();
            });
          // done marker
          if (s.done <= Hz) {
            const xd = X(s.done);
            g.strokeStyle = T.ink;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(xd, yb - 3);
            g.lineTo(xd, yb + laneH + 3);
            g.stroke();
            const lbl = 'done: ' + s.done;
            const right = xd + 6 + A.measure(g, lbl, 10.5, { bold: true }) < x1;
            A.text(g, lbl, right ? xd + 5 : xd - 5, yb + laneH + 10, { size: 10.5, bold: true, align: right ? 'left' : 'right' });
          }
          A.text(g, 'I/O cost ' + s.cost + ' cycles', x0, yb + laneH + 10, { size: 10.5, color: T.muted });
        });
        // time axis
        const ya = top + 3 * step - 10;
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x0, ya);
        g.lineTo(x1, ya);
        g.stroke();
        const st = tickStep(Hz, x1 - x0);
        for (let t = 0; t <= Hz + 1e-9; t += st) {
          const x = X(t);
          g.beginPath();
          g.moveTo(x, ya);
          g.lineTo(x, ya + 4);
          g.stroke();
          A.text(g, String(t), x, ya + 13, { size: 10, color: T.muted, align: t === 0 ? 'left' : 'center' });
        }
        const xcur = X(Math.min(tc, Hz));
        if (!nar) A.text(g, 'clock cycles →', pad, ya + 13, { size: 10.5, color: T.muted });
        else if (xcur < x1 - 130) A.text(g, 'clock cycles', x1, ya + 27, { size: 10.5, color: T.muted, align: 'right' });
        // ideal: the device alone
        if (N * P <= Hz) {
          const xi = X(N * P);
          g.save();
          g.setLineDash([3, 3]);
          g.strokeStyle = T.muted;
          g.beginPath();
          g.moveTo(xi, top - 8);
          g.lineTo(xi, ya);
          g.stroke();
          g.restore();
          if (!nar) A.text(g, 'last byte (N·P = ' + N * P + ')', xi, top - 16, { size: 10, color: T.muted, align: xi > x1 - 80 ? 'right' : 'center' });
        }
        // cursor
        const xc = X(Math.min(tc, Hz));
        g.strokeStyle = T.accent;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(xc, top - 10);
        g.lineTo(xc, ya);
        g.stroke();
        A.text(g, 'cycle ' + Math.floor(tc), xc, ya + 27, { size: 10.5, bold: true, color: T.accent, align: xc < x0 + 40 ? 'left' : xc > x1 - 40 ? 'right' : 'center', bg: A.rgba(T.simBg, 0.9) });
        // legend
        const items = [['work', 'program'], ['poll', 'polling'], ['copy', 'copy'], ['entry', 'enter / return'], ['isr', 'service routine'], ['setup', 'DMA set-up'], ['stolen', 'DMA bus cycles']];
        let lx = pad, ly = ya + (nar ? 44 : 46);
        items.forEach(([k, s]) => {
          const w = 14 + A.measure(g, s, 10.5) + 16;
          if (lx + w > W - pad) {
            lx = pad;
            ly += 18;
          }
          const col = color(k, T);
          if (k === 'work') g.fillStyle = A.rgba(col, T.dark ? 0.28 : 0.2);
          else if (k === 'poll') g.fillStyle = A.rgba(col, 0.3);
          else g.fillStyle = col;
          g.fillRect(lx, ly - 5, 10, 10);
          if (k === 'poll') A.hatch(g, lx, ly - 5, 10, 10, col, { alpha: 0.8, step: 4 });
          A.text(g, s, lx + 14, ly, { size: 10.5, color: T.muted });
          lx += w;
        });
      }

      function narrate() {
        const t = Math.floor(tc);
        const Hz = horizon();
        if (tc >= Hz - 1e-6) {
          const p = res.poll, q = res.irq, d = res.dma;
          let s = 'Whole block: polling used **' + p.cost + '** CPU cycles (100 %), interrupts **' + q.cost + '** (' + Math.round(q.frac * 100) + ' %), DMA **' + d.cost + '** (' + Math.round(d.frac * 100) + ' %).';
          if (P < C.entry + C.isr + C.exit) s += ' The device sends a byte every ' + P + ' cycles, but each interrupt costs 20: the interrupt-driven CPU cannot keep up, so the device has to wait.';
          else if (dma === 'burst') s += ' In burst mode the DMA controller holds the bus from the first byte to the last, so with a slow device the CPU is stalled most of the time — burst suits fast devices.';
          return say(s);
        }
        const parts = LANES.map((L) => '**' + L.short + ':** the CPU ' + KIND[A.ioAt(res[L.key], t)].say + '.');
        say('Cycle ' + t + '. ' + parts.join(' '));
      }

      const roP = ctx.readout('Polling: CPU busy');
      const roI = ctx.readout('Interrupts: CPU busy');
      const roD = ctx.readout('DMA: CPU busy', { color: 'var(--accent)' });
      const loop = ctx.loop((dt) => {
        const Hz = horizon();
        if (loop.running) {
          tc += dt * (Hz / 7);
          if (tc >= Hz) {
            tc = Hz;
            loop.pause();
          }
        }
        draw();
        narrate();
        const pc = (s) => s.cost + ' cyc (' + Math.round(s.frac * 100) + ' %)';
        roP.set(pc(res.poll));
        roI.set(pc(res.irq));
        roD.set(pc(res.dma));
        ctx.emit(state());
      }, { autoplay: true });
      ctx.playbar(loop, { reset: () => { tc = 0; }, stepDt: 0.25 });
      const changed = () => {
        compute();
        tc = Math.min(tc, horizon());
        loop.redraw();
      };
      const gD = ctx.group('Device and block');
      const slN = ctx.slider({ label: 'Bytes in the block N', min: 1, max: 64, step: 1, value: N, fmt: (v) => String(v), group: gD, onInput: (v) => { N = v; changed(); } });
      const slP = ctx.slider({ label: 'A byte every P cycles', min: 2, max: 300, step: 1, value: P, fmt: (v) => v + ' cycles', group: gD, onInput: (v) => { P = v; changed(); } });
      const gV = ctx.group('DMA and view');
      const segD = ctx.segmented({ label: 'DMA mode', options: [['steal', 'cycle stealing'], ['burst', 'burst']], value: dma, group: gV, onChange: (v) => { dma = v; changed(); } });
      const segV = ctx.segmented({ label: 'Show', options: [['all', 'whole block'], ['start', 'first bytes (zoom)']], value: view, group: gV, onChange: (v) => { view = v; tc = 0; changed(); } });
      ctx.onSettings(() => loop.redraw());
      const pack = (s) => ({ done: s.done, cost: s.cost, frac: s.frac, held: s.held });
      function state() {
        return {
          N, P, dma, view, cursor: Math.floor(tc), horizon: horizon(), ideal: N * P,
          poll: pack(res.poll), irq: pack(res.irq), dmaRes: pack(res.dma),
          pollCost: res.poll.cost, irqCost: res.irq.cost, dmaCost: res.dma.cost,
          pollPercent: Math.round(res.poll.frac * 100), irqPercent: Math.round(res.irq.frac * 100), dmaPercent: Math.round(res.dma.frac * 100),
          irqKeepsUp: res.irq.held === 0, finished: tc >= horizon() - 1e-6,
        };
      }
      return {
        state,
        set(p) {
          if (p.N != null) { N = Math.max(1, Math.min(64, p.N | 0)); slN.set(N); }
          if (p.P != null) { P = Math.max(2, Math.min(300, p.P | 0)); slP.set(P); }
          if (p.dma) { dma = p.dma === 'burst' ? 'burst' : 'steal'; segD.set(dma); }
          if (p.view) { view = p.view === 'start' ? 'start' : 'all'; segV.set(view); }
          compute();
          if (p.reset) tc = 0;
          if (p.end) tc = horizon();
          if (p.cursor != null) tc = Math.max(0, Math.min(horizon(), p.cursor));
          tc = Math.min(tc, horizon());
          loop.pause();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
