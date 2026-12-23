/* Digital → Memory — lesson: Cache and virtual memory.
 * Numbers for the cache and virtual-memory examples come from EL.archKit.Cache / EL.archKit.VM, the
 * models behind the cache-sim and virtual-memory sims (checked in the scratch scripts). */
(function () {
  'use strict';
  const R = String.raw;
  const A = EL.archKit;
  const hex = A.hex;

  /* ---------- the hierarchy as a pyramid */
  function pyramidFig() {
    const W = 720, H = 292, bh = 48, top = 30, cx = 330, w0 = 124, w1 = 404;
    const b = A.fig(W, H, 'The memory hierarchy as a pyramid. From the top: registers, about 1 KB, under a nanosecond; L1 cache, 32 to 64 KB, about 1 ns; L2 and L3 caches, 256 KB to 32 MB, 3 to 15 ns; main memory, 8 to 64 GB, 50 to 100 ns; SSD or hard disk, terabytes, 0.1 to 10 ms. Upward the levels are faster, smaller and more expensive per bit.');
    const C = b.C;
    const levels = [
      ['registers', 'about 1 KB', '< 1 ns', C.analog],
      ['L1 cache (SRAM)', '32–64 KB', '≈ 1 ns', C.warn],
      ['L2 / L3 cache (SRAM)', '256 KB–32 MB', '3–15 ns', C.good],
      ['main memory (DRAM)', '8–64 GB', '50–100 ns', C.accent],
      ['SSD / hard disk', '0.5–4 TB', '0.1–10 ms', C.field],
    ];
    b.text(566, 18, 'typical size, access time', { a: 'l', sz: 12, b: 0, c: C.muted });
    levels.forEach(([name, size, t, col], k) => {
      const y = top + k * bh;
      const wa = w0 + ((w1 - w0) * k) / levels.length, wb = w0 + ((w1 - w0) * (k + 1)) / levels.length;
      b.poly([[cx - wa / 2, y], [cx + wa / 2, y], [cx + wb / 2, y + bh - 4], [cx - wb / 2, y + bh - 4]], { fill: col, fop: 0.16, c: col, w: 2 });
      b.text(cx, y + bh / 2 + 3, name, { sz: 13, b: 2 });
      b.line(cx + wb / 2 + 8, y + bh / 2 - 2, 558, y + bh / 2 - 2, { c: C.muted, w: 1, dash: '2 4', cap: 'butt' });
      b.text(566, y + bh / 2 - 5, size, { a: 'l', sz: 12.5 });
      b.text(566, y + bh / 2 + 11, t, { a: 'l', sz: 12, b: 0, c: C.muted });
    });
    const y0 = top + 4, y1 = top + levels.length * bh - 8;
    b.arrow(20, y1, 20, y0, { c: C.muted, w: 2, head: 9 });
    b.lines(30, y0 + 12, ['faster,', 'smaller,', 'costlier per bit'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 16 });
    b.lines(30, y1 - 32, ['slower,', 'larger,', 'cheaper per bit'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 16 });
    return b.svg();
  }

  /* ---------- locality: the addresses a small loop touches, in order */
  function localityFig() {
    // loop of five instructions at 0100–0104 that reads one array element (from 0400 on) per pass
    const N = 8, acc = [];
    for (let k = 0; k < N; k++) {
      acc.push({ a: 0x100, f: true });
      acc.push({ a: 0x400 + k, f: false });
      for (let q = 1; q < 5; q++) acc.push({ a: 0x100 + q, f: true });
    }
    const W = 720, H = 326, x0 = 96, x1 = 700, dx = (x1 - x0) / (acc.length + 1);
    const b = A.fig(W, H, 'The addresses used by a loop of five instructions at 0100 to 0104 that reads one array element per pass, starting at 0400, plotted in the order of the accesses. The instruction fetches form the same saw-tooth of five addresses again and again: temporal locality. The data accesses climb one address per pass, 0400, 0401, 0402 and so on: spatial locality.');
    const C = b.C;
    const X = (k) => x0 + (k + 1) * dx;
    const band = (y, h, lo, n, title, col) => {
      b.rect(x0, y, x1 - x0, h, { fill: C.panel, fop: 0.5, c: C.line, w: 1.2, r: 4 });
      const Y = (a) => y + h - 12 - ((a - lo) * (h - 24)) / (n - 1);
      for (let q = 0; q < n; q++) {
        b.line(x0, Y(lo + q), x1, Y(lo + q), { c: C.grid, w: 1 });
        if (q === 0 || q === n - 1) b.text(x0 - 8, Y(lo + q) + 4, hex(lo + q, 4), { a: 'r', sz: 12, mono: 1, b: 0, c: C.muted });
      }
      b.text(x0 + 10, y + 18, title, { a: 'l', sz: 12.5, c: col, halo: 1 });
      return Y;
    };
    const Yd = band(18, 118, 0x400, N, 'data: the array from 0400 on — spatial locality', C.analog);
    const Yi = band(160, 108, 0x100, 5, '', C.accent);
    b.text(x0, 294, 'instructions: the loop at 0100–0104 — temporal locality', { a: 'l', sz: 12.5, c: C.accent });
    b.text(14, 80, 'address', { a: 'l', sz: 12, b: 0, c: C.muted });
    let prev = null;
    acc.forEach((q, k) => {
      const y = q.f ? Yi(q.a) : Yd(q.a);
      if (q.f && prev && prev.f) b.line(prev.x, prev.y, X(k), y, { c: C.accent, w: 1.2, op: 0.5 });
      if (q.f) prev = { x: X(k), y, f: true };
      else b.line(X(k), y, X(k), 160, { c: C.analog, w: 1, dash: '2 3', op: 0.7, cap: 'butt' });
      b.dot(X(k), y, { r: 3.4, c: q.f ? C.accent : C.analog });
    });
    b.arrow(x0, 276, x1, 276, { c: C.muted, w: 1.5, head: 7 });
    b.text(x1, 314, 'order of the accesses →', { a: 'r', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- the access-time example: the paths as given, then the average time against the hit ratio */
  function amatGivenFig() {
    const W = 700, H = 208;
    const b = A.fig(W, H, 'Two paths of a memory access. One cache level: every access goes to the cache, which answers in 1 nanosecond; on a miss the main memory adds 60 nanoseconds. Two levels: every access goes to L1, 1 nanosecond; 5 percent miss and go on to L2, 10 nanoseconds; 20 percent of those miss again and go on to main memory, 80 nanoseconds.');
    const C = b.C;
    const hop = (x1, x2, y, t, dash) => {
      b.arrow(x1, y, x2, y, { w: 2, head: 8, c: dash ? C.bad : C.ink, dash: dash ? '5 4' : undefined });
      b.text((x1 + x2) / 2, y - 9, t, { sz: 12, c: dash ? C.bad : C.muted, b: dash ? 1 : 0 });
    };
    b.text(14, 22, 'One cache level', { a: 'l', sz: 13, b: 2 });
    b.block(14, 36, 70, 50, 'CPU', null, { sz: 14 });
    hop(84, 190, 61, 'every access');
    b.block(190, 36, 110, 50, 'cache', '1 ns', { c: C.warn, tc: C.ink });
    hop(300, 440, 61, 'only on a miss', true);
    b.block(440, 36, 130, 50, 'main memory', '+ 60 ns', { c: C.accent, tc: C.ink });
    b.text(14, 126, 'Two levels', { a: 'l', sz: 13, b: 2 });
    b.block(14, 140, 70, 50, 'CPU', null, { sz: 14 });
    hop(84, 190, 165, 'every access');
    b.block(190, 140, 86, 50, 'L1', '1 ns', { c: C.warn, tc: C.ink });
    hop(276, 372, 165, '5 % miss', true);
    b.block(372, 140, 86, 50, 'L2', '10 ns', { c: C.good, tc: C.ink });
    hop(458, 560, 165, '20 % miss', true);
    b.block(560, 140, 126, 50, 'main memory', '80 ns', { c: C.accent, tc: C.ink });
    return b.svg();
  }
  function amatSolvedFig() {
    const W = 660, H = 300, tHit = 1, tMiss = 60;
    const t = (h) => tHit + (1 - h) * tMiss;
    const t2 = 1 + 0.05 * (10 + 0.2 * 80);
    const b = A.fig(W, H, 'Average access time against the hit ratio for a 1 nanosecond cache with a 60 nanosecond miss penalty: a straight line that falls from 7 nanoseconds at 90 percent through 4 nanoseconds at 95 percent to 1.6 nanoseconds at 99 percent and 1 nanosecond at 100 percent. With the L2 cache behind an L1 cache that hits 95 percent of the time, the average is 2.3 nanoseconds.');
    const C = b.C;
    const P = b.axes({ x: 70, y: 30, w: 540, h: 210 }, { x0: 0.88, x1: 1, y0: 0, y1: 9, xt: [0.9, 0.92, 0.94, 0.96, 0.98, 1], yt: [0, 2, 4, 6, 8], fx: (v) => Math.round(v * 100) + ' %', fy: (v) => v + ' ns', xl: 'hit ratio h', yl: 'average access time' });
    b.curve(t, P, 0.88, 1, { c: C.accent, w: 2.6 });
    b.text(P.X(0.955), P.Y(7.6), 't_{avg} = 1 + (1 − h) · 60 ns', { a: 'l', sz: 15.2, c: C.accent });
    [[0.9, 'l'], [0.95, 'l'], [0.99, 'l']].forEach(([h]) => {
      b.dot(P.X(h), P.Y(t(h)), { r: 4.6, c: C.accent });
      b.text(P.X(h) + 8, P.Y(t(h)) - 9, (Math.round(t(h) * 10) / 10) + ' ns', { a: 'l', sz: 13, b: 2, mono: 1 });
    });
    b.line(P.X(0.95), P.Y(t(0.95)) + 6, P.X(0.95), P.Y(t2) - 6, { c: C.good, w: 1.6, dash: '4 3', cap: 'butt' });
    b.dot(P.X(0.95), P.Y(t2), { r: 4.6, c: C.good });
    b.text(P.X(0.95) - 10, P.Y(t2) + 4.5, 'with the L2 cache: ' + (Math.round(t2 * 10) / 10) + ' ns', { a: 'r', sz: 13, b: 2, c: C.good });
    return b.svg();
  }

  /* ---------- where may memory block 13 go in an 8-line cache? */
  function placementFig() {
    const W = 740, H = 284, pw = 230, gap = 15, rh = 24, yT = 58, lab = 56;
    const b = A.fig(W, H, 'Where memory block 13 may be placed in a cache of eight lines. Direct-mapped: only line 5, because 13 mod 8 = 5. Two-way set-associative with four sets: either line of set 1, because 13 mod 4 = 1. Fully associative: any of the eight lines.');
    const C = b.C;
    const panels = [
      { t1: 'Direct-mapped', t2: 'block 13 → line 13 mod 8 = 5', ways: 1, ok: (set) => set === 5 },
      { t1: '2-way set-associative', t2: 'block 13 → set 13 mod 4 = 1', ways: 2, ok: (set) => set === 1 },
      { t1: 'Fully associative', t2: 'block 13 → any line', ways: 8, ok: () => true },
    ];
    panels.forEach((p, k) => {
      const x = 10 + k * (pw + gap);
      b.text(x, 20, p.t1, { a: 'l', sz: 13.5, b: 2 });
      b.text(x, 40, p.t2, { a: 'l', sz: 12.5, c: C.good });
      const sets = 8 / p.ways, cols = p.ways === 8 ? 1 : p.ways, rowsPerSet = p.ways === 8 ? 8 : 1;
      const lw = (pw - lab - 4) / cols, setH = (8 * rh) / sets;
      for (let set = 0; set < sets; set++) {
        const y = yT + set * setH, on = p.ok(set);
        b.text(x + lab - 8, y + setH / 2 + 4.5, p.ways === 1 ? 'line ' + set : p.ways === 8 ? 'one set' : 'set ' + set, { a: 'r', sz: 12, mono: 1, b: on && p.ways < 8 ? 2 : 0, c: on && p.ways < 8 ? C.good : C.muted });
        for (let w = 0; w < cols; w++) {
          for (let q = 0; q < rowsPerSet; q++) {
            const hh = setH / rowsPerSet;
            b.rect(x + lab + w * lw + 2, y + q * hh + 2, lw - 4, hh - 4, { fill: on ? C.good : C.panel, fop: on ? 0.2 : 1, c: on ? C.good : C.line, w: on ? 2 : 1.4, r: 4 });
          }
        }
      }
      if (p.ways === 2) {
        b.text(x + lab + lw / 2, yT + 8 * rh + 18, 'way 0', { sz: 12, b: 0, c: C.muted });
        b.text(x + lab + lw * 1.5, yT + 8 * rh + 18, 'way 1', { sz: 12, b: 0, c: C.muted });
      }
    });
    return b.svg();
  }

  /* ---------- the address of the worked example, bit by bit: as given and split into its fields */
  const EX = { addr: 0x1234abcd, size: 32768, block: 64, ways: 4, bits: 32 };
  function splitFig(solved) {
    const geo = A.cacheGeometry(EX.size, EX.block, EX.ways, EX.bits);
    const f = A.splitAddress(EX.addr, geo);
    const W = 740, H = solved ? 176 : 104;
    const b = A.fig(W, H, solved
      ? 'The 32 bits of address 1234ABCD split into three fields: the upper ' + geo.tagBits + ' bits are the tag, hex ' + hex(f.tag, 5) + '; the next ' + geo.idxBits + ' bits are the index, hex ' + hex(f.idx, 2) + ', which is set ' + f.idx + '; the lowest ' + geo.offBits + ' bits are the offset, hex ' + hex(f.off, 2) + ', byte ' + f.off + ' of the block.'
      : 'Address 1234ABCD written as 32 bits in groups of four: 0001 0010 0011 0100 1010 1011 1100 1101.');
    const C = b.C;
    const bits = A.bin(EX.addr, 32).split('');
    const field = (k) => (k < geo.tagBits ? 0 : k < geo.tagBits + geo.idxBits ? 1 : 2);
    const cols = [C.accent, C.warn, C.good];
    const cs = b.cells(40, 40, bits, {
      w: 19, h: 30, group: 4, gap: 7, size: 14,
      fill: (k) => (solved ? 'none' : 'var(--c-panel)'),
      stroke: (k) => (solved ? cols[field(k)] : C.line),
      color: (k) => (solved ? cols[field(k)] : C.ink),
    });
    hex(EX.addr, 8).split('').forEach((d, k) => b.text((cs.cx[4 * k] + cs.cx[4 * k + 3]) / 2, 30, d, { sz: 14, b: 2, mono: 1 }));
    b.text(cs.cx[0] - 14, 30, 'hex', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(cs.cx[0] - 14, 60, 'bits', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(cs.cx[0] - 9, 90, 'bit 31', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(cs.cx[31] + 9, 90, 'bit 0', { a: 'r', sz: 12, b: 0, c: C.muted });
    if (!solved) return b.svg();
    const span = (k0, k1, col, l1, l2) => {
      const xa = cs.cx[k0] - 9, xb = cs.cx[k1] + 9, xm = (xa + xb) / 2;
      b.wire([[xa, 100], [xa, 110], [xb, 110], [xb, 100]], { c: col, w: 1.8 });
      b.text(xm, 132, l1, { sz: 13, b: 2, c: col });
      b.text(xm, 152, l2, { sz: 12.5, mono: 1 });
    };
    const t = geo.tagBits, n = geo.idxBits;
    span(0, t - 1, cols[0], 'tag: ' + t + ' bits', '0x' + hex(f.tag, 5) + ': compared with the stored tags');
    span(t, t + n - 1, cols[1], 'index: ' + n + ' bits', '0x' + hex(f.idx, 2) + ' = set ' + f.idx);
    span(t + n, 31, cols[2], 'offset: ' + geo.offBits + ' bits', '0x' + hex(f.off, 2) + ' = byte ' + f.off);
    return b.svg();
  }

  /* ---------- a 4-way set-associative lookup */
  function lookupFig() {
    const W = 760, H = 388;
    const b = A.fig(W, H, 'Looking up a 32-bit address in a 32 KB, 4-way set-associative cache with 64-byte blocks. The address splits into a 19-bit tag, a 7-bit index and a 6-bit offset. The index selects one of 128 sets; the four tags stored in that set are compared with the address tag at the same time by four comparators. If one matches and its valid bit is 1, it is a hit and that way’s block supplies the data; the offset picks the byte within the block.');
    const C = b.C;
    // the address
    const ax = 200, ay = 34, ah = 34, fw = [208, 104, 88];
    const names = ['tag (19 bits)', 'index (7)', 'offset (6)'], cols = [C.accent, C.warn, C.good];
    const fmid = [];
    let fx = ax;
    names.forEach((n, k) => {
      b.tint(fx, ay, fw[k], ah, cols[k], { fop: 0.16, w: 2, r: 2 });
      b.text(fx + fw[k] / 2, ay + 22, n, { sz: 12.5, b: 2 });
      fmid.push(fx + fw[k] / 2);
      fx += fw[k];
    });
    b.text(ax - 8, ay + 22, '32-bit address', { a: 'r', sz: 12.5, b: 0, c: C.muted });
    b.text(fmid[2], ay + ah + 17, 'picks the byte in the block', { sz: 12, b: 0, c: C.good });
    // four ways
    const wx0 = 130, ww = 132, wg = 18, wy = 132, rows = 5, rh = 24, hot = 2;
    const setNames = ['set 0', 'set 1', 'set 47', '', 'set 127'];
    const cy = wy + rows * rh + 46, xr = 744, cOff = 14;
    b.wire([[fmid[0], ay], [fmid[0], 18], [xr, 18], [xr, cy], [wx0 + ww - cOff, cy]], { c: C.accent, w: 1.8, dash: '6 4' });
    b.text(xr - 6, 12, 'the address tag goes to all four comparators', { a: 'r', sz: 12.5, c: C.accent });
    for (let w = 0; w < 4; w++) {
      const x = wx0 + w * (ww + wg);
      b.text(x + ww / 2, wy - 8, 'way ' + w, { sz: 12.5, c: C.muted });
      b.rect(x, wy, ww, rows * rh, { fill: C.panel, c: C.ink, w: 1.6, r: 4 });
      for (let r = 0; r < rows; r++) {
        const y = wy + r * rh;
        if (r) b.line(x, y, x + ww, y, { c: C.line, w: 1 });
        if (r === hot) b.tint(x + 2, y + 2, ww - 4, rh - 4, C.warn, { fop: 0.2, w: 1.6, r: 3 });
        if (r === 3) b.text(x + ww / 2, y + rh / 2 + 4.5, '⋮', { sz: 13, c: C.muted });
        else b.text(x + 10, y + rh / 2 + 4.5, 'V  tag  data', { a: 'l', sz: 12, mono: 1, b: r === hot ? 1 : 0, c: r === hot ? C.ink : C.muted });
      }
      const cx = x + ww - cOff;
      b.arrow(cx, wy + (hot + 1) * rh, cx, cy - 13, { c: C.warn, w: 1.8, head: 7 });
      b.circle(cx, cy, 12, { fill: C.panel, c: C.ink, w: 1.8 });
      b.text(cx, cy + 5, '=', { sz: 15, b: 2 });
      b.line(cx, cy + 12, cx, cy + 30, { c: C.ink, w: 1.6 });
    }
    setNames.forEach((t, r) => t && b.text(wx0 - 8, wy + r * rh + rh / 2 + 4.5, t, { a: 'r', sz: 12, mono: 1, b: r === hot ? 2 : 0, c: r === hot ? C.warn : C.muted }));
    // index -> set 47
    const yHot = wy + hot * rh + rh / 2, xl = 22, yI = 96;
    b.wire([[fmid[1], ay + ah], [fmid[1], yI], [xl, yI], [xl, yHot]], { c: C.warn, w: 1.8 });
    b.arrow(xl, yHot, 62, yHot, { c: C.warn, w: 1.8, head: 7 });
    b.text(fmid[1] - 10, yI - 7, 'the index selects set 47 in every way', { a: 'r', sz: 12.5, c: C.warn });
    // any match -> hit
    const yo = cy + 30, xL = wx0 + ww - cOff, xR = wx0 + 3 * (ww + wg) + ww - cOff, gx = (xL + xR) / 2;
    b.line(xL, yo, xR, yo, { c: C.ink, w: 1.6 });
    b.arrow(gx, yo, gx, yo + 15, { c: C.ink, w: 1.6, head: 7 });
    b.tint(gx - 250, yo + 16, 500, 30, C.good, { fop: 0.14, r: 5 });
    b.text(gx, yo + 36, 'hit: one tag matches and its V = 1. That way supplies the block.', { sz: 12.5 });
    return b.svg();
  }

  /* ---------- a short trace through a tiny direct-mapped cache (computed by the cache model) */
  function traceFig() {
    const cfg = { size: 16, block: 4, ways: 1, addrBits: 8 };
    const cache = A.Cache(cfg), geo = cache.geo;
    const list = [0x24, 0x26, 0x38, 0x24, 0x64, 0x25];
    const seenBlock = {}, seenAddr = {};
    const rowsT = list.map((a) => {
      const r = cache.access(a, false);
      const blk = a >>> geo.offBits;
      let why;
      if (r.hit) why = seenAddr[a] ? 'used before: temporal locality' : 'neighbor of 0x' + hex(blk << geo.offBits, 2) + ': spatial locality';
      else if (!seenBlock[blk]) why = r.victim ? 'first use; throws out tag ' + hex(r.victim.tag, 1) : 'first use of this block';
      else why = 'conflict: its block was thrown out';
      seenBlock[blk] = seenAddr[a] = true;
      return { a, r, why, tags: cache.sets.map((st) => (st[0].valid ? hex(st[0].tag, 1) : '–')) };
    });
    const W = 740, rh = 36, y0 = 62, H = y0 + rowsT.length * rh + 34;
    const hits = rowsT.filter((q) => q.r.hit).length;
    const b = A.fig(W, H, 'Six reads through a direct-mapped cache with four lines of four bytes and 8-bit addresses, split into a 4-bit tag, a 2-bit index and a 2-bit offset. ' + rowsT.map((q, k) => (k + 1) + ': address ' + hex(q.a, 2) + ', line ' + q.r.idx + ', ' + (q.r.hit ? 'hit' : 'miss') + ', ' + q.why + '.').join(' ') + ' ' + hits + ' hits and ' + (rowsT.length - hits) + ' misses.');
    const C = b.C;
    const cols = [C.accent, C.warn, C.good];
    const field = (k) => (k < geo.tagBits ? 0 : k < geo.tagBits + geo.idxBits ? 1 : 2);
    const xB = 96, xL = 274, xR = 312, xS = 602;
    b.text(14, 22, 'read', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xB, 22, 'tag', { a: 'l', sz: 12.5, c: cols[0] });
    b.text(xB + 96, 22, 'index', { a: 'l', sz: 12.5, c: cols[1] });
    b.text(xB + 150, 22, 'off.', { a: 'l', sz: 12.5, c: cols[2] });
    b.text(xL, 22, 'line', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xR, 22, 'result', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xS, 22, 'tags afterwards', { a: 'l', sz: 12.5, c: C.muted });
    for (let q = 0; q < geo.sets; q++) b.text(xS + q * 32 + 14, 48, String(q), { sz: 12, b: 0, c: C.muted, mono: 1 });
    b.text(xS - 6, 48, 'line', { a: 'r', sz: 12, b: 0, c: C.muted });
    rowsT.forEach((q, k) => {
      const y = y0 + k * rh;
      if (k) b.line(14, y - 3, W - 14, y - 3, { c: C.grid, w: 1 });
      b.text(14, y + 20, (k + 1) + '  0x' + hex(q.a, 2), { a: 'l', sz: 13, mono: 1, b: 2 });
      b.cells(xB, y + 2, A.bin(q.a, 8).split(''), {
        w: 20, h: 26, size: 13.5, gap: 0,
        fill: () => 'none', stroke: (i) => cols[field(i)], color: (i) => cols[field(i)],
      });
      b.text(xL, y + 20, String(q.r.idx), { a: 'l', sz: 13, mono: 1, b: 2, c: cols[1] });
      b.tag(xR + 20, y + 15, q.r.hit ? 'hit' : 'miss', q.r.hit ? C.good : C.bad, { w: 40 });
      b.text(xR + 48, y + 20, q.why, { a: 'l', sz: 12, b: 0 });
      q.tags.forEach((t, i) => {
        const on = i === q.r.idx;
        b.rect(xS + i * 32, y + 2, 28, 26, { fill: on ? (q.r.hit ? C.good : C.bad) : C.panel, fop: on ? 0.16 : 1, c: on ? (q.r.hit ? C.good : C.bad) : C.line, w: on ? 2 : 1.4, r: 4 });
        b.text(xS + i * 32 + 14, y + 20, t, { sz: 13, mono: 1, b: on ? 2 : 0, c: t === '–' ? C.muted : C.ink });
      });
    });
    b.text(14, H - 10, hits + ' hits, ' + (rowsT.length - hits) + ' misses. Lines 0 and 3 stay empty while two blocks fight over line 1.', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- write-through against write-back: the processor changes X from 3 to 7 */
  function writeFig() {
    const W = 740, H = 236, pw = 358;
    const b = A.fig(W, H, 'A write that changes X from 3 to 7 under the two write policies. Write-through: the cache line and main memory both get the new value 7 at once. Write-back: only the cache line gets 7 and its dirty bit is set; main memory still holds the old value 3 until the dirty line is evicted, when the whole block is written to memory.');
    const C = b.C;
    const draw = (x, title, back) => {
      b.panel(x, 8, pw, 220, title);
      b.block(x + 14, 62, 56, 56, 'CPU', null, { sz: 14 });
      b.arrow(x + 70, 90, x + 132, 90, { w: 2.2, head: 8 });
      b.text(x + 100, 80, 'X ← 7', { sz: 12, mono: 1 });
      b.rect(x + 132, 54, 106, 72, { fill: C.panel, c: C.warn, w: 2, r: 6 });
      b.text(x + 185, 74, 'cache line', { sz: 12, b: 0, c: C.muted });
      b.text(x + 185, 96, 'X = 7', { sz: 14, b: 2, mono: 1, c: C.good });
      b.text(x + 185, 116, back ? 'dirty = 1' : 'no dirty bit', { sz: 12, mono: back, b: back ? 2 : 0, c: back ? C.bad : C.muted });
      b.arrow(x + 238, 90, x + 274, 90, { w: 2.2, head: 8, c: back ? C.muted : C.ink, dash: back ? '4 3' : undefined });
      b.text(x + 255, 80, back ? 'later' : 'now', { sz: 12, c: back ? C.muted : C.ink, b: back ? 0 : 1 });
      b.rect(x + 274, 54, 78, 72, { fill: C.panel, c: C.accent, w: 2, r: 6 });
      b.text(x + 313, 74, 'memory', { sz: 12, b: 0, c: C.muted });
      b.text(x + 313, 96, back ? 'X = 3' : 'X = 7', { sz: 14, b: 2, mono: 1, c: back ? C.bad : C.good });
      b.text(x + 313, 116, back ? 'stale' : 'up to date', { sz: 12, b: back ? 2 : 0, c: back ? C.bad : C.muted });
      b.lines(x + 14, 156, back
        ? ['Only the cache changes. Memory gets the', 'whole block when the dirty line is evicted:', 'many writes to one block cost one transfer.']
        : ['Every write also goes to memory (through', 'a write buffer, so the processor need not', 'wait): simple, but a lot of memory traffic.'], { a: 'l', sz: 12, b: 0, c: C.muted, lh: 17 });
    };
    draw(8, 'Write-through', false);
    draw(8 + pw + 8, 'Write-back', true);
    return b.svg();
  }

  /* ---------- virtual pages, the page table and the page frames (the setting of the virtual-memory sim) */
  const RES = { 0: 1, 2: 3, 5: 0 }; // resident pages: page -> frame
  function vmMapFig() {
    const W = 720, H = 318, rh = 26, y0 = 56;
    const b = A.fig(W, H, 'A program’s sixteen virtual pages of 4 KB, its page table and the four page frames of main memory. Page 0 is in frame 1, page 2 in frame 3 and page 5 in frame 0; frame 2 is free. All other pages have valid bit 0: they are not in memory but on disk.');
    const C = b.C;
    b.text(14, 22, 'virtual pages (program)', { a: 'l', sz: 13, b: 2 });
    b.text(232, 22, 'page table', { a: 'l', sz: 13, b: 2 });
    b.text(470, 22, 'page frames (main memory)', { a: 'l', sz: 13, b: 2 });
    b.text(246, 46, 'V', { sz: 12, c: C.muted });
    b.text(292, 46, 'frame', { sz: 12, c: C.muted });
    const fy = (f) => 60 + f * 44;
    const used = {};
    for (let p = 0; p < 9; p++) {
      const y = y0 + p * rh, last = p === 8, fr = RES[p], on = fr != null && !last;
      b.rect(14, y, 180, rh - 3, { fill: on ? C.accent : C.panel, fop: on ? 0.14 : 1, c: on ? C.accent : C.line, w: on ? 1.8 : 1.3, r: 4 });
      b.text(22, y + 17, last ? 'pages 8 to 15' : 'page ' + p, { a: 'l', sz: 12.5, b: on ? 2 : 0, c: on ? C.ink : C.muted });
      if (!last) b.text(186, y + 17, hex(p << 12, 4) + '–' + hex((p << 12) + 0xfff, 4), { a: 'r', sz: 12, mono: 1, b: 0, c: C.muted });
      b.rect(232, y, 96, rh - 3, { fill: C.panel, c: on ? C.accent : C.line, w: on ? 1.8 : 1.3, r: 0 });
      b.text(246, y + 17, on ? '1' : '0', { sz: 13, mono: 1, b: 2, c: on ? C.good : C.bad });
      b.text(292, y + 17, on ? String(fr) : '–', { sz: 13, mono: 1, b: on ? 2 : 0, c: on ? C.ink : C.muted });
      if (on) {
        used[fr] = p;
        b.arrow(328, y + 11.5, 470, fy(fr) + 18, { c: C.accent, w: 2, head: 8 });
      }
    }
    for (let f = 0; f < 4; f++) {
      const y = fy(f), p = used[f], on = p != null;
      b.rect(470, y, 236, 36, { fill: on ? C.accent : 'none', fop: 0.14, c: on ? C.accent : C.muted, w: on ? 1.8 : 1.4, r: 4, dash: on ? undefined : '4 3' });
      b.text(480, y + 23, 'frame ' + f, { a: 'l', sz: 12.5, b: 2 });
      b.text(544, y + 23, on ? 'holds page ' + p : 'free', { a: 'l', sz: 12.5, b: 0, c: on ? C.ink : C.muted });
      b.text(698, y + 23, hex(f << 12, 4) + '–' + hex((f << 12) + 0xfff, 4), { a: 'r', sz: 12, mono: 1, b: 0, c: C.muted });
    }
    b.rect(470, 252, 236, 44, { fill: C.panel, c: C.field, w: 1.8, r: 8 });
    b.text(588, 271, 'disk', { sz: 13, b: 2, c: C.field });
    b.text(588, 288, 'every page with V = 0 waits here', { sz: 12, b: 0, c: C.muted });
    b.text(232, y0 + 9 * rh + 16, 'one entry per page', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* ---------- address translation with TLB and page table */
  function translateFig() {
    const W = 760, H = 346;
    const b = A.fig(W, H, 'Translating virtual address 2A7C with 4 KB pages. The upper 4 bits, page number 2, are looked up first in the TLB, which only holds page 0, so it misses. The page table entry for page 2 is valid and gives frame 3. The 12-bit offset A7C is copied unchanged, so the physical address is 3A7C. An entry with valid bit 0 would cause a page fault.');
    const C = b.C;
    const bar = (x, y, a, v, la, lb, colA) => {
      b.tint(x, y, 64, 46, colA, { fop: 0.16, w: 2, r: 2 });
      b.tint(x + 64, y, 132, 46, C.good, { fop: 0.14, w: 2, r: 2 });
      b.text(x + 32, y + 15, la, { sz: 11.5, b: 0, c: C.muted });
      b.text(x + 130, y + 15, lb, { sz: 11.5, b: 0, c: C.muted });
      b.text(x + 32, y + 37, a, { sz: 16, b: 2, mono: 1 });
      b.text(x + 130, y + 37, v, { sz: 16, b: 2, mono: 1 });
    };
    b.text(26, 28, 'virtual address 0x2A7C', { a: 'l', sz: 13, b: 2 });
    bar(26, 38, '2', 'A7C', 'page', 'offset (12 bits)', C.accent);
    // TLB
    b.text(292, 42, 'TLB (2 entries)', { a: 'l', sz: 12.5, c: C.muted });
    b.rect(292, 50, 186, 52, { fill: C.panel, c: C.ink, w: 1.6, r: 4 });
    b.text(302, 68, 'page 0 → frame 1', { a: 'l', sz: 12.5, mono: 1 });
    b.line(292, 76, 478, 76, { c: C.line, w: 1 });
    b.text(302, 94, '(empty)', { a: 'l', sz: 12.5, mono: 1, b: 0, c: C.muted });
    b.wire([[58, 84], [58, 104], [272, 104], [272, 76]], { c: C.accent, w: 1.8, dash: '5 4' });
    b.arrow(272, 76, 292, 76, { c: C.accent, w: 1.8, head: 7 });
    b.num(292, 124, 1, { c: C.bad });
    b.lines(308, 128, ['TLB miss: page 2 is not among', 'the cached translations'], { a: 'l', sz: 12.5, c: C.bad, lh: 16 });
    // page table
    const rowsPT = [['0', '1', '1'], ['1', '0', '—'], ['2', '1', '3'], ['3', '0', '—'], ['4', '0', '—'], ['5', '1', '0'], ['…', '', '']];
    const tx = 26, ty = 148, tw = 196, rh = 23, hot = 2;
    b.text(tx, ty - 9, 'page table (in memory)', { a: 'l', sz: 12.5, c: C.muted });
    b.arrow(58, 104, 58, ty - 24, { c: C.accent, w: 1.8, head: 7 });
    b.rect(tx, ty, tw, rh * (rowsPT.length + 1), { fill: C.panel, c: C.ink, w: 1.6, r: 4 });
    ['page', 'V', 'frame'].forEach((h, k) => b.text(tx + 34 + k * 62, ty + 16, h, { sz: 12, c: C.muted }));
    rowsPT.forEach((r, k) => {
      const yy = ty + rh * (k + 1);
      b.line(tx, yy, tx + tw, yy, { c: C.line, w: 1 });
      if (k === hot) b.tint(tx + 2, yy + 2, tw - 4, rh - 4, C.warn, { fop: 0.2, w: 1.6, r: 3 });
      r.forEach((c, q) => b.text(tx + 34 + q * 62, yy + 16.5, c, { sz: 13, mono: 1, b: k === hot ? 2 : 0, c: c === '0' && q === 1 ? C.bad : C.ink }));
    });
    const yh = ty + rh * (hot + 1) + rh / 2;
    b.arrow(tx + tw, yh, 520, yh, { c: C.warn, w: 2, head: 8 });
    b.num(246, yh - 18, 2, { c: C.warn });
    b.text(262, yh - 13, 'entry 2 is valid: frame 3', { a: 'l', sz: 12.5, c: C.warn });
    b.text(246, yh + 20, '(and copied into the TLB)', { a: 'l', sz: 12, b: 0, c: C.muted });
    // physical address
    bar(520, yh - 23, '3', 'A7C', 'frame', 'offset: copied', C.warn);
    b.text(520, yh + 44, 'physical address 0x3A7C', { a: 'l', sz: 13, b: 2 });
    b.wire([[210, 38], [210, 14], [650, 14], [650, yh - 36]], { c: C.good, w: 1.8, dash: '5 4' });
    b.arrow(650, yh - 38, 650, yh - 23, { c: C.good, w: 1.8, head: 7 });
    b.lines(470, yh + 76, ['V = 0 (pages 1, 3, 4 …): the page is on disk.', 'That is a page fault, an exception that the', 'operating system handles.'], { a: 'l', sz: 12, b: 0, c: C.bad, lh: 16 });
    return b.svg();
  }

  /* ---------- one memory access through TLB, page table and page fault */
  function flowFig() {
    const W = 740, H = 290;
    const b = A.fig(W, H, 'The three ways a memory access can go. If the page number is in the TLB, the physical address is ready at once. If not, the page table entry is read from memory: one extra memory access; if its valid bit is 1 the translation is put into the TLB and the access goes on. If the valid bit is 0 it is a page fault: the operating system loads the page from disk, which takes about a tenth of a millisecond to ten milliseconds, and the instruction is run again.');
    const C = b.C;
    const dia = (x, y, w, h, t1, t2) => {
      b.poly([[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]], { fill: C.panel, c: C.ink, w: 1.8 });
      b.text(x, y + (t2 ? -3 : 4.5), t1, { sz: 12.5 });
      if (t2) b.text(x, y + 13, t2, { sz: 12.5 });
    };
    b.block(14, 34, 96, 52, 'virtual', 'address', { w: 1.6 });
    b.arrow(110, 60, 150, 60, { w: 2, head: 8 });
    dia(214, 60, 128, 64, 'page in', 'the TLB?');
    b.arrow(278, 60, 566, 60, { c: C.good, w: 2.2, head: 9 });
    b.text(300, 51, 'yes: TLB hit, no extra time', { a: 'l', sz: 12.5, c: C.good });
    b.rect(566, 30, 160, 60, { fill: C.good, fop: 0.14, c: C.good, w: 2, r: 6 });
    b.text(646, 55, 'physical address', { sz: 13, b: 2 });
    b.text(646, 73, 'on to cache and memory', { sz: 12, b: 0, c: C.muted });
    b.arrow(214, 92, 214, 142, { c: C.warn, w: 2.2, head: 9 });
    b.text(222, 120, 'no: TLB miss', { a: 'l', sz: 12.5, c: C.warn });
    b.block(140, 142, 148, 56, 'read the page', 'table entry', { w: 1.6, sz: 12.5 });
    b.lines(130, 166, ['one more', 'memory access'], { a: 'r', sz: 12, b: 0, c: C.muted, lh: 15 });
    b.arrow(288, 170, 330, 170, { w: 2, head: 8 });
    dia(388, 170, 116, 60, 'valid', 'bit = 1?');
    b.route([[446, 170], [646, 170], [646, 91]], { c: C.good, w: 2.2, head: 9 });
    b.text(458, 161, 'yes: also put into the TLB', { a: 'l', sz: 12.5, c: C.good });
    b.arrow(388, 200, 388, 232, { c: C.bad, w: 2.2, head: 9 });
    b.text(396, 220, 'no', { a: 'l', sz: 12.5, c: C.bad });
    b.rect(140, 232, 586, 46, { fill: C.bad, fop: 0.1, c: C.bad, w: 2, r: 6 });
    b.text(154, 260, 'page fault', { a: 'l', sz: 13, b: 2, c: C.bad });
    b.lines(240, 252, ['the operating system loads the page from disk (0.1 to 10 ms),', 'then the instruction runs again'], { a: 'l', sz: 12, b: 0, lh: 16 });
    return b.svg();
  }

  /* ---------- the page-fault example: effective access time against the fault rate */
  function faultFig() {
    const W = 660, H = 296, tMem = 100, tFault = 8e6; // ns
    const t = (ppm) => (1 - ppm * 1e-6) * tMem + ppm * 1e-6 * tFault;
    const lim = (0.1 * tMem) / (tFault - tMem) * 1e6;
    const b = A.fig(W, H, 'Effective access time against the page-fault rate for a 100 nanosecond memory and an 8 millisecond page fault: a straight line that rises by 8 nanoseconds for every fault per million accesses. At 1 fault per million it is 108 nanoseconds; the limit of 110 nanoseconds, 10 percent slower, is reached at 1.25 faults per million, one fault in 800,000 accesses.');
    const C = b.C;
    const P = b.axes({ x: 76, y: 30, w: 540, h: 204 }, { x0: 0, x1: 2.5, y0: 100, y1: 122, xt: [0, 0.5, 1, 1.5, 2, 2.5], yt: [100, 105, 110, 115, 120], fy: (v) => v + ' ns', xl: 'page faults per million accesses', yl: 'effective access time' });
    b.line(P.X(0), P.Y(110), P.X(2.5), P.Y(110), { c: C.bad, w: 1.6, dash: '6 4', cap: 'butt' });
    b.text(P.X(0) + 10, P.Y(110) - 8, '10 % slower than without faults: 110 ns', { a: 'l', sz: 12.5, c: C.bad });
    b.curve(t, P, 0, 2.5, { c: C.accent, w: 2.6 });
    b.dot(P.X(1), P.Y(t(1)), { r: 4.6, c: C.accent });
    b.text(P.X(1) + 8, P.Y(t(1)) + 18, Math.round(t(1)) + ' ns', { a: 'l', sz: 13, b: 2 });
    b.line(P.X(lim), P.Y(110), P.X(lim), P.Y(100), { c: C.bad, w: 1.6, dash: '4 3', cap: 'butt' });
    b.dot(P.X(lim), P.Y(110), { r: 4.6, c: C.bad });
    b.text(P.X(lim) + 8, P.Y(104), 'limit: ' + (Math.round(lim * 100) / 100) + ' per million', { a: 'l', sz: 13, b: 2, c: C.bad });
    b.text(P.X(lim) + 8, P.Y(104) + 17, '= 1 fault in 800,000 accesses', { a: 'l', sz: 12.5, b: 0, c: C.bad });
    return b.svg();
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
      { type: 'figure', svg: pyramidFig(), caption: 'A typical hierarchy in a desktop or laptop computer (rounded figures). Each level keeps copies of part of the level below it.' },
      {
        type: 'text',
        md:
          'Each level acts as a buffer for the one below. Registers are managed by the compiler, the caches entirely by hardware, and main memory and disk by the operating system with help from hardware — the virtual memory at the end of this lesson. The time to read from main memory is the [[Access time|access time]] of its DRAM chips plus the trip over the bus: a few hundred processor clock cycles, far too slow to wait for on every load.\n\n' +
          'The hierarchy works because programs show **[[Locality of reference|locality of reference]]**:\n\n' +
          '* **Temporal locality** — a word used now is likely to be used again soon: the instructions of a loop, a counter, the top of the [[stack]].\n' +
          '* **Spatial locality** — the words *next to* a word used now are likely to be used soon: instructions run one after the other, array elements are visited in order.\n\n' +
          'A cache exploits temporal locality by keeping recently used words, and spatial locality by loading not one word but a whole **[[Cache line|block]]** (line) of neighboring words — typically 32 or 64 bytes — whenever it has to go to memory.',
      },
      { type: 'figure', svg: localityFig(), caption: 'Every dot is one memory access of a small loop that adds up an array. Out of 65,536 possible addresses the program keeps returning to five, and the data it wants next is always right beside the data it just used.' },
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
        figure: { svg: amatGivenFig(), caption: 'The two arrangements. Every access pays for the first cache; only the misses travel further.' },
        steps: [
          R`$h = 0.90$: $t_{avg} = 1 + 0.10 \times 60 = 7$ ns.`,
          R`$h = 0.95$: $1 + 0.05 \times 60 = 4$ ns. $h = 0.99$: $1 + 0.01 \times 60 = 1.6$ ns.`,
          R`From 95 % to 99 % the miss ratio falls from 5 % to 1 %, five times fewer misses, and the average time more than halves. With a large penalty it is the **miss ratio** that counts.`,
          R`Two levels: an L1 miss costs $10 + 0.2 \times 80 = 26$ ns on average, so $t_{avg} = 1 + 0.05 \times 26 = 2.3$ ns.`,
        ],
        answer: '7 ns, 4 ns and 1.6 ns; with the L2 cache 2.3 ns.',
        solved: { svg: amatSolvedFig(), caption: 'The average time falls in a straight line as the hit ratio rises; each percent of misses costs 0.6 ns here. An L2 cache catches most L1 misses and brings a 95 % L1 cache down to 2.3 ns.' },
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
      { type: 'figure', svg: placementFig(), caption: 'The three mappings for a cache of eight lines. Direct-mapped is 1-way set-associative; fully associative is one set with all the lines.' },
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
        figure: { svg: splitFig(false), caption: 'The address written out in binary, four bits per hex digit.' },
        steps: [
          R`Offset: $\log_2 64 = 6$ bits — the byte within the block.`,
          R`Lines: $32,768 / 64 = 512$; sets: $512 / 4 = 128$; index: $\log_2 128 = 7$ bits.`,
          R`Tag: $32 - 7 - 6 = 19$ bits.`,
          '`0x1234ABCD`: offset = lowest 6 bits = 0x0D (13); index = next 7 bits = 0x2F, set **47**; tag = the upper 19 bits = 0x091A5.',
          R`Besides its 512 data bits, each line stores a 19-bit tag, a valid bit and (for write-back) a dirty bit — about 4 % extra.`,
        ],
        answer: 'Offset 6 bits, index 7 bits, tag 19 bits; set 47, tag 0x091A5.',
        solved: { svg: splitFig(true), caption: 'The same 32 bits cut into the three fields. The cuts fall inside hex digits, so the fields are easiest to read off in binary.' },
      },
      { type: 'figure', svg: lookupFig(), caption: 'A 4-way set-associative lookup: the index selects one set in all four ways at once, four comparators check the tags, and a match with V = 1 is a hit.' },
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
      { type: 'figure', svg: traceFig(), caption: 'Six reads through a tiny direct-mapped cache: four lines of 4 bytes, 8-bit addresses. Reads 1, 3 and 5 are compulsory misses, the first use of a block; reads 2 and 4 hit. Read 6 is a conflict miss: 0x24 and 0x64 have the same index, so read 5 threw the block of 0x24 out of line 1 although two lines were still empty.' },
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
      { type: 'figure', svg: writeFig(), caption: 'The same write under both policies: the block is in the cache and the processor changes X from 3 to 7. With write-back the cache and memory disagree until the line is evicted.' },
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
      { type: 'figure', svg: vmMapFig(), caption: 'Pages, page table and frames in the setting of the sim below: sixteen virtual pages, four frames. Three pages are in memory; the page table says where, and marks every other page as not present.' },
      { type: 'figure', svg: translateFig(), caption: 'Translation with 16-bit virtual addresses, 4 KB pages and four page frames (the setting of the sim below): page 2 is in frame 3, so 0x2A7C becomes 0x3A7C.' },
      {
        type: 'text',
        md:
          'If the valid bit is 0, the page is not in memory: a **[[Page fault|page fault]]**. That is an exception (see [Input/output and interrupts](#lesson-io-interrupts)): the operating system picks a frame — evicting a victim page and writing it to disk first if it is dirty — loads the page from disk, updates the table and restarts the instruction that faulted. Reading a page takes about a tenth of a millisecond from an SSD and several milliseconds from a hard disk — thousands to a hundred thousand times longer than a memory access — so virtual memory is designed to keep faults extremely rare: pages are large, placement is fully associative (any page in any frame), replacement is chosen carefully by software, and writes are always write-back.\n\n' +
          'A page table in memory would double the time of every access: one read for the table entry, one for the data. So the MMU keeps the most recent translations in a small, fully associative cache, the **[[TLB]]** (translation lookaside buffer). With a few dozen to a few thousand entries it hits on almost every access; only on a TLB miss is the page table read.',
      },
      { type: 'figure', svg: flowFig(), caption: 'The three outcomes of one access, from the cheapest to the most expensive: a TLB hit, a TLB miss that the page table resolves, and a page fault.' },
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
        solved: { svg: faultFig(), caption: 'Every fault per million accesses adds 8 ns to the average, so the 10 % limit is reached at 1.25 faults per million.' },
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
