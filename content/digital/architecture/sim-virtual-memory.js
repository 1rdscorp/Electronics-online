/* Sim: virtual-memory (animation) — address translation step by step: the virtual address is split
 * into page number and offset, the TLB is searched, then the page table; a page fault brings the page
 * in from disk (evicting the least recently used page, writing it back first if it is dirty).
 * Tiny machine: 16-bit virtual addresses, 4 KB pages (16 pages), 4 page frames of physical memory
 * (14-bit physical addresses) and a 2-entry TLB, so that every case appears within ten accesses.
 * Model: EL.archKit.VM.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.archKit;
  const K = EL.blocksKit;
  const INIT = { frames: 4, tlbSize: 2, resident: [[0, 1], [2, 3], [5, 0]], dirty: [5], tlb: [0] };
  const STREAM = [[0x0124, 0], [0x2a7c, 0], [0x5010, 1], [0x0128, 0], [0x9f00, 0], [0x9f04, 1], [0xc300, 0], [0x2a80, 0], [0x0130, 0], [0x5014, 0]].map(([va, w]) => ({ va, write: !!w }));
  A.VM_INIT = INIT;
  A.VM_STREAM = STREAM;
  const DUR = { split: 0.9, tlb: 1.0, pt: 1.1, fault: 2.4, pa: 1.2 };
  const h4 = (n) => '0x' + A.hex(n, 4);

  EL.sim('virtual-memory', {
    title: 'Virtual memory: TLB, page table and page faults',
    kind: 'animation',
    category: 'digital',
    subcategory: 'memory',
    description: 'Watch virtual addresses being translated: split into page number and offset, look in the TLB, then in the page table, and on a page fault fetch the page from disk — evicting the least recently used page and writing it back if it is dirty.',
    howto:
      '* A **virtual address** (16 bits) = page number (top hex digit, 16 pages of 4 KB) + offset (low 12 bits). Only 4 page frames of physical memory exist, so at most 4 pages are in memory at once.\n' +
      '* The **TLB** (2 entries here; real ones have dozens to thousands) remembers recent translations. On a **TLB miss** the **page table** in memory is read. If its entry is not valid, the page is on disk: a **page fault**. The operating system picks a frame (a free one, else the least recently used page, written back to disk first if it is **dirty**), loads the page and updates the page table.\n' +
      '* The **physical address** = frame number + the unchanged offset.\n' +
      '* Step one phase at a time with the step button, or type a virtual address of your own (hex) and press **Translate**.',
    defaults: {},
    create(root, params, ctx) {
      let V = A.VM(INIT);
      let stream = STREAM.slice();
      let pos = 0; // next access to start
      let anim = null; // {r, before, phases, phase, u}
      let lastR = null;
      let pauseU = 0;
      let extra = 0; // accesses typed by the learner
      const say = K.narrator(ctx);
      const snap = () => ({ pt: V.pt.map((p) => Object.assign({}, p)), frameOf: V.frameOf.slice(), tlb: V.tlb.map((t) => Object.assign({}, t)) });

      function reset() {
        V = A.VM(INIT);
        stream = STREAM.slice();
        pos = 0;
        anim = null;
        lastR = null;
        pauseU = 0;
        extra = 0;
      }
      function start() {
        if (pos >= stream.length) return false;
        const a = stream[pos];
        const before = snap();
        const r = V.access(a.va, a.write);
        const phases = ['split', 'tlb'];
        if (!r.tlbHit) phases.push('pt');
        if (r.fault) phases.push('fault');
        phases.push('pa');
        anim = { r, before, phases, phase: 0, u: 0 };
        return true;
      }
      function finish() {
        if (!anim) return;
        lastR = anim.r;
        anim = null;
        pos++;
      }
      const ph = () => (anim ? anim.phases[anim.phase] : null);
      const narrowFor = (W) => W < 700;
      const c = K.canvas(ctx, root, (W) => (narrowFor(W) ? 560 : 430));
      const g = c.g;

      function cell(x, y, w, h, txt, col, o = {}) {
        A.box(g, x, y, w, h, col, { r: 4, lw: o.lw || 1.1, alpha: o.alpha != null ? o.alpha : 0.12 });
        A.text(g, txt, x + w / 2, y + h / 2, { size: o.size || 13, mono: true, bold: true, align: 'center', color: o.color });
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W;
        const nar = narrowFor(W);
        const pad = nar ? 8 : 14;
        const colV = T.analog, colO = T.field, colF = T.good;
        const P = ph();
        const r = anim ? anim.r : lastR;
        const a = anim ? stream[pos] : pos < stream.length ? stream[pos] : null;
        const va = anim ? r.va : a ? a.va : lastR ? lastR.va : 0;
        const vpn = va >>> 12, off = va & 0xfff;
        // which state to show: before the access until the phase that changes it
        const idx = anim ? anim.phase : 99;
        const pIdx = (name) => (anim ? anim.phases.indexOf(name) : -1);
        const still = !loopRef.running;
        const ptAfter = !anim || (pIdx('fault') >= 0 ? idx > pIdx('fault') || (idx === pIdx('fault') && (still || anim.u > DUR.fault * 0.7)) : true);
        const tlbAfter = !anim || idx >= pIdx('pa');
        const pt = ptAfter ? V.pt : anim.before.pt;
        const frameOf = ptAfter ? V.frameOf : anim.before.frameOf;
        const tlb = tlbAfter ? V.tlb : anim.before.tlb;
        // ---------- virtual and physical address
        const head = anim ? 'Access ' + (pos + 1) + ' of ' + stream.length + (a && a.write ? ' (write)' : ' (read)') : a ? 'Next: access ' + (pos + 1) + ' of ' + stream.length : 'All accesses done';
        A.text(g, head, pad, 12, { size: 12, bold: true, color: T.muted });
        const cw = nar ? 30 : 34, chh = 30;
        const vx = pad, vy = 34;
        A.text(g, 'Virtual address', vx, vy - 2 + chh + 12, { size: 10.5, color: T.muted });
        const hexs = A.hex(va, 4);
        for (let i = 0; i < 4; i++) cell(vx + i * (cw + 2), vy, cw, chh, hexs[i], i === 0 ? colV : colO, { alpha: P === 'split' ? 0.3 : 0.14 });
        A.text(g, 'page ' + A.hex(vpn, 1), vx + cw / 2, vy - 8, { size: 10, bold: true, color: colV, align: 'center' });
        A.text(g, 'offset', vx + cw + 2 + (3 * (cw + 2)) / 2, vy - 8, { size: 10, bold: true, color: colO, align: 'center' });
        const showPA = !anim || P === 'pa';
        const pxA = nar ? vx + 4 * (cw + 2) + 40 : vx + 4 * (cw + 2) + 90;
        if (r && showPA) {
          EL.draw.arrow(g, vx + 4 * (cw + 2) + 6, vy + chh / 2, pxA - 8, vy + chh / 2, { color: T.muted, width: 1.4, head: 7 });
          const ps = A.hex(r.pa, 4);
          for (let i = 0; i < 4; i++) cell(pxA + i * (cw + 2), vy, cw, chh, ps[i], i === 0 ? colF : colO, { alpha: P === 'pa' ? 0.3 : 0.14 });
          A.text(g, 'Physical address', pxA, vy - 2 + chh + 12, { size: 10.5, color: T.muted });
          A.text(g, 'frame ' + r.frame, pxA + cw / 2, vy - 8, { size: 10, bold: true, color: colF, align: 'center' });
        }
        // time for this access
        if (r && (!anim || P === 'pa')) {
          const tt = r.fault ? (r.victim && r.victim.dirty ? '≈ 200 µs (write back + read page from SSD)' : '≈ 100 µs (read the page from SSD)') : r.tlbHit ? '≈ 1 ns translation + memory access' : '≈ 50 ns extra for the page-table read';
          if (!nar) A.text(g, 'Translation cost: ' + tt, pxA + 4 * (cw + 2) + 20, vy + chh / 2, { size: 11, bold: true, color: r.fault ? T.bad : r.tlbHit ? T.good : T.warn });
          else A.fitText(g, tt, pad, vy + chh + 32, W - 2 * pad, { size: 10.5, bold: true, color: r.fault ? T.bad : r.tlbHit ? T.good : T.warn });
        }
        // ---------- layout of the four tables
        let L;
        if (nar) {
          const half = (W - 2 * pad - 10) / 2;
          L = { tlb: { x: pad, y: 128, w: half }, disk: { x: pad + half + 10, y: 128, w: half }, pt: { x: pad, y: 222, w: half }, mem: { x: pad + half + 10, y: 222, w: half }, rowPT: 18, rowF: 52 };
        } else {
          // From 930 px of room the four columns have their full size; below that (a lesson column, a 1024 px window)
          // the columns and the gaps shrink together, so that the disk stays inside the canvas.
          const x0 = pad, avail = W - 2 * pad;
          const t = Math.max(0, Math.min(1, (avail - 672) / (930 - 672)));
          const mix = (a, b) => Math.round(a + (b - a) * t);
          const wT = mix(140, 170), wP = mix(150, 210), wM = mix(170, 200);
          const wD = avail >= 930 ? Math.min(220, avail - 810) : mix(110, 120);
          const xP = x0 + wT + mix(12, 40), xM = xP + wP + mix(12, 50);
          const xD = avail >= 930 ? x0 + 810 : x0 + avail - wD;
          L = { tlb: { x: x0, y: 112, w: wT }, pt: { x: xP, y: 112, w: wP }, mem: { x: xM, y: 112, w: wM }, disk: { x: xD, y: 112, w: wD }, rowPT: 17, rowF: 56 };
        }
        // TLB
        const tl = L.tlb;
        A.text(g, 'TLB (' + V.tlbSize + ' entries)', tl.x, tl.y, { size: 11.5, bold: true, color: P === 'tlb' ? T.accent : T.ink });
        A.text(g, 'page → frame', tl.x, tl.y + 16, { size: 10, color: T.muted });
        for (let i = 0; i < V.tlbSize; i++) {
          const e = tlb[i];
          const y = tl.y + 26 + i * 26;
          const hit = P === 'tlb' && anim.r.tlbHit && e && e.vpn === anim.r.vpn;
          const neu = P === 'pa' && !anim.r.tlbHit && e && e.vpn === anim.r.vpn;
          const col = hit ? T.good : neu ? T.warn : P === 'tlb' ? T.accent : T.line;
          A.box(g, tl.x, y, tl.w, 22, col, { r: 4, lw: hit || neu ? 2 : 1, alpha: hit || neu ? 0.25 : 0.05 });
          A.text(g, e ? 'page ' + A.hex(e.vpn, 1) + ' → frame ' + e.frame : '(empty)', tl.x + 8, y + 11, { size: 11, mono: true, bold: !!e, color: e ? T.ink : T.muted });
        }
        if (P === 'tlb') A.text(g, anim.r.tlbHit ? 'TLB hit' : 'TLB miss', tl.x + tl.w, tl.y, { size: 11.5, bold: true, color: anim.r.tlbHit ? T.good : T.bad, align: 'right' });
        // page table
        const pl = L.pt;
        A.text(g, 'Page table (in memory)', pl.x, pl.y, { size: 11.5, bold: true, color: P === 'pt' ? T.accent : T.ink });
        const cx = nar ? [0, 34, 56, 92] : [0, 44, 74, 130];
        ['page', 'V', 'frame', 'D'].forEach((s, i) => A.text(g, s, pl.x + cx[i] + 4, pl.y + 16, { size: 10, color: T.muted }));
        for (let i = 0; i < 16; i++) {
          const e = pt[i];
          const y = pl.y + 24 + i * L.rowPT;
          const isV = anim && i === anim.r.vpn && (P === 'pt' || P === 'fault');
          if (isV) {
            g.fillStyle = A.rgba(P === 'fault' || !e.valid ? T.bad : T.good, T.dark ? 0.3 : 0.18);
            g.fillRect(pl.x, y, pl.w, L.rowPT);
          } else if (anim && i === anim.r.vpn && P !== 'split') {
            g.fillStyle = A.rgba(colV, 0.1);
            g.fillRect(pl.x, y, pl.w, L.rowPT);
          }
          const yy = y + L.rowPT / 2;
          A.text(g, A.hex(i, 1), pl.x + cx[0] + 8, yy, { size: 10.5, mono: true, bold: true, color: colV });
          A.text(g, e.valid ? '1' : '0', pl.x + cx[1] + 4, yy, { size: 10.5, mono: true, color: e.valid ? T.ink : T.muted });
          A.text(g, e.valid ? String(e.frame) : (nar ? 'disk' : 'on disk'), pl.x + cx[2] + 4, yy, { size: 10.5, mono: e.valid, color: e.valid ? colF : T.muted, bold: e.valid });
          A.text(g, e.dirty ? '1' : '0', pl.x + cx[3] + 4, yy, { size: 10.5, mono: true, color: e.dirty ? T.bad : T.muted, bold: e.dirty });
        }
        g.strokeStyle = T.line;
        g.strokeRect(pl.x + 0.5, pl.y + 24.5, pl.w - 1, 16 * L.rowPT);
        if (P === 'pt') A.text(g, anim.r.ptValid ? 'valid' : 'not valid: page fault!', pl.x + pl.w, pl.y, { size: 11, bold: true, color: anim.r.ptValid ? T.good : T.bad, align: 'right' });
        // physical memory
        const ml = L.mem;
        A.text(g, 'Physical memory', ml.x, ml.y, { size: 11.5, bold: true, color: P === 'fault' ? T.accent : T.ink });
        A.text(g, V.frames + ' frames × 4 KB', ml.x, ml.y + 16, { size: 10, color: T.muted });
        const frameY = (f) => ml.y + 26 + f * (L.rowF + 6);
        for (let f = 0; f < V.frames; f++) {
          const y = frameY(f);
          const who = frameOf[f];
          const target = anim && (P === 'fault' || P === 'pa') && f === anim.r.frame;
          const isVict = anim && P === 'fault' && anim.r.victim && anim.r.victim.frame === f && !ptAfter;
          if (anim && P === 'fault' && still && anim.r.victim && anim.r.victim.frame === f) A.text(g, 'was page ' + A.hex(anim.r.victim.vpn, 1), ml.x + ml.w - 6, y + L.rowF - 16, { size: 10, color: T.bad, align: 'right' });
          const col = isVict ? T.bad : target ? (P === 'pa' ? T.good : T.warn) : T.line;
          A.box(g, ml.x, y, ml.w, L.rowF, col, { r: 5, lw: target || isVict ? 2 : 1, alpha: who == null ? 0.02 : target ? 0.22 : 0.08 });
          A.text(g, 'frame ' + f, ml.x + 8, y + 13, { size: 10, color: T.muted });
          A.text(g, A.hex(f << 12, 4) + '–' + A.hex((f << 12) + 0xfff, 4), ml.x + ml.w - 6, y + 13, { size: 9.5, mono: true, color: T.muted, align: 'right' });
          A.text(g, who == null ? 'free' : 'page ' + A.hex(who, 1) + (pt[who] && pt[who].dirty ? ' (dirty)' : ''), ml.x + 8, y + L.rowF - 16, { size: 12, bold: who != null, color: who == null ? T.muted : T.ink });
        }
        // disk
        const dl = L.disk;
        A.text(g, 'Disk (SSD / hard disk)', dl.x, dl.y, { size: 11.5, bold: true, color: P === 'fault' ? T.accent : T.ink });
        const dy = dl.y + 22, dh = nar ? 54 : 90;
        g.save();
        g.strokeStyle = T.muted;
        g.fillStyle = A.rgba(T.muted, 0.12);
        g.lineWidth = 1.3;
        const ew = dl.w, eh = 12;
        g.beginPath();
        g.ellipse(dl.x + ew / 2, dy + eh / 2, ew / 2, eh / 2, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(dl.x, dy + eh / 2);
        g.lineTo(dl.x, dy + dh);
        g.ellipse(dl.x + ew / 2, dy + dh, ew / 2, eh / 2, 0, Math.PI, 0, true);
        g.lineTo(dl.x + ew, dy + eh / 2);
        g.fill();
        g.stroke();
        g.restore();
        if (nar && P === 'fault') {
          const rr = anim.r;
          if (rr.victim && rr.victim.dirty) A.text(g, '← page ' + A.hex(rr.victim.vpn, 1) + ' (write back)', dl.x + ew / 2, dy + dh / 2 + 2, { size: 10, bold: true, color: T.bad, align: 'center' });
          A.text(g, '→ page ' + A.hex(rr.vpn, 1) + ' to frame ' + rr.frame, dl.x + ew / 2, dy + dh / 2 + 16, { size: 10, bold: true, color: T.warn, align: 'center' });
        } else {
          A.text(g, 'every page has', dl.x + ew / 2, dy + dh / 2 + 2, { size: 10.5, color: T.muted, align: 'center' });
          A.text(g, 'a copy here', dl.x + ew / 2, dy + dh / 2 + 16, { size: 10.5, color: T.muted, align: 'center' });
        }
        if (!nar) A.text(g, 'disk writes so far: ' + V.stats.writeBacks, dl.x, dy + dh + 24, { size: 10.5, color: T.muted });
        // fault animation: write back the victim, then bring the page in
        if (P === 'fault' && !nar) {
          const u = anim.u / DUR.fault;
          const rr = anim.r;
          const fy = frameY(rr.frame) + L.rowF / 2;
          const dx = dl.x, dyy = dy + dh / 2;
          const mx = ml.x + ml.w, my = fy;
          // paused (stepping): show the whole story at once, both arrows complete
          const wbDirty = rr.victim && rr.victim.dirty;
          const off = 10; // keep the two arrows apart
          if (wbDirty && (still || u < 0.45)) {
            const k = still ? 1 : Math.min(1, u / 0.4);
            EL.draw.arrow(g, mx, my - off, mx + (dx - mx) * k, my - off + (dyy - off - my + off) * k, { color: T.bad, width: 2.4, head: 9, dash: still ? [6, 4] : null });
            A.text(g, 'write back page ' + A.hex(rr.victim.vpn, 1), (mx + dx) / 2, (my + dyy) / 2 - off - 12, { size: 10.5, bold: true, color: T.bad, align: 'center', bg: A.rgba(T.simBg, 0.85) });
          }
          const k0 = wbDirty ? 0.45 : 0.15;
          const k = still ? 1 : Math.max(0, Math.min(1, (u - k0) / 0.45));
          if (k > 0) {
            EL.draw.arrow(g, dx, dyy + off, dx + (mx - dx) * k, dyy + off + (my - dyy) * k, { color: T.warn, width: 2.4, head: 9 });
            A.text(g, 'load page ' + A.hex(rr.vpn, 1), (mx + dx) / 2, (my + dyy) / 2 + off + 14, { size: 10.5, bold: true, color: T.warn, align: 'center', bg: A.rgba(T.simBg, 0.85) });
          }
        }
      }

      function narrate() {
        if (!anim) {
          if (pos >= stream.length) {
            const S = V.stats;
            return say('Done: ' + S.accesses + ' accesses, **' + S.tlbHits + ' TLB hits**, ' + S.faults + ' page faults, ' + S.writeBacks + ' dirty pages written back. A real TLB is much bigger, so most accesses hit it, and page faults must be rare: even from an SSD each one costs as much time as thousands of memory accesses, and from a hard disk a hundred thousand.');
          }
          return say('Next: ' + (stream[pos].write ? 'write to' : 'read from') + ' virtual address **' + h4(stream[pos].va) + '**. Press play or step.');
        }
        const r = anim.r;
        const P = ph();
        if (P === 'split') return say('Virtual address **' + h4(r.va) + '**: the top 4 bits are the **page number** (' + A.hex(r.vpn, 1) + '), the low 12 bits the **offset** inside the 4 KB page (0x' + A.hex(r.off, 3) + '). Only the page number is translated.');
        if (P === 'tlb') return say(r.tlbHit ? '**TLB hit:** the TLB already holds page ' + A.hex(r.vpn, 1) + ' → frame ' + r.frame + '. No page-table read is needed — the translation costs about 1 ns.' : '**TLB miss:** page ' + A.hex(r.vpn, 1) + ' is not in the TLB, so the hardware (or the OS) must read the page table in main memory — one extra memory access.');
        if (P === 'pt') return say(r.ptValid ? 'Page-table entry ' + A.hex(r.vpn, 1) + ' is **valid**: the page is in frame ' + r.frame + '.' : 'Page-table entry ' + A.hex(r.vpn, 1) + ' is **not valid**: the page is not in memory. **Page fault** — the CPU traps to the operating system.');
        if (P === 'fault') {
          let s = '**Page fault.** ';
          if (r.freeFrame) s += 'Frame ' + r.frame + ' is free, so the OS reads page ' + A.hex(r.vpn, 1) + ' from disk into it';
          else s += 'No frame is free. The least recently used page is page ' + A.hex(r.victim.vpn, 1) + ' in frame ' + r.frame + (r.victim.dirty ? '; it is **dirty** (written since it was loaded), so it is first **written back** to disk. Then' : '; it is clean (the copy on disk is still correct), so it is simply dropped and') + ' page ' + A.hex(r.vpn, 1) + ' is read from disk into frame ' + r.frame;
          s += ', marks the entry valid and lets the program retry the access. While the disk works (≈ 0.1 ms on an SSD, ≈ 10 ms on a hard disk), the OS runs another program.';
          return say(s);
        }
        return say('Physical address = frame ' + r.frame + ' followed by the same offset: **' + h4(r.va) + ' → ' + h4(r.pa) + '**.' + (!r.tlbHit ? ' The translation is now kept in the TLB' + (r.tlbEvict != null ? ' (replacing page ' + A.hex(r.tlbEvict, 1) + ', the least recently used entry).' : '.') : '') + (r.write ? ' It is a write, so the page is marked **dirty**.' : ''));
      }

      const roT = ctx.readout('TLB hits / misses');
      const roF = ctx.readout('Page faults', { color: 'var(--accent)' });
      const roW = ctx.readout('Pages written back');
      const loopRef = { running: false };
      const loop = ctx.loop((dt) => {
        loopRef.running = loop.running;
        if (dt > 0) {
          if (loop.running) {
            if (!anim) {
              if (pos >= stream.length) {
                pauseU += dt;
                if (pauseU > 4) {
                  reset();
                }
              } else start();
            } else {
              anim.u += dt;
              if (anim.u >= DUR[ph()]) {
                anim.u = 0;
                anim.phase++;
                if (anim.phase >= anim.phases.length) finish();
              }
            }
          } else if (!anim) start();
          else {
            anim.u = 0;
            anim.phase++;
            if (anim.phase >= anim.phases.length) finish();
          }
        }
        draw();
        narrate();
        const S = V.stats;
        roT.set(S.tlbHits + ' / ' + S.tlbMisses);
        roF.set(String(S.faults));
        roW.set(String(S.writeBacks));
        ctx.emit(state());
      }, { autoplay: true });
      ctx.playbar(loop, { reset: () => reset(), stepDt: 1 });
      const gT = ctx.group('Translate your own address');
      const ti = A.textInput(gT, 'Virtual address (hex)', { value: '7123', placeholder: 'e.g. 3A7C', aria: 'Virtual address in hex', width: 110 });
      const tgW = ctx.toggle({ label: 'Write', value: false, group: gT, onChange: () => {} });
      ctx.button('Translate', () => typed(), 'small primary', null, gT);
      ti.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') typed();
      });
      function typed() {
        const p = A.parseAddresses(ti.input.value, 16);
        if (!p.list.length) {
          say('Type a 16-bit virtual address in hex, from 0000 to FFFF (for example 3A7C).');
          return;
        }
        addAccess(p.list[0].addr, tgW.input.checked || p.list[0].write);
        loop.play();
      }
      function addAccess(va, write) {
        if (anim) finish();
        stream.splice(pos, 0, { va, write: !!write });
        extra++;
        pauseU = 0;
      }
      ctx.onSettings(() => loop.redraw());
      function state() {
        const r = anim ? anim.r : lastR;
        const S = V.stats;
        return {
          pos, total: stream.length, phase: ph(), animating: !!anim,
          va: r ? r.va : null, vpn: r ? r.vpn : null, offset: r ? r.off : null, tlbHit: r ? r.tlbHit : null, fault: r ? r.fault : null,
          frame: r ? r.frame : null, pa: r ? r.pa : null, victim: r && r.victim ? r.victim.vpn : null, victimDirty: r && r.victim ? r.victim.dirty : null,
          tlb: V.tlb.map((e) => e.vpn), resident: V.frameOf.slice(), dirtyPages: V.pt.filter((p) => p.valid && p.dirty).map((p) => p.vpn),
          accesses: S.accesses, tlbHits: S.tlbHits, tlbMisses: S.tlbMisses, faults: S.faults, writeBacks: S.writeBacks, done: !anim && pos >= stream.length,
        };
      }
      return {
        state,
        set(p) {
          loop.pause();
          if (p.reset) reset();
          if (p.va != null) {
            addAccess(Number(p.va) & 0xffff, !!p.write);
            start();
            finish();
          }
          if (p.steps) {
            if (anim) finish();
            for (let i = 0; i < p.steps && pos < stream.length; i++) { start(); finish(); }
          }
          if (p.run) { if (anim) finish(); while (pos < stream.length) { start(); finish(); } }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
