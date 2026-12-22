/* Digital → Memory — lesson: Cache and virtual memory.
 * Numbers for the cache and virtual-memory examples come from EL.archKit.Cache / EL.archKit.VM, the
 * models behind the cache-sim and virtual-memory sims (checked in the scratch scripts). */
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

  /* ---------- the hierarchy as a pyramid */
  const LEVELS = [
    ['registers', 'about 1 KB', '< 1 ns', ANA],
    ['L1 cache (SRAM)', '32–64 KB', '≈ 1 ns', WARN],
    ['L2 / L3 cache (SRAM)', '256 KB–32 MB', '3–15 ns', GOOD],
    ['main memory (DRAM)', '8–64 GB', '50–100 ns', ACC],
    ['SSD / hard disk', '0.5–4 TB', '0.1–10 ms', FIELD],
  ];
  function pyramidFig(nar) {
    const label = 'The memory hierarchy as a pyramid. From the top: registers, about 1 KB, under a nanosecond; L1 cache, 32 to 64 KB, about 1 ns; L2 and L3 caches, 256 KB to 32 MB, 3 to 15 ns; main memory, 8 to 64 GB, 50 to 100 ns; SSD or hard disk, terabytes, 0.1 to 10 ms. Upward the levels are faster, smaller and more expensive per bit.';
    const W = nar ? 340 : 680, bh = nar ? 48 : 46, top = 14;
    const H = top + LEVELS.length * bh + (nar ? 14 : 12);
    const cx = nar ? 198 : 320, w0 = nar ? 96 : 110, w1 = nar ? 264 : 400;
    let s = S.open(W, H, label);
    LEVELS.forEach(([name, size, t, col], i) => {
      const y = top + i * bh;
      const a = w0 + ((w1 - w0) * i) / LEVELS.length, b = w0 + ((w1 - w0) * (i + 1)) / LEVELS.length;
      s += S.poly([[cx - a / 2, y], [cx + a / 2, y], [cx + b / 2, y + bh - 3], [cx - b / 2, y + bh - 3]], { fill: col, fillOpacity: 0.16, color: col, width: 1.5 });
      if (nar) {
        s += S.text(cx, y + 19, name, { anchor: 'middle', size: 10.5, weight: 700 });
        s += S.text(cx, y + 34, size + ' · ' + t, { anchor: 'middle', size: 9.5, color: MUT });
      } else {
        s += S.text(cx, y + bh / 2 + 3, name, { anchor: 'middle', size: 12, weight: 700 });
        s += S.text(548, y + bh / 2 - 3, size, { size: 11.5, weight: 600 });
        s += S.text(548, y + bh / 2 + 12, t, { size: 11, color: MUT });
        s += S.line(cx + b / 2 + 6, y + bh / 2, 540, y + bh / 2, { color: MUT, width: 0.8, dash: '2 3' });
      }
    });
    const x = nar ? 14 : 24, y0 = top + 4, y1 = top + LEVELS.length * bh - 6;
    s += S.arrow(x, y1, x, y0, { color: MUT, width: 1.5, head: 7 });
    if (nar) {
      s += S.text(x + 6, y0 + 10, 'faster,', { size: 9.5, color: MUT });
      s += S.text(x + 6, y0 + 22, 'costlier', { size: 9.5, color: MUT });
      s += S.text(x + 6, y1 - 14, 'larger,', { size: 9.5, color: MUT });
      s += S.text(x + 6, y1 - 2, 'cheaper', { size: 9.5, color: MUT });
    } else {
      s += S.text(x + 8, y0 + 12, 'faster, smaller,', { size: 10.5, color: MUT });
      s += S.text(x + 8, y0 + 26, 'costlier per bit', { size: 10.5, color: MUT });
      s += S.text(x + 8, y1 - 16, 'larger, slower,', { size: 10.5, color: MUT });
      s += S.text(x + 8, y1 - 2, 'cheaper per bit', { size: 10.5, color: MUT });
      s += S.text(548, top - 2, 'typical size · access time', { size: 10, color: MUT });
    }
    return s + S.close();
  }

  /* ---------- where may memory block 13 go in an 8-line cache? */
  function placementFig(nar) {
    const label = 'Where memory block 13 may be placed in a cache of eight lines. Direct-mapped: only line 5, because 13 mod 8 = 5. Two-way set-associative with four sets: either line of set 1, because 13 mod 4 = 1. Fully associative: any of the eight lines.';
    const W = nar ? 340 : 680, rh = nar ? 19 : 22, pw = nar ? 104 : 200, gap = nar ? 14 : 30, x0 = nar ? 4 : 14, yT = nar ? 46 : 44;
    const H = yT + 8 * rh + (nar ? 20 : 26);
    let s = S.open(W, H, label);
    const panels = [
      { t1: 'direct-mapped', t2: nar ? '13 mod 8 = line 5' : 'block 13 → line 13 mod 8 = 5', ways: 1, ok: (set) => set === 5 },
      { t1: '2-way set-assoc.', t2: nar ? '13 mod 4 = set 1' : 'block 13 → set 13 mod 4 = 1', ways: 2, ok: (set) => set === 1 },
      { t1: 'fully associative', t2: nar ? 'any line' : 'block 13 → any line', ways: 8, ok: () => true },
    ];
    panels.forEach((p, k) => {
      const x = x0 + k * (pw + gap);
      s += S.text(x, 16, p.t1, { size: nar ? 10 : 12, weight: 700 });
      s += S.text(x, nar ? 31 : 32, p.t2, { size: nar ? 9 : 10.5, color: GOOD, weight: 600 });
      const sets = 8 / p.ways;
      const lw = (pw - (nar ? 26 : 50)) / p.ways;
      // draw 8 lines arranged as sets × ways
      const setH = (8 * rh) / sets;
      for (let set = 0; set < sets; set++) {
        const y = yT + set * setH;
        if (sets > 1) s += S.text(x + (nar ? 20 : 40), y + setH / 2 + 4, (nar ? '' : p.ways === 1 ? 'line ' : 'set ') + set, { size: nar ? 8.5 : 10, color: MUT, anchor: 'end', mono: true });
        for (let w = 0; w < p.ways && sets > 1; w++) {
          const lx = x + (nar ? 24 : 48) + w * lw;
          const on = p.ok(set);
          s += S.rect(lx, y + 1.5, lw - 3, setH - 3, { fill: on ? GOOD : PANEL, fillOpacity: on ? 0.22 : 1, color: on ? GOOD : MUT, width: on ? 1.6 : 1, rx: 3 });
        }
      }
      if (sets === 1) {
        // fully associative: one set of eight lines, drawn as a column
        for (let i = 0; i < 8; i++) {
          const y = yT + i * rh;
          s += S.rect(x + (nar ? 24 : 48), y + 1.5, pw - (nar ? 26 : 50) - 3, rh - 3, { fill: GOOD, fillOpacity: 0.14, color: GOOD, width: 1.2, rx: 3 });
        }
        s += S.text(x + (nar ? 20 : 40), yT + 4 * rh + 4, nar ? '0' : 'set 0', { size: nar ? 8.5 : 10, color: MUT, anchor: 'end', mono: true });
      }
      if (p.ways === 2 && !nar) {
        s += S.text(x + 48 + lw / 2 - 1.5, yT + 8 * rh + 16, 'way 0', { anchor: 'middle', size: 9.5, color: MUT });
        s += S.text(x + 48 + lw * 1.5 - 1.5, yT + 8 * rh + 16, 'way 1', { anchor: 'middle', size: 9.5, color: MUT });
      }
    });
    return s + S.close();
  }

  /* ---------- a 4-way set-associative lookup */
  function lookupFig(nar) {
    const label = 'Looking up a 32-bit address in a 32 KB, 4-way set-associative cache with 64-byte blocks. The address splits into a 19-bit tag, a 7-bit index and a 6-bit offset. The index selects one of 128 sets; the four tags stored in that set are compared with the address tag at the same time by four comparators. If one matches and its valid bit is 1, it is a hit and that way’s block supplies the data; the offset picks the byte within the block.';
    const W = nar ? 340 : 680, H = nar ? 330 : 326;
    let s = S.open(W, H, label);
    // the address
    const ax = nar ? 40 : 170, aw = nar ? 280 : 360, ay = 26, ah = 30;
    const fw = [aw * 0.52, aw * 0.26, aw * 0.22];
    const names = nar ? [['tag', '19'], ['index', '7'], ['offset', '6']] : [['tag', '19 bits'], ['index', '7'], ['offset', '6']];
    const cols = [ACC, WARN, GOOD];
    let fx = ax;
    const fmid = [];
    names.forEach(([n, b], i) => {
      s += S.rect(fx, ay, fw[i], ah, { fill: cols[i], fillOpacity: 0.16, color: cols[i], width: 1.6, rx: 2 });
      s += S.text(fx + fw[i] / 2, ay + 19, n + ' (' + b + ')', { anchor: 'middle', size: nar ? 10 : 11.5, weight: 700 });
      fmid.push(fx + fw[i] / 2);
      fx += fw[i];
    });
    s += S.text(ax - 6, ay + 19, nar ? '' : '32-bit address', { size: 10.5, color: MUT, anchor: 'end' });
    // four ways
    const wx0 = nar ? 56 : 120, ww = nar ? 64 : 120, wg = nar ? 6 : 16, wy = nar ? 104 : 110, rows = 5, rh = nar ? 18 : 20;
    const hot = 2; // the row standing for set 47
    const setNames = ['0', '1', '47', '', '127'];
    const cy = wy + rows * rh + (nar ? 40 : 44);
    const xr = W - (nar ? 6 : 16);
    const cOff = nar ? 11 : 14; // comparators sit under the right part of each way
    // tag path: over the top, down the right side, along the comparators
    s += S.path('M' + fmid[0] + ',' + ay + ' L' + fmid[0] + ',14 L' + xr + ',14 L' + xr + ',' + cy + ' L' + (wx0 + ww - cOff) + ',' + cy, { color: ACC, width: 1.5, dash: '5 3' });
    s += S.text(xr - 4, 10, nar ? 'tag to every comparator' : 'the address tag goes to all four comparators', { size: nar ? 9 : 10, color: ACC, weight: 600, anchor: 'end' });
    for (let w = 0; w < 4; w++) {
      const x = wx0 + w * (ww + wg);
      s += S.text(x + ww / 2, wy - 6, 'way ' + w, { anchor: 'middle', size: nar ? 9.5 : 10.5, weight: 700, color: MUT });
      s += S.rect(x, wy, ww, rows * rh, { fill: PANEL, color: INK, width: 1.2, rx: 3 });
      for (let r = 0; r < rows; r++) {
        const y = wy + r * rh;
        if (r) s += S.line(x, y, x + ww, y, { color: MUT, width: 0.6 });
        if (r === hot) s += S.rect(x + 1, y + 1, ww - 2, rh - 2, { fill: WARN, fillOpacity: 0.18, color: WARN, width: 1.2, rx: 2 });
        const txt = r === 3 ? '⋮' : nar ? 'V tag' : 'V | tag | 64 B';
        s += S.text(x + ww / 2, y + rh / 2 + 4, txt, { anchor: 'middle', size: nar ? 8.5 : 9.5, color: r === hot ? INK : MUT, mono: true });
      }
      const cx = x + ww - cOff; // down the right edge of the way, clear of the row labels
      s += S.arrow(cx, wy + (hot + 1) * rh, cx, cy - 12, { color: WARN, width: 1.3, head: 5 });
      s += S.circle(cx, cy, 11, { fill: PANEL, color: INK, width: 1.4 });
      s += S.text(cx, cy + 4.5, '=', { anchor: 'middle', size: 13, weight: 700 });
      s += S.line(cx, cy + 11, cx, cy + 28, { color: INK, width: 1.2 });
    }
    for (let r = 0; r < rows; r++) if (setNames[r]) s += S.text(wx0 - 5, wy + r * rh + rh / 2 + 4, (nar ? '' : 'set ') + setNames[r], { anchor: 'end', size: nar ? 8.5 : 9.5, color: r === hot ? WARN : MUT, mono: true, weight: r === hot ? 700 : 500 });
    if (nar) s += S.text(wx0 - 5, wy - 6, 'set', { anchor: 'end', size: 9, color: MUT, weight: 700 });
    // index → set 47
    const yHot = wy + hot * rh + rh / 2;
    const xl = nar ? 8 : 20, yI = nar ? 74 : 80;
    s += S.path('M' + fmid[1] + ',' + (ay + ah) + ' L' + fmid[1] + ',' + yI + ' L' + xl + ',' + yI + ' L' + xl + ',' + yHot, { color: WARN, width: 1.5 });
    s += S.arrow(xl, yHot, wx0 - (nar ? 24 : 50), yHot, { color: WARN, width: 1.5, head: 5 });
    s += S.text(fmid[1] - 6, yI - 5, nar ? 'index: set 47' : 'the index selects set 47 in every way', { size: nar ? 9 : 10, color: WARN, weight: 600, anchor: 'end' });
    // OR → hit
    const yo = cy + 28;
    const xL = wx0 + ww - cOff, xR = wx0 + 3 * (ww + wg) + ww - cOff;
    s += S.line(xL, yo, xR, yo, { color: INK, width: 1.2 });
    s += S.arrow((xL + xR) / 2, yo, (xL + xR) / 2, yo + 13, { color: INK, width: 1.2, head: 5 });
    const gx = wx0 + (4 * ww + 3 * wg) / 2; // the result box stays centered under the ways
    const bw = nar ? 250 : 330;
    s += S.rect(gx - bw / 2, yo + 14, bw, 26, { fill: GOOD, fillOpacity: 0.14, color: GOOD, width: 1.4, rx: 4 });
    s += S.text(gx, yo + 31, nar ? 'hit = a match with V = 1' : 'hit = a match with V = 1; that way supplies the block', { anchor: 'middle', size: nar ? 9.5 : 10.5, weight: 700 });
    return s + S.close();
  }

  /* ---------- address translation with TLB and page table */
  function translateFig(nar) {
    const label = 'Translating virtual address 2A7C with 4 KB pages. The upper 4 bits, page number 2, are looked up first in the TLB, which only holds page 0, so it misses. The page table entry for page 2 is valid and gives frame 3. The 12-bit offset A7C is copied unchanged, so the physical address is 3A7C. An entry with valid bit 0 would cause a page fault.';
    const W = nar ? 340 : 680, H = nar ? 382 : 292;
    let s = S.open(W, H, label);
    const bar = (x, y, w1, w2, a, b, la, lb, colA) => {
      let t = S.rect(x, y, w1, 40, { fill: colA, fillOpacity: 0.16, color: colA, width: 1.6, rx: 2 });
      t += S.rect(x + w1, y, w2, 40, { fill: GOOD, fillOpacity: 0.14, color: GOOD, width: 1.6, rx: 2 });
      t += S.text(x + w1 / 2, y + 12, la, { anchor: 'middle', size: 8.5, color: MUT });
      t += S.text(x + w1 + w2 / 2, y + 12, lb, { anchor: 'middle', size: 8.5, color: MUT });
      t += S.text(x + w1 / 2, y + 31, a, { anchor: 'middle', size: 13, weight: 700, mono: true });
      t += S.text(x + w1 + w2 / 2, y + 31, b, { anchor: 'middle', size: 13, weight: 700, mono: true });
      return t;
    };
    const rowsPT = [['0', '1', '1'], ['1', '0', '—'], ['2', '1', '3'], ['3', '0', '—'], ['4', '0', '—'], ['5', '1', '0'], ['…', '', '']];
    const table = (x, y, w, hot) => {
      const rh = 20;
      let t = S.text(x, y - 8, 'page table (in memory)', { size: 10.5, weight: 700, color: MUT });
      t += S.rect(x, y, w, rh * (rowsPT.length + 1), { fill: PANEL, color: INK, width: 1.2, rx: 3 });
      ['page', 'V', 'frame'].forEach((h, i) => (t += S.text(x + 10 + i * (w - 20) / 2.6, y + 14, h, { size: 9.5, weight: 700, color: MUT })));
      rowsPT.forEach((r, k) => {
        const yy = y + rh * (k + 1);
        t += S.line(x, yy, x + w, yy, { color: MUT, width: 0.6 });
        if (k === hot) t += S.rect(x + 1, yy + 1, w - 2, rh - 2, { fill: WARN, fillOpacity: 0.18, color: WARN, width: 1.2, rx: 2 });
        r.forEach((c, i) => (t += S.text(x + 10 + i * (w - 20) / 2.6, yy + 14, c, { size: 10.5, mono: true, color: c === '0' && i === 1 ? BAD : INK, weight: k === hot ? 700 : 500 })));
      });
      return t;
    };
    const tlb = (x, y, w) => {
      let t = S.text(x, y - 8, 'TLB (2 entries)', { size: 10.5, weight: 700, color: MUT });
      t += S.rect(x, y, w, 44, { fill: PANEL, color: INK, width: 1.2, rx: 3 });
      t += S.text(x + 10, y + 17, 'page 0 → frame 1', { size: 10, mono: true });
      t += S.line(x, y + 22, x + w, y + 22, { color: MUT, width: 0.6 });
      t += S.text(x + 10, y + 38, '(empty)', { size: 10, mono: true, color: MUT });
      return t;
    };
    if (!nar) {
      s += S.text(20, 18, 'virtual address 0x2A7C', { size: 11, weight: 700 });
      s += bar(20, 26, 50, 110, '2', 'A7C', 'page', 'offset (12 bits)', ACC);
      s += tlb(250, 40, 170);
      s += S.arrow(45, 66, 45, 96, { color: ACC, width: 1.5, head: 6 });
      s += S.path('M45,80 L236,80 L236,62', { color: ACC, width: 1.3, dash: '4 3' });
      s += S.arrow(236, 62, 249, 62, { color: ACC, width: 1.3, head: 5 });
      // three short lines, so that the text stays clear of the dashed "offset copied" line at x = 567
      s += S.text(430, 50, '1 · TLB miss: page 2', { size: 10.5, color: BAD, weight: 600 });
      s += S.text(430, 64, 'is not among the', { size: 10.5, color: BAD, weight: 600 });
      s += S.text(430, 78, 'cached translations', { size: 10.5, color: BAD, weight: 600 });
      s += table(20, 112, 170, 2);
      s += S.text(206, 176, '2 · entry 2: valid, frame 3', { size: 10.5, color: WARN, weight: 600 });
      s += S.text(206, 200, '(and copied into the TLB)', { size: 10, color: MUT });
      s += S.arrow(190, 182, 461, 182, { color: WARN, width: 1.5, head: 6 });
      s += bar(462, 162, 50, 110, '3', 'A7C', 'frame', 'offset: copied', WARN);
      s += S.text(462, 230, 'physical address 0x3A7C', { size: 11, weight: 700 });
      s += S.path('M172,26 L172,8 L567,8 L567,150', { color: GOOD, width: 1.3, dash: '4 3' });
      s += S.arrow(567, 150, 567, 161, { color: GOOD, width: 1.3, head: 5 });
      s += S.text(462, 254, 'Valid bit 0 (pages 1, 3, 4 …): the page', { size: 10.5, color: BAD });
      s += S.text(462, 269, 'is on disk — a page fault, an exception', { size: 10.5, color: BAD });
      s += S.text(462, 284, 'that the operating system handles.', { size: 10.5, color: BAD });
      return s + S.close();
    }
    s += S.text(14, 16, 'virtual address 0x2A7C', { size: 10.5, weight: 700 });
    s += bar(14, 24, 50, 110, '2', 'A7C', 'page', 'offset (12 bits)', ACC);
    s += tlb(190, 34, 140);
    s += S.text(190, 96, '1 · TLB miss', { size: 10, color: BAD, weight: 600 });
    s += S.path('M39,76 L180,76 L180,56', { color: ACC, width: 1.2, dash: '4 3' });
    s += S.arrow(180, 56, 189, 56, { color: ACC, width: 1.2, head: 5 });
    s += S.arrow(39, 64, 39, 114, { color: ACC, width: 1.4, head: 6 });
    s += table(14, 136, 160, 2);
    s += S.arrow(175, 206, 186, 206, { color: WARN, width: 1.3, head: 5 });
    s += S.text(190, 202, '2 · page 2: V = 1,', { size: 10, color: WARN, weight: 600 });
    s += S.text(190, 216, 'frame 3', { size: 10, color: WARN, weight: 600 });
    s += S.text(190, 250, 'V = 0: page fault,', { size: 10, color: BAD });
    s += S.text(190, 264, 'the OS loads the', { size: 10, color: BAD });
    s += S.text(190, 278, 'page from disk', { size: 10, color: BAD });
    s += S.text(14, 318, 'physical address 0x3A7C', { size: 10.5, weight: 700 });
    s += bar(14, 326, 50, 110, '3', 'A7C', 'frame', 'offset: copied', WARN);
    return s + S.close();
  }

  EL.lesson({
    id: 'memory-hierarchy',
    subcategory: 'memory',
    title: 'Cache and virtual memory',
    summary: 'Why a computer stacks small fast memories on top of big slow ones and still feels fast: locality, hits and misses, average access time, direct-mapped and set-associative caches, replacement and write policies — and virtual memory with pages, page tables, page faults and the TLB.',
    level: 'advanced',
    minutes: 60,
    objectives: [
      'Explain the memory hierarchy and why locality of reference makes it work',
      'Calculate hit ratios and the average memory access time of one or two cache levels',
      'Split an address into tag, index and offset for direct-mapped, set-associative and fully associative caches, and trace a sequence of accesses as hits and misses',
      'Compare replacement policies and write-through with write-back caches',
      'Translate a virtual address into a physical one with a page table and a TLB, and describe what happens on a page fault',
    ],
    references: [
      { book: 'mano', where: 'Chapter 12, section 12-1 (memory hierarchy)' },
      { book: 'mano', where: 'Section 12-2 (locality of reference)' },
      { book: 'mano', where: 'Section 12-3 (cache memory: mappings, line size, loading, write methods)' },
      { book: 'mano', where: 'Section 12-4 (virtual memory: page tables, translation lookaside buffer)' },
    ],
    tags: ['cache', 'memory hierarchy', 'locality', 'hit ratio', 'AMAT', 'direct-mapped', 'set-associative', 'LRU', 'write-back', 'virtual memory', 'page table', 'page fault', 'TLB'],
    blocks: [
      {
        type: 'text',
        md:
          'Cooking at home, you keep salt, oil and a knife on the counter, the week’s food in the fridge, and everything else at the store down the road. You do not walk to the store for every pinch of salt: what you used a minute ago you will probably use again soon, and when you fetch the flour you bring the whole bag, because the sugar and the eggs are needed next. Most of the time the counter has what you need, so cooking feels as quick as if everything were within reach — even though most of the food is far away.\n\n' +
          'A processor faces the same problem. As [Inside SRAM and DRAM cells](#lesson-sram-dram) showed, fast memory (SRAM) needs six transistors per bit and costs far more per bit, dense memory (DRAM) is slow, and flash or disk is slower still. The answer is a **[[Memory hierarchy|memory hierarchy]]**: a small fast **[[Cache|cache]]** holds copies of the data in use right now, main memory holds the running programs, and the disk holds everything. Done well, the processor sees memory nearly as fast as the cache and nearly as large as the disk.',
      },
      { type: 'text', md: '## The memory hierarchy' },
      { type: 'figure', svg: pyramidFig(false), svgNarrow: pyramidFig(true), caption: 'A typical hierarchy in a desktop or laptop computer (rounded figures). Each level keeps copies of part of the level below it.' },
      {
        type: 'text',
        md:
          'Each level acts as a buffer for the one below. Registers are managed by the compiler, the caches entirely by hardware, and main memory and disk by the operating system with help from hardware — the virtual memory at the end of this lesson. The time to read from main memory is the [[Access time|access time]] of its DRAM chips plus the trip over the bus: a few hundred processor clock cycles, far too slow to wait for on every load.\n\n' +
          'The hierarchy works because programs show **[[Locality of reference|locality of reference]]**:\n\n' +
          '* **Temporal locality** — a word used now is likely to be used again soon: the instructions of a loop, a counter, the top of the [[stack]].\n' +
          '* **Spatial locality** — the words *next to* a word used now are likely to be used soon: instructions run one after the other, array elements are visited in order.\n\n' +
          'A cache exploits temporal locality by keeping recently used words, and spatial locality by loading not one word but a whole **[[Cache line|block]]** (line) of neighboring words — typically 32 or 64 bytes — whenever it has to go to memory.',
      },
      { type: 'text', md: '## Hits, misses and the average access time' },
      {
        type: 'text',
        md: R`When the processor reads an address, the cache checks whether it holds a copy. If so, that is a **[[Cache hit / miss|hit]]** and the data comes back in a cycle or two. If not, it is a **miss**: the processor waits while the whole block is fetched from the next level and stored in the cache, replacing some other block. The fraction of accesses that hit is the **[[Hit ratio|hit ratio]]** $h$; $1 - h$ is the miss ratio.`,
      },
      {
        type: 'formula',
        tex: R`t_{avg} = t_{hit} + (1 - h) \cdot t_{miss} \quad t_{avg} = t_{L1} + m_1 \cdot (t_{L2} + m_2 \cdot t_{mem})`,
        caption: 'Average memory access time for one cache level, and for two levels',
        where: [
          ['t_{hit}', 'time to access the cache (paid on every access)'],
          ['h', 'hit ratio; $1 - h$ is the miss ratio'],
          ['t_{miss}', 'miss penalty: extra time to fetch the block from the next level'],
          ['m_1, m_2', 'miss ratios of L1 and of L2 (of the accesses that reach L2)'],
        ],
      },
      {
        type: 'example',
        title: 'Why 99 % is much better than 95 %',
        problem: 'A cache answers in **1 ns**; a miss costs another **60 ns**. Find the [[Average memory access time|average access time]] for hit ratios of 90 %, 95 % and 99 %. Then add an L2 cache: L1 misses 5 % of the accesses, L2 answers in 10 ns, misses 20 % of what reaches it, and main memory then adds 80 ns.',
        steps: [
          R`$h = 0.90$: $t_{avg} = 1 + 0.10 \times 60 = 7$ ns.`,
          R`$h = 0.95$: $1 + 0.05 \times 60 = 4$ ns. $h = 0.99$: $1 + 0.01 \times 60 = 1.6$ ns.`,
          R`From 95 % to 99 % the miss ratio falls from 5 % to 1 %, five times fewer misses, and the average time more than halves. With a large penalty it is the **miss ratio** that counts.`,
          R`Two levels: an L1 miss costs $10 + 0.2 \times 80 = 26$ ns on average, so $t_{avg} = 1 + 0.05 \times 26 = 2.3$ ns.`,
        ],
        answer: '7 ns, 4 ns and 1.6 ns; with the L2 cache 2.3 ns.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A cache has a hit time of 2 ns and a miss penalty of 50 ns. What hit ratio does it need for an average access time of 3 ns? (Answer in %.)',
          answer: 98,
          unit: '%',
          tolerance: 0.002,
          calc: '100*(1-(3-2)/50)',
          explain: R`$3 = 2 + (1 - h) \times 50$, so $1 - h = 1/50 = 0.02$ and $h = 98$ %.`,
        },
      },
      { type: 'text', md: '## Where may a block go?' },
      {
        type: 'text',
        md:
          'Main memory is divided into blocks of $B$ bytes, the cache into lines of the same size. The **mapping** decides in which line(s) a block may be stored:\n\n' +
          '* **[[Direct-mapped cache|Direct-mapped]]** — every block has exactly one line: line = block number mod number of lines. Simple and fast (one comparison), but two blocks that map to the same line throw each other out, even if the rest of the cache is empty.\n' +
          '* **[[Set-associative cache|n-way set-associative]]** — the lines are grouped in sets of $n$; a block maps to one set (block number mod number of sets) and may use any of its $n$ lines. Two to sixteen ways are common.\n' +
          '* **[[Fully associative cache|Fully associative]]** — a block may go into any line. No conflicts, but every line’s tag must be compared at once, which is only practical for small caches (and for the TLB below).',
      },
      { type: 'figure', svg: placementFig(false), svgNarrow: placementFig(true), caption: 'The three mappings for a cache of eight lines. Direct-mapped is 1-way set-associative; fully associative is one set with all the lines.' },
      {
        type: 'text',
        md: 'Since many blocks share a line, the cache also stores a **[[Tag|tag]]** with every line: the upper address bits that say *which* block is in it. A **valid** bit marks lines that hold anything at all (after power-up none do). To look up an address, the cache splits it into three fields:',
      },
      {
        type: 'formula',
        tex: R`n_{offset} = \log_2 B \quad S = \frac{C}{B \cdot n} \quad n_{index} = \log_2 S \quad n_{tag} = a - n_{index} - n_{offset}`,
        caption: 'Address fields of a cache: offset, index, tag',
        where: [
          ['B', 'block (line) size in bytes'],
          ['C', 'cache capacity in bytes (data only)'],
          ['n', 'associativity: lines per set (1 = direct-mapped)'],
          ['S', 'number of sets; fully associative: $S = 1$ and no index bits'],
          ['a', 'number of address bits'],
        ],
      },
      {
        type: 'example',
        title: 'Splitting an address',
        problem: 'A **32 KB, 4-way set-associative** cache has **64-byte** blocks; addresses are **32 bits**. How many bits are offset, index and tag? Which set does address `0x1234ABCD` use, and what tag is compared?',
        steps: [
          R`Offset: $\log_2 64 = 6$ bits — the byte within the block.`,
          R`Lines: $32,768 / 64 = 512$; sets: $512 / 4 = 128$; index: $\log_2 128 = 7$ bits.`,
          R`Tag: $32 - 7 - 6 = 19$ bits.`,
          '`0x1234ABCD`: offset = lowest 6 bits = 0x0D (13); index = next 7 bits = 0x2F, set **47**; tag = the upper 19 bits = 0x091A5.',
          R`Besides its 512 data bits, each line stores a 19-bit tag, a valid bit and (for write-back) a dirty bit — about 4 % extra.`,
        ],
        answer: 'Offset 6 bits, index 7 bits, tag 19 bits; set 47, tag 0x091A5.',
      },
      { type: 'figure', svg: lookupFig(false), svgNarrow: lookupFig(true), caption: 'A 4-way set-associative lookup: the index selects one set in all four ways at once, four comparators check the tags, and a match with V = 1 is a hit.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A **16 KB direct-mapped** cache with **32-byte** blocks serves a byte-addressed memory with **24-bit** addresses. How many bits is the tag?',
          answer: 10,
          tolerance: 0,
          calc: [{ expr: 'log(32)/log(2)', label: 'Offset bits: log₂ 32' }, { expr: 'log(16384/32)/log(2)', label: 'Index bits: log₂ of 512 lines' }, { expr: '24-9-5', label: 'Tag: the rest of the address' }],
          explain: R`Offset $\log_2 32 = 5$; lines $16,384 / 32 = 512$, one per set, so index $= 9$ bits; tag $= 24 - 9 - 5 = 10$ bits.`,
        },
      },
      {
        type: 'text',
        md:
          '**Which block goes out?** On a miss in a set that is full, the **replacement policy** picks the victim. **[[LRU replacement|LRU]]** (least recently used) throws out the line unused for the longest time — the best bet under temporal locality, but it needs bookkeeping bits per set. **FIFO** throws out the oldest arrival, **random** any line; both are cheaper and, in large caches, almost as good. A direct-mapped cache has no choice to make.\n\n' +
          'Misses come in three kinds — the *three C’s*: **compulsory** misses (the first access to a block), **capacity** misses (the program uses more blocks than the cache holds) and **conflict** misses (blocks fight over one set while other sets are free). Larger blocks reduce compulsory misses, a larger cache capacity misses, and more ways conflict misses.',
      },
      {
        type: 'sim',
        id: 'cache-sim',
        params: { preset: 'conflict' },
        caption: 'Two arrays at 0x0400 and 0x0800, read alternately. In the default 64-byte direct-mapped cache they land in the same lines and every one of the 16 accesses misses. Switch to 2-way: 12 hits. Then try the other streams and block sizes.',
      },
      { type: 'text', md: '## Writing: write-through or write-back' },
      {
        type: 'compare',
        items: [
          {
            title: '[[Write-through]]',
            md: '* Every write updates the cache **and** main memory.\n* Memory is always up to date — simple, and safe for DMA and other processors.\n* Every write costs memory traffic; a **write buffer** lets the processor continue while the word goes to memory.\n* Usually combined with **no-write-allocate**: a write miss updates memory only.',
          },
          {
            title: '[[Write-back]]',
            md: '* Writes update only the cache line and set its **dirty** bit.\n* The whole block is written to memory only when a dirty line is evicted.\n* Much less traffic when a program writes the same block many times.\n* Usually combined with **write-allocate**: a write miss first loads the block.\n* Memory may hold stale data, so DMA and other processors need care (cache coherence).',
          },
        ],
      },
      {
        type: 'text',
        md: 'Try the *Reads and writes* stream in the sim above with a direct-mapped cache: with write-back the three writes cause **2 block write-backs** (dirty lines thrown out by 0x0700 and by the return to 0x0300), with write-through **3 single-word writes**. With 2 ways, the write-back cache writes nothing back at all during the stream: the dirty lines are never evicted.',
      },
      { type: 'text', md: '## Virtual memory' },
      {
        type: 'text',
        md:
          '**[[Virtual memory]]** applies the same idea one level further down, between main memory and disk — with a twist. Every program uses **virtual addresses**, as if it had the whole address space to itself. Hardware (the *memory management unit*, MMU) translates each virtual address into a **physical address** in main memory, using a table kept by the operating system. This\n\n' +
          '* lets programs larger than main memory run, with only the parts in use loaded;\n' +
          '* lets many programs share memory without any of them knowing where it really is;\n' +
          '* protects programs from each other: a program can only reach the memory its table maps.\n\n' +
          'The address space is divided into **[[Page|pages]]**, usually 4 KB; main memory into page **frames** of the same size. A **[[Page table|page table]]** has one entry per virtual page: a **valid** bit (is the page in memory?), the **frame number**, and dirty and protection bits. The page offset is not translated at all — only the page number is replaced by the frame number.',
      },
      { type: 'figure', svg: translateFig(false), svgNarrow: translateFig(true), caption: 'Translation with 16-bit virtual addresses, 4 KB pages and four page frames (the setting of the sim below): page 2 is in frame 3, so 0x2A7C becomes 0x3A7C.' },
      {
        type: 'text',
        md:
          'If the valid bit is 0, the page is not in memory: a **[[Page fault|page fault]]**. That is an exception (see [Input/output and interrupts](#lesson-io-interrupts)): the operating system picks a frame — evicting a victim page and writing it to disk first if it is dirty — loads the page from disk, updates the table and restarts the instruction that faulted. Reading a page takes about a tenth of a millisecond from an SSD and several milliseconds from a hard disk — thousands to a hundred thousand times longer than a memory access — so virtual memory is designed to keep faults extremely rare: pages are large, placement is fully associative (any page in any frame), replacement is chosen carefully by software, and writes are always write-back.\n\n' +
          'A page table in memory would double the time of every access: one read for the table entry, one for the data. So the MMU keeps the most recent translations in a small, fully associative cache, the **[[TLB]]** (translation lookaside buffer). With a few dozen to a few thousand entries it hits on almost every access; only on a TLB miss is the page table read.',
      },
      {
        type: 'sim',
        id: 'virtual-memory',
        caption: 'Ten accesses through a 2-entry TLB, a 16-entry page table and four frames: TLB hits, TLB misses, free frames and page faults with clean and dirty victims. Type your own virtual address to translate it.',
      },
      {
        type: 'example',
        title: 'How rare must page faults be?',
        problem: 'A memory access takes **100 ns**; servicing a page fault takes **8 ms**. What is the effective access time if one access in a million faults? Which fault rate would slow memory down by at most 10 %?',
        steps: [
          R`$t_{eff} = (1 - p) \cdot 100\text{ ns} + p \cdot 8\text{ ms}$. With $p = 10^{-6}$: $\approx 100 + 8 = 108$ ns.`,
          R`For at most 10 ns extra: $p \cdot (8\text{ ms} - 100\text{ ns}) \le 10\text{ ns}$, so $p \le 1.25 \times 10^{-6}$ — at most one fault in 800,000 accesses.`,
        ],
        answer: 'About 108 ns; the fault rate must stay below about 1.25 in a million.',
      },
      {
        type: 'table',
        head: ['', 'Cache', 'Virtual memory'],
        rows: [
          ['unit', 'block (line), 16–128 bytes', 'page, typically 4 KB'],
          ['not present', 'miss: tens of ns', 'page fault: 0.1 ms (SSD) to 10 ms (hard disk)'],
          ['placement', 'direct-mapped or set-associative', 'fully associative: any frame'],
          ['replacement', 'hardware: LRU, FIFO or random', 'operating system software'],
          ['writes', 'write-through or write-back', 'always write-back (dirty bit)'],
          ['translation help', '—', '[[TLB]], itself a small cache'],
        ],
        caption: 'Cache and virtual memory: the same idea at two levels of the hierarchy.',
      },
      {
        type: 'keypoints',
        items: [
          'A memory hierarchy combines small, fast, expensive memories with large, slow, cheap ones. Locality of reference — temporal and spatial — keeps most accesses in the fast levels.',
          R`$t_{avg} = t_{hit} + (1 - h) \cdot t_{miss}$. With a large miss penalty, small changes in the miss ratio matter a lot.`,
          R`Address = tag | index | offset: offset $= \log_2 B$, sets $S = C/(B \cdot n)$, index $= \log_2 S$, tag = the rest. Direct-mapped is 1-way, fully associative has no index.`,
          'More ways mean fewer conflict misses but more comparators. LRU, FIFO or random choose the victim in a full set.',
          'Write-through updates memory on every write; write-back marks the line dirty and writes the block only when it is evicted.',
          'Virtual memory maps pages to frames through a page table; a missing page causes a page fault that the operating system handles. The TLB caches recent translations.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A program walks once through a large array, element after element. Which property makes a cache with 64-byte blocks useful even though no element is read twice?',
        choices: ['Spatial locality', 'Temporal locality', 'Write-back', 'Associativity'],
        answer: 0,
        explain: 'Neighboring elements share a block: the first access to a block misses and loads it, the following elements in the same block hit. That is spatial locality. Temporal locality needs the same word to be reused.',
      },
      {
        type: 'numeric',
        q: 'A cache has a hit time of 1 ns, a hit ratio of 96 % and a miss penalty of 75 ns. What is the average memory access time?',
        answer: 4,
        unit: 'ns',
        tolerance: 0.01,
        calc: '1+0.04*75',
        explain: R`$t_{avg} = 1 + 0.04 \times 75 = 1 + 3 = 4$ ns.`,
      },
      {
        type: 'order',
        q: 'Order these levels from the fastest to the slowest.',
        items: ['Registers', 'L1 cache', 'L2 cache', 'Main memory (DRAM)', 'SSD'],
        explain: 'Registers, then the SRAM caches from small to large, then DRAM main memory, then flash or disk storage.',
      },
      {
        type: 'tf',
        q: 'A fully associative cache uses no index bits: the address is split into tag and offset only.',
        answer: true,
        explain: 'A fully associative cache is one single set, so there is nothing to select ($\\log_2 1 = 0$). Every line’s tag is compared with the address tag at once.',
      },
      {
        type: 'match',
        q: 'Match each address field with what it does in a set-associative cache.',
        pairs: [
          ['Offset', 'picks the byte within the block'],
          ['Index', 'selects the set'],
          ['Tag', 'is compared to tell which block a line holds'],
        ],
        explain: 'The lowest bits are the offset within a block, the middle bits choose the set, and the remaining upper bits form the tag stored with each line.',
      },
      {
        type: 'mcq',
        q: 'Two blocks that are used alternately keep evicting each other, although most of the cache is empty. What kind of miss is this, and what helps?',
        choices: [
          'Conflict misses; more associativity (more ways)',
          'Compulsory misses; larger blocks',
          'Capacity misses; a bigger cache',
          'Write misses; write-through',
        ],
        answer: 0,
        explain: 'They map to the same set of a direct-mapped (or low-associativity) cache: conflict misses. With two or more ways both blocks fit in the set.',
      },
      {
        type: 'multi',
        q: 'What does a **write-back** cache do? (Select all that apply.)',
        choices: [
          'It sets the dirty bit of a line when the processor writes to it',
          'It writes a block to memory when a dirty line is evicted',
          'It sends every single write to main memory at once',
          'It can leave main memory holding stale data for a while',
        ],
        answer: [0, 1, 3],
        explain: 'Write-back delays the memory update until eviction, tracked by the dirty bit — so memory can be out of date until then. Sending every write to memory is write-through.',
      },
      {
        type: 'multi',
        q: 'A load causes a **page fault**. Which of these happen? (Select all that apply.)',
        choices: [
          'The processor takes an exception and the operating system runs',
          'A victim page may be written to disk first, if it is dirty',
          'The missing page is read from disk into a free frame',
          'The page table (and TLB) are updated and the load is executed again',
          'The cache hardware fetches the page from main memory by itself',
        ],
        answer: [0, 1, 2, 3],
        explain: 'Page faults are handled in software: exception, choose a frame (writing back a dirty victim), read the page from disk, update the table, restart the instruction. The cache hardware is not involved.',
      },
      { type: 'gen', exercise: 'cache-address-split' },
      { type: 'gen', exercise: 'vm-translate' },
    ],
  });
})();
