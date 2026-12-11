/* Sim: block-ram-port (interactive) — a dual-port block RAM on one clock.
 *   Port A reads and writes, port B reads. Both are synchronous: the address is captured at a rising
 *   clock edge and the word appears on DOUT just after that edge — one clock of read latency (two with
 *   the optional output register). Port A's read-during-write mode decides what DOUT_A shows when it
 *   writes: the new word (write-first), the old word (read-first) or its previous output (no-change).
 *   Port B reading the address port A is writing in the same cycle is a collision: its data is only
 *   defined in read-first mode (the old word).
 * The array shows the first 16 words (8 bits each) of the block; the configuration panel shows how the
 * same 18 Kbit block can be organised.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const F = EL.fpgaKit;

  const NW = 16;
  const hex = (v) => (v == null ? '??' : v.toString(16).toUpperCase().padStart(2, '0'));
  const MODES = [['write-first', 'write-first'], ['read-first', 'read-first'], ['no-change', 'no-change']];
  const DEMO = [
    { addrA: 2, dinA: 0x41, weA: true, addrB: 0 },
    { addrA: 3, dinA: 0x5a, weA: true, addrB: 2 },
    { addrA: 3, dinA: 0x5a, weA: false, addrB: 3 },
    { addrA: 3, dinA: 0xc3, weA: true, addrB: 3 },
    { addrA: 2, dinA: 0xc3, weA: false, addrB: 3 },
    { addrA: 2, dinA: 0xc3, weA: false, addrB: 3 },
  ];

  EL.sim('block-ram-port', {
    title: 'A dual-port block RAM, cycle by cycle',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Write through port A and read through port B of a block RAM and see the one-clock read latency on a timing diagram, what a write returns in write-first, read-first and no-change mode, what happens when both ports hit the same address, and how one 18 Kbit block can be 16K × 1 or 512 × 36.',
    howto:
      '* Set port A’s **address**, **data** and **write enable**, and port B’s **address**, then press **Clock edge**. Everything is sampled at the edge, exactly as in the hardware.\n' +
      '* Watch the timing diagram: **DOUT** shows the word for an address presented *before* the edge only *after* it — one clock of latency. Switch on the **output register** and it becomes two.\n' +
      '* While port A writes, its own DOUT depends on the **read-during-write mode**. If port B reads the same address in the same cycle, its data is undefined (“??”) unless the mode is read-first.\n' +
      '* **Demo** plays a short sequence. **Configuration** shows the width × depth choices of the whole block.',
    defaults: {},
    create(root, params, ctx) {
      let mem, cyc, slots, outs, inp, mode, outReg, pipeA, pipeB, doutA, doutB, anim, demoQ, cfgI, lastColl;
      const say = K.narrator(ctx);

      function clear() {
        mem = Array.from({ length: NW }, (_, i) => (i * 0x11) & 0xff);
        cyc = 0;
        slots = [];
        outs = [];
        doutA = 0x00;
        doutB = 0x00;
        pipeA = 0x00;
        pipeB = 0x00;
        anim = null;
        demoQ = [];
        lastColl = false;
        outs[0] = { a: doutA, b: doutB };
      }
      inp = { addrA: 1, dinA: 0x3c, weA: false, addrB: 0 };
      mode = params.mode || 'write-first';
      outReg = !!params.outReg;
      cfgI = 3;
      clear();

      function edge() {
        const s = Object.assign({}, inp);
        slots[cyc] = s;
        const old = mem[s.addrA];
        const coll = s.weA && s.addrA === s.addrB;
        let rA;
        if (s.weA) {
          mem[s.addrA] = s.dinA & 0xff;
          rA = mode === 'write-first' ? s.dinA : mode === 'read-first' ? old : outReg ? pipeA : doutA;
        } else rA = old;
        const rB = coll ? (mode === 'read-first' ? old : null) : mem[s.addrB];
        lastColl = coll;
        if (outReg) {
          doutA = pipeA;
          doutB = pipeB;
          pipeA = rA;
          pipeB = rB;
        } else {
          doutA = rA;
          doutB = rB;
        }
        cyc++;
        outs[cyc] = { a: doutA, b: doutB };
        anim = { t: 0, s, coll, write: s.weA };
        if (slots.length > 60) {
          // keep memory bounded
          slots[cyc - 61] = undefined;
        }
        kick();
      }
      function kick() {
        if (EL.settings.get('motion') === 'reduced') {
          if (anim) anim.t = 1;
          loop.redraw();
        } else if (!loop.running) loop.play();
      }

      /* ---------------------------------------------------------- layout */
      const narrow = (w) => w < 680;
      const heightFor = (w) => (narrow(w) ? 680 : 510);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function reg(x, y, w, h, name, val, o = {}) {
        const t = ctx.theme();
        K.panel(g, x, y, w, h, { r: 6, fill: o.flash ? K.rgba(t.accent, 0.12 + 0.2 * o.flash) : t.panel, stroke: o.color || t.ink, lw: 1.5 });
        D.label(g, name, x + w / 2, y - 8, { align: 'center', size: 10.5, bold: true, color: t.muted });
        D.label(g, val, x + w / 2, y + h / 2 + 1, { align: 'center', size: 13, bold: true, mono: true, color: o.vcol || t.ink });
      }

      function drawArray(t, ax, ay, aw, ah, flashAddr, flashCol, wAddr) {
        const cols = 4, rows = 4;
        const cw = aw / cols, ch = ah / rows;
        K.panel(g, ax - 6, ay - 22, aw + 12, ah + 30, { r: 10, fill: K.rgba(t.panel, t.dark ? 0.5 : 0.6), stroke: t.line });
        D.label(g, 'memory array — words 0–15 (8-bit data shown)', ax, ay - 11, { size: 10.5, bold: true, color: t.muted });
        for (let i = 0; i < NW; i++) {
          const x = ax + (i % cols) * cw, y = ay + Math.floor(i / cols) * ch;
          const hiA = i === inp.addrA, hiB = i === inp.addrB;
          const fl = i === flashAddr ? flashCol : null;
          g.save();
          D.roundRect(g, x + 3, y + 3, cw - 6, ch - 6, 6);
          g.fillStyle = fl ? K.rgba(fl, t.dark ? 0.35 : 0.22) : t.bg;
          g.fill();
          g.strokeStyle = hiA && hiB ? t.warn : hiA ? t.accent : hiB ? t.field : t.line;
          g.lineWidth = hiA || hiB ? 2 : 1;
          g.stroke();
          g.restore();
          D.label(g, String(i), x + 8, y + 12, { size: 9.5, color: t.muted, mono: true });
          D.label(g, hex(mem[i]), x + cw / 2, y + ch / 2 + 3, { align: 'center', size: Math.min(15, ch * 0.36), bold: true, mono: true, color: i === wAddr ? t.warn : t.ink });
        }
        return { cw, ch, at: (i) => [ax + ((i % cols) + 0.5) * cw, ay + (Math.floor(i / cols) + 0.5) * ch] };
      }

      function drawTiming(t, r) {
        const n = 9;
        const tEnd = cyc + 0.75;
        const t0 = Math.max(0, tEnd - n);
        const mk = (fn, start) => {
          const H = K.hist(start);
          for (let k = 0; k <= cyc; k++) {
            const v = fn(k);
            if (v !== undefined) K.push(H, k, v);
          }
          return H;
        };
        const clk = K.hist(0);
        for (let k = 1; k <= cyc + 1; k++) {
          K.push(clk, k, 1);
          K.push(clk, k + 0.35, 0);
        }
        // the inputs of slot k (between edge k and k+1) are sampled at edge k+1; the open slot shows the current inputs
        const sl = (k) => (k < cyc ? slots[k] : k === cyc ? inp : undefined);
        const rows = [
          { name: 'clk', H: clk, color: t.muted },
          { name: 'addr A', H: mk((k) => sl(k) && sl(k).addrA, inp.addrA), bus: true, color: t.accent },
          { name: 'din A', H: mk((k) => sl(k) && sl(k).dinA, inp.dinA), bus: true, color: t.accent, fmt: hex },
          { name: 'we A', H: mk((k) => sl(k) && (sl(k).weA ? 1 : 0), 0), color: t.warn },
          { name: 'dout A', H: mk((k) => outs[k] && (outs[k].a == null ? -1 : outs[k].a), 0), bus: true, color: t.good, fmt: (v) => (v < 0 ? '??' : hex(v)) },
          { name: 'addr B', H: mk((k) => sl(k) && sl(k).addrB, inp.addrB), bus: true, color: t.field },
          { name: 'dout B', H: mk((k) => outs[k] && (outs[k].b == null ? -1 : outs[k].b), 0), bus: true, color: t.good, fmt: (v) => (v < 0 ? '??' : hex(v)) },
        ];
        const marks = [];
        for (let k = Math.ceil(t0); k <= cyc; k++) if (k >= 1) marks.push({ t: k, color: K.rgba(t.muted, 0.6) });
        K.wave(g, r, rows, { t0, t1: tEnd + 0.25, now: tEnd, labelW: 58, marks, cursor: false });
      }

      const loop = ctx.loop((dt) => {
        if (anim && anim.t < 1) anim.t = Math.min(1, anim.t + dt * 1.6);
        if (demoQ.length && (!anim || anim.t >= 1)) {
          demoQ.wait = (demoQ.wait || 0) + dt;
          if (demoQ.wait > 0.5) {
            demoQ.wait = 0;
            Object.assign(inp, demoQ.shift());
            syncUi();
            edge();
          }
        }
        draw();
        if (anim && anim.t >= 1 && !demoQ.length && loop.running) loop.pause();
      });

      function draw() {
        const t = ctx.theme();
        c.clear();
        const nar = narrow(c.W);
        const W = c.W;
        // geometry
        const topH = nar ? 360 : 290;
        const portW = nar ? (W - 30) / 2 : 150;
        const ax = nar ? 14 : portW + 70, aw = nar ? W - 28 : Math.min(360, W - 2 * portW - 300);
        const ay = nar ? 34 : 40, ah = nar ? 150 : 170;
        const a = anim;
        const f = a ? a.t : 1;
        const flashAddr = a && f < 1 ? a.s.addrA : -1;
        const A = drawArray(t, ax, ay, aw, ah, flashAddr, a && a.write ? t.warn : t.accent, a && a.write && f < 1 ? a.s.addrA : -1);
        // ports
        const pyA = nar ? ay + ah + 34 : ay + 6;
        const pAx = nar ? 14 : 16, pBx = nar ? 14 + portW + 2 : ax + aw + 50;
        const rw = nar ? portW / 2 - 6 : 64, rh = 26;
        D.label(g, 'Port A (read/write)', pAx, pyA - 2, { size: 12, bold: true, color: t.accent });
        D.label(g, 'Port B (read)', pBx, pyA - 2, { size: 12, bold: true, color: t.field });
        const fl = a && f < 0.4 ? 1 - f / 0.4 : 0;
        reg(pAx, pyA + 26, rw, rh, 'ADDR', String(inp.addrA), { color: t.accent });
        reg(pAx + rw + 10, pyA + 26, rw, rh, 'DIN', hex(inp.dinA));
        reg(pAx, pyA + 76, rw, rh, 'WE', inp.weA ? '1' : '0', { color: inp.weA ? t.warn : t.ink, vcol: inp.weA ? t.warn : t.muted });
        const outFl = a && f > 0.75 ? 1 - (f - 0.75) / 0.25 : 0;
        reg(pAx + rw + 10, pyA + 76, rw, rh, 'DOUT A', doutA == null ? '??' : hex(doutA), { color: t.good, flash: outFl, vcol: doutA == null ? t.bad : t.good });
        reg(pBx, pyA + 26, rw, rh, 'ADDR', String(inp.addrB), { color: t.field });
        reg(pBx + rw + 10, pyA + 76, rw, rh, 'DOUT B', doutB == null ? '??' : hex(doutB), { color: t.good, flash: outFl, vcol: doutB == null ? t.bad : t.good });
        if (outReg) {
          D.label(g, 'pipe A: ' + (pipeA == null ? '??' : hex(pipeA)) + ' · pipe B: ' + (pipeB == null ? '??' : hex(pipeB)), nar ? 14 : pAx, pyA + 122, { size: 10.5, mono: true, color: t.muted });
        }
        // tokens moving during the edge animation: address in, word out
        if (a && f < 1) {
          const [cxA, cyA] = A.at(a.s.addrA);
          const [cxB, cyB] = A.at(a.s.addrB);
          const sA = [pAx + rw / 2, pyA + 39];
          const dA = [pAx + rw + 10 + rw / 2, pyA + 89];
          const sB = [pBx + rw / 2, pyA + 39];
          const dB = [pBx + rw + 10 + rw / 2, pyA + 89];
          const lerp = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
          if (f < 0.5) {
            const u = R.ease(f / 0.5);
            const pa = lerp(sA, [cxA, cyA], u), pb = lerp(sB, [cxB, cyB], u);
            K.tag(g, a.write ? 'write ' + hex(a.s.dinA) : 'addr ' + a.s.addrA, pa[0], pa[1], a.write ? t.warn : t.accent, { align: 'center', size: 10.5 });
            K.tag(g, 'addr ' + a.s.addrB, pb[0], pb[1], t.field, { align: 'center', size: 10.5 });
          } else {
            const u = R.ease((f - 0.5) / 0.5);
            const pa = lerp([cxA, cyA], dA, u), pb = lerp([cxB, cyB], dB, u);
            K.tag(g, doutA == null ? '??' : hex(outReg ? pipeA : doutA), pa[0], pa[1], t.good, { align: 'center', size: 10.5 });
            K.tag(g, (outReg ? pipeB : doutB) == null ? '??' : hex(outReg ? pipeB : doutB), pb[0], pb[1], a.coll && mode !== 'read-first' ? t.bad : t.good, { align: 'center', size: 10.5 });
          }
        }
        // configuration panel (wide only: beside port B; narrow: under the ports)
        const cfg = F.BRAM[cfgI];
        const abits = Math.round(Math.log2(cfg.d));
        if (!nar) {
          const px = pBx, py = pyA + 132;
          D.label(g, 'One 18 Kbit block can be', px, py, { size: 11, bold: true, color: t.muted });
          F.BRAM.forEach((cf, i) => {
            const yy = py + 18 + i * 15;
            const on = i === cfgI;
            if (on) {
              g.save();
              g.fillStyle = K.rgba(t.accent, 0.16);
              D.roundRect(g, px - 4, yy - 8, 168, 15, 4);
              g.fill();
              g.restore();
            }
            D.label(g, F.bramLabel(cf), px, yy, { size: 10.5, mono: true, bold: on, color: on ? t.accent : t.ink });
            D.label(g, Math.round(Math.log2(cf.d)) + ' addr bits', px + 76, yy, { size: 10, color: t.muted });
          });
        } else {
          D.label(g, 'Block configured as ' + F.bramLabel(cfg) + ': ' + abits + ' address bits, ' + cfg.w + ' data bits', 14, pyA + 140, { size: 10.5, color: t.muted });
        }
        // timing diagram
        const tr = { x: 6, y: topH + (nar ? 34 : 14), w: W - 12, h: c.H - topH - (nar ? 40 : 20) };
        drawTiming(t, tr);
        ro1.set(String(cyc));
        ro2.set((outReg ? 2 : 1) + ' clock' + (outReg ? 's' : ''));
        ro3.set(doutA == null ? '??' : '0x' + hex(doutA));
        ro4.set(doutB == null ? '??' : '0x' + hex(doutB));
        let md;
        if (!cyc) md = 'The block was loaded with its **initial contents** (00, 11, 22 … FF) from the bitstream. Set the ports and press **Clock edge**.';
        else {
          const s = slots[cyc - 1];
          md = 'Edge ' + cyc + ': port A ' + (s.weA ? 'wrote **' + hex(s.dinA) + '** into address ' + s.addrA : 'read address ' + s.addrA) + ', port B read address ' + s.addrB + '. ';
          md += outReg ? 'With the output register the words reach DOUT one edge later still — **two clocks** after the address. ' : 'The words appear on DOUT **after** the edge — the address had to be there before it: one clock of read latency. ';
          if (s.weA) md += mode === 'write-first' ? 'In **write-first** mode DOUT A shows the new word. ' : mode === 'read-first' ? 'In **read-first** mode DOUT A shows the word that was there before. ' : 'In **no-change** mode DOUT A keeps its previous value during the write. ';
          if (lastColl) md += mode === 'read-first' ? '⚠ Both ports used address ' + s.addrA + ': in read-first mode port B safely gets the old word.' : '⚠ **Collision:** port B read the address port A was writing. Its data is not guaranteed (“??”) — design so that this never happens, or use read-first mode.';
        }
        say(md);
        ctx.emit(api.state());
      }

      /* ---------------------------------------------------------- controls */
      const gA = ctx.group('Port A');
      const sAa = ctx.slider({ label: 'address', min: 0, max: NW - 1, step: 1, value: inp.addrA, group: gA, fmt: (v) => String(v), onInput: (v) => { inp.addrA = v; loop.redraw(); } });
      const sDa = ctx.slider({ label: 'data in', min: 0, max: 255, step: 1, value: inp.dinA, group: gA, fmt: (v) => '0x' + hex(v), onInput: (v) => { inp.dinA = v; loop.redraw(); } });
      const tW = ctx.toggle({ label: 'write enable', value: inp.weA, group: gA, onChange: (v) => { inp.weA = v; loop.redraw(); } });
      const gB = ctx.group('Port B');
      const sAb = ctx.slider({ label: 'address', min: 0, max: NW - 1, step: 1, value: inp.addrB, group: gB, fmt: (v) => String(v), onInput: (v) => { inp.addrB = v; loop.redraw(); } });
      const gM = ctx.group('Block settings');
      const mSel = ctx.select({ label: 'Read during write (port A)', options: MODES, value: mode, group: gM, onChange: (v) => { mode = v; loop.redraw(); } });
      const tR = ctx.toggle({ label: 'Output register (+1 clock)', value: outReg, group: gM, onChange: (v) => { outReg = v; pipeA = doutA; pipeB = doutB; loop.redraw(); } });
      const cSel = ctx.select({ label: 'Configuration', options: F.BRAM.map((cf, i) => [i, F.bramLabel(cf)]), value: cfgI, group: gM, onChange: (v) => { cfgI = Number(v); loop.redraw(); } });
      ctx.button('Clock edge', () => edge(), 'primary small');
      ctx.button('Demo', () => { clear(); demoQ = DEMO.map((d) => Object.assign({}, d)); demoQ.wait = 0.4; kick(); });
      ctx.button('Reset', () => { clear(); loop.redraw(); });
      const ro1 = ctx.readout('Clock edges');
      const ro2 = ctx.readout('Read latency');
      const ro3 = ctx.readout('DOUT A');
      const ro4 = ctx.readout('DOUT B');

      function syncUi() {
        sAa.set(inp.addrA);
        sDa.set(inp.dinA);
        tW.input.checked = inp.weA;
        sAb.set(inp.addrB);
        mSel.input.value = mode;
        tR.input.checked = outReg;
        cSel.input.value = String(cfgI);
      }

      const api = {
        state: () => ({
          cycle: cyc, addrA: inp.addrA, dinA: inp.dinA, weA: inp.weA, addrB: inp.addrB, doutA, doutB, mode, outReg,
          latency: outReg ? 2 : 1, collision: lastColl, mem: mem.slice(), config: F.bramLabel(F.BRAM[cfgI]),
          words: F.BRAM[cfgI].d, width: F.BRAM[cfgI].w,
        }),
        set: (p) => {
          if (p.clear) clear();
          ['addrA', 'dinA', 'addrB'].forEach((k) => p[k] != null && (inp[k] = Math.round(p[k])));
          if (p.weA != null) inp.weA = !!p.weA;
          if (p.mode && MODES.some((m) => m[0] === p.mode)) mode = p.mode;
          if (p.outReg != null) outReg = !!p.outReg;
          if (p.config != null) cfgI = Math.max(0, Math.min(F.BRAM.length - 1, Number(p.config)));
          syncUi();
          if (p.clock) for (let k = 0; k < (p.clock === true ? 1 : p.clock); k++) edge();
          if (anim) anim.t = 1;
          loop.redraw();
        },
        destroy: () => {},
      };
      return api;
    },
  });
})();
