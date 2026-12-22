/* Sim: cache-sim (bench) — a small cache you can configure (size, block size, associativity,
 * replacement and write policy) and feed with address streams. Each access is animated in four
 * steps: split the address into tag | index | offset, select the set, compare the tags, then hit or
 * miss (fill, evict, write back). Model: EL.archKit.Cache (verified against an independent model).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.archKit;
  const K = EL.blocksKit;
  const T_HIT = 1; // ns
  const T_MISS = 50; // ns miss penalty
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const PRESETS = {
    seq: { name: 'Array walk (one pass)', list: range(24, (i) => ({ addr: 0x0100 + 4 * i, write: false })) },
    loop: { name: 'Small loop (3 passes over 8 words)', list: [0, 1, 2].flatMap(() => range(8, (i) => ({ addr: 0x0200 + 4 * i, write: false }))) },
    conflict: { name: 'Two arrays that collide', list: range(8, (i) => [{ addr: 0x0400 + 4 * i, write: false }, { addr: 0x0800 + 4 * i, write: false }]).flat() },
    stride: { name: 'Stride of 32 bytes (3 passes)', list: [0, 1, 2].flatMap(() => range(4, (i) => ({ addr: 0x1000 + 32 * i, write: false }))) },
    writes: {
      name: 'Reads and writes',
      list: [
        [0x0300, 1], [0x0304, 0], [0x0310, 1], [0x0300, 0], [0x0700, 0], [0x0704, 1], [0x0300, 0], [0x0314, 0],
      ].map(([addr, w]) => ({ addr, write: !!w })),
    },
  };
  A.CACHE_PRESETS = PRESETS;
  const DUR = [0.55, 0.55, 0.65, 1.0]; // seconds per animation phase
  const fmtA = (a) => '0x' + A.hex(a, 4);

  EL.sim('cache-sim', {
    title: 'Cache simulator: hits, misses and mapping',
    kind: 'bench',
    category: 'digital',
    subcategory: 'memory',
    description: 'Build a small cache — size, block size, direct-mapped, set-associative or fully associative, LRU/FIFO/random, write-back or write-through — and step through address streams. See every address split into tag, index and offset, the set it selects, the tag comparison, and each hit, miss, eviction and write-back.',
    howto:
      '* Pick an **address stream** and press **Next access** (or play). Each 16-bit address is split into **tag | index | offset**: the offset picks the byte inside the block, the index picks the **set**, and the tag is compared with the tags stored in that set.\n' +
      '* A **hit** means a valid line in the set holds the same tag. On a **miss** the whole block is loaded from main memory into the set — into an empty line, otherwise into the victim chosen by the **replacement policy** (marked “next out”).\n' +
      '* **Write-back** only marks the line dirty (D = 1) and writes the block to memory when it is evicted; **write-through** sends every write to memory at once. Without **write-allocate**, a write miss goes straight to memory and loads nothing.\n' +
      '* Type your own addresses (hex, e.g. `0100 0104 W0200`) under **Your addresses**; a leading W marks a write.\n' +
      '* The readouts give the hit ratio and the average access time $t_{avg} = t_{hit} + (1 - h) \\cdot t_{miss}$ with $t_{hit}$ = 1 ns and a 50 ns miss penalty.',
    defaults: { size: 64, block: 16, ways: 1, policy: 'lru', write: 'wb', allocate: true, preset: 'seq' },
    create(root, params, ctx) {
      const cfg = {
        size: params.size || 64,
        block: params.block || 16,
        ways: params.ways || 1,
        policy: params.policy || 'lru',
        write: params.write || 'wb',
        allocate: params.allocate !== false,
      };
      let preset = PRESETS[params.preset] ? params.preset : 'seq';
      let custom = [];
      let stream = PRESETS[preset].list;
      let C = null;
      let pos = 0; // accesses completed
      let outcomes = '';
      let last = null;
      let anim = null; // {res, prev (set before), phase, u}
      let stopAfter = false;
      let bumped = false;
      let badNote = '';
      const say = K.narrator(ctx);

      function build() {
        bumped = false;
        while (cfg.size / cfg.block > 16) {
          cfg.block *= 2;
          bumped = true;
        }
        C = A.Cache({ size: cfg.size, block: cfg.block, ways: cfg.ways === 'full' ? 'full' : cfg.ways, policy: cfg.policy, write: cfg.write, allocate: cfg.allocate });
        pos = 0;
        outcomes = '';
        last = null;
        anim = null;
      }
      build();
      const geo = () => C.geo;
      const tagDigits = () => Math.max(1, Math.ceil(C.geo.tagBits / 4));
      const cloneSet = (i) => C.sets[i].map((l) => Object.assign({}, l));

      function startAccess() {
        if (pos >= stream.length) return false;
        const a = stream[pos];
        const { idx } = A.splitAddress(a.addr, geo());
        const prev = cloneSet(idx);
        const res = C.access(a.addr, a.write);
        anim = { res, prev, phase: 0, u: 0 };
        return true;
      }
      function finishAccess() {
        if (!anim) return;
        last = anim.res;
        outcomes += anim.res.hit ? 'H' : 'M';
        pos++;
        anim = null;
      }
      function instant(n) {
        if (anim) finishAccess();
        for (let i = 0; i < n && pos < stream.length; i++) {
          startAccess();
          finishAccess();
        }
      }

      const narrowFor = (W) => W < 640;
      const TAB_W = 450; // width of the wide table
      function heightFor(W) {
        const L = C.geo.lines, n = Math.max(1, stream.length);
        if (narrowFor(W)) {
          const perRow = Math.max(1, Math.floor((W - 16 + 3) / 23));
          return 112 + 20 + L * 19 + 18 + 24 + Math.ceil(n / perRow) * 23 + 8;
        }
        const pw = W - 14 - (14 + TAB_W + 40);
        const perRow = Math.max(1, Math.floor((pw + 5) / 55));
        const right = 104 + 10 + 34 + 14 + Math.ceil(n / perRow) * 37 + 18 + 4 * 17 + 6;
        return Math.max(104 + 20 + L * 21 + 14, right, 300);
      }
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function lineVictim(set) {
        if (set.length < 2 || set.some((l) => !l.valid)) return -1;
        if (cfg.policy === 'random') return -1;
        if (cfg.policy === 'fifo') return set.reduce((b, l, i) => (l.loaded < set[b].loaded ? i : b), 0);
        return set.reduce((b, l, i) => (l.used < set[b].used ? i : b), 0);
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W;
        const nar = narrowFor(W);
        const pad = nar ? 8 : 14;
        const G = geo();
        const colTag = T.analog, colIdx = T.digital, colOff = T.field;
        // ---------- the address being looked up
        const cur = anim ? anim.res : pos < stream.length ? Object.assign({ addr: stream[pos].addr, write: stream[pos].write }, A.splitAddress(stream[pos].addr, G)) : last;
        const head = anim ? 'Access ' + (pos + 1) + ' of ' + stream.length : pos < stream.length ? 'Next: access ' + (pos + 1) + ' of ' + stream.length : 'All ' + stream.length + ' accesses done';
        A.text(g, head, pad, 12, { size: 12, bold: true });
        if (cur) A.text(g, (cur.write ? 'WRITE ' : 'READ ') + fmtA(cur.addr), nar ? W - pad : pad + 190, 12, { size: 12.5, bold: true, mono: true, color: cur.write ? T.warn : T.ink, align: nar ? 'right' : 'left' });
        const bw = nar ? Math.min(20, Math.floor((W - 2 * pad) / 16)) : 24;
        const bx0 = pad, by = 44;
        if (cur) {
          const bits = A.bin(cur.addr, 16);
          const tb = G.tagBits, ib = G.idxBits;
          for (let i = 0; i < 16; i++) {
            const field = i < tb ? 'tag' : i < tb + ib ? 'idx' : 'off';
            const col = field === 'tag' ? colTag : field === 'idx' ? colIdx : colOff;
            const x = bx0 + i * bw;
            A.box(g, x + 1, by, bw - 2, 22, col, { r: 3, lw: 1, alpha: anim && anim.phase === 0 ? 0.3 : 0.15 });
            A.text(g, bits[i], x + bw / 2, by + 11, { size: nar ? 11 : 12, mono: true, bold: true, align: 'center' });
          }
          const fields = [
            ['tag', 0, tb, colTag, 'tag ' + (nar ? '' : '(' + tb + ' bits) ') + '= 0x' + A.hex(cur.tag, tagDigits())],
            ['idx', tb, ib, colIdx, ib ? (nar ? 'index ' : 'index (' + ib + ') ') + '= ' + cur.idx : ''],
            ['off', tb + ib, G.offBits, colOff, (nar ? 'off ' : 'offset (' + G.offBits + ') ') + '= ' + cur.off],
          ];
          fields.forEach(([k, s0, n, col, lbl]) => {
            if (!n) return;
            const xa = bx0 + s0 * bw + 2, xb = bx0 + (s0 + n) * bw - 2;
            g.strokeStyle = col;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(xa, by - 5);
            g.lineTo(xb, by - 5);
            g.stroke();
            const mid = (xa + xb) / 2;
            const lw = A.measure(g, lbl, 10.5, { bold: true });
            let lx = mid - lw / 2;
            lx = Math.max(pad, Math.min(lx, bx0 + 16 * bw - lw));
            A.text(g, lbl, lx, by + 33, { size: 10.5, bold: true, color: col });
          });
          if (!G.idxBits) A.text(g, 'no index: fully associative', bx0 + 16 * bw + 10, by + 11, { size: 10.5, color: T.muted });
        }
        // ---------- the cache table
        const ty = nar ? 112 : 104;
        const rh = nar ? 19 : 21;
        const cols = nar
          ? [['Set', 34], ['V', 20], ['D', 20], ['Tag', 58], ['', 30], ['Block', 92], ['', 48]]
          : [['Set', 44], ['Way', 40], ['V', 26], ['D', 26], ['Tag', 74], ['', 40], ['Block in memory', 126], ['', 74]];
        const name = (k) => cols.findIndex((cc) => cc[0] === k);
        const colX = [];
        let xx = pad;
        cols.forEach((cc) => {
          colX.push(xx);
          xx += cc[1];
        });
        const tabW = xx - pad;
        const hc = { Set: 'Set', Way: 'Way', V: 'V', D: 'D', Tag: 'Tag', Block: 'Block', 'Block in memory': 'Block in memory' };
        cols.forEach((cc, i) => cc[0] && A.text(g, hc[cc[0]], colX[i] + 4, ty + 9, { size: 10.5, bold: true, color: T.muted }));
        const phase = anim ? anim.phase : 4;
        const selIdx = anim ? anim.res.idx : null;
        let r = 0;
        for (let si = 0; si < G.sets; si++) {
          const useOld = anim && si === selIdx && phase < 3;
          const set = useOld ? anim.prev : C.sets[si];
          const vict = lineVictim(set);
          for (let wi = 0; wi < G.ways; wi++) {
            const y = ty + 20 + r * rh;
            const l = set[wi];
            const sel = anim && si === selIdx && phase >= 1;
            if (sel) {
              g.fillStyle = A.rgba(colIdx, T.dark ? 0.2 : 0.1);
              g.fillRect(pad, y, tabW, rh);
            }
            const isWay = anim && si === selIdx && phase >= 3 && anim.res.way === wi;
            if (isWay) {
              g.fillStyle = A.rgba(anim.res.hit ? T.good : T.warn, T.dark ? 0.35 : 0.22);
              g.fillRect(pad, y, tabW, rh);
            }
            if (wi === 0) {
              g.strokeStyle = T.line;
              g.lineWidth = 1.4;
              g.beginPath();
              g.moveTo(pad, y);
              g.lineTo(pad + tabW, y);
              g.stroke();
              A.text(g, String(si), colX[0] + 6, y + rh / 2, { size: 11, mono: true, bold: true, color: colIdx });
            }
            const wcol = name('Way');
            if (wcol >= 0) A.text(g, String(wi), colX[wcol] + 6, y + rh / 2, { size: 11, mono: true, color: T.muted });
            A.text(g, l.valid ? '1' : '0', colX[name('V')] + 6, y + rh / 2, { size: 11, mono: true, bold: l.valid, color: l.valid ? T.ink : T.muted });
            A.text(g, cfg.write === 'wb' ? (l.dirty ? '1' : '0') : '–', colX[name('D')] + 6, y + rh / 2, { size: 11, mono: true, bold: l.dirty, color: l.dirty ? T.bad : T.muted });
            if (l.valid) A.text(g, '0x' + A.hex(l.tag, tagDigits()), colX[name('Tag')] + 4, y + rh / 2, { size: 11, mono: true, bold: true, color: colTag });
            const bc = cols.findIndex((cc) => cc[0] === 'Block' || cc[0] === 'Block in memory');
            if (l.valid) A.text(g, nar ? A.hex(l.base, 4) + '–' + A.hex(l.base + G.block - 1, 4) : fmtA(l.base) + ' – ' + A.hex(l.base + G.block - 1, 4), colX[bc] + 4, y + rh / 2, { size: nar ? 10 : 11, mono: true });
            // tag comparison
            if (anim && si === selIdx && phase >= 2) {
              const cmp = anim.res.compares[wi];
              const xc = colX[name('Tag') + 1] + 4;
              const sym = cmp == null ? 'empty' : cmp ? '= ✓' : '≠';
              if (!(phase >= 3 && !anim.res.hit && anim.res.way === wi)) A.text(g, sym, xc, y + rh / 2, { size: cmp == null ? 9.5 : 11.5, bold: true, color: cmp == null ? T.muted : cmp ? T.good : T.bad });
            }
            const lastCol = cols.length - 1;
            if (isWay) A.text(g, anim.res.hit ? 'HIT' : anim.res.filled ? 'filled' : '', colX[lastCol] + 4, y + rh / 2, { size: 10.5, bold: true, color: anim.res.hit ? T.good : T.warn });
            else if (vict === wi && !(anim && si === selIdx && phase < 3 && false)) A.text(g, 'next out', colX[lastCol] + 4, y + rh / 2, { size: 10, color: T.muted });
            r++;
          }
        }
        g.strokeStyle = T.line;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(pad, ty + 20 + r * rh);
        g.lineTo(pad + tabW, ty + 20 + r * rh);
        g.stroke();
        // the selected set
        if (anim && phase >= 1 && !nar) {
          const yS = ty + 20 + selIdx * G.ways * rh + (G.ways * rh) / 2;
          EL.draw.arrow(g, pad + tabW + 34, yS, pad + tabW + 6, yS, { color: colIdx, width: 2, head: 7 });
        }
        // ---------- result and history (right panel on wide screens, below the table on narrow)
        const px = nar ? pad : pad + tabW + 40;
        let py = nar ? ty + 20 + r * rh + 18 : ty + 10;
        const pw = W - pad - px;
        if (anim && phase >= 3) {
          const res = anim.res;
          const big = res.hit ? 'HIT' : 'MISS';
          A.text(g, big, px, py + 6, { size: 18, bold: true, color: res.hit ? T.good : T.bad });
          let sub = '';
          if (res.hit) sub = res.write ? (cfg.write === 'wb' ? 'line marked dirty' : 'word also written to memory') : 'data come from the cache';
          else if (!res.filled) sub = 'write goes straight to memory (no allocate)';
          else sub = 'block ' + A.hex(res.addr - res.off, 4) + '–' + A.hex(res.addr - res.off + G.block - 1, 4) + ' loaded' + (res.victim ? ', tag 0x' + A.hex(res.victim.tag, tagDigits()) + ' evicted' : '') + (res.writeBack ? ' (dirty: written back)' : '');
          A.fitText(g, sub, px + (nar ? 62 : 72), py + 6, pw - (nar ? 62 : 72), { size: 11.5, bold: true, color: res.writeBack ? T.bad : T.ink });
        } else if (anim) {
          const msg = ['1. split the address', '2. the index selects a set', '3. compare the tags'][phase];
          A.text(g, msg, px, py + 6, { size: 13, bold: true, color: T.accent });
        } else if (!nar) A.text(g, pos >= stream.length ? 'Done.' : 'Press Next access.', px, py + 6, { size: 13, bold: true, color: T.muted });
        py += nar ? 24 : 34;
        if (!nar) {
          A.text(g, 'History (H = hit, M = miss)', px, py, { size: 11, bold: true, color: T.muted });
          py += 14;
        }
        const chipW = nar ? 20 : 50, chipH = nar ? 20 : 32, gap = nar ? 3 : 5;
        const perRow = Math.max(1, Math.floor((pw + gap) / (chipW + gap)));
        stream.forEach((a, i) => {
          const rr = Math.floor(i / perRow), cc = i % perRow;
          const x = px + cc * (chipW + gap), y = py + rr * (chipH + gap);
          if (nar && y + chipH > c.H - 2) return;
          const done = i < outcomes.length;
          const hit = done && outcomes[i] === 'H';
          const now = anim && i === pos;
          const col = !done ? (now ? T.accent : T.line) : hit ? T.good : T.bad;
          A.box(g, x, y, chipW, chipH, col, { r: 4, lw: now ? 2 : 1, alpha: done ? (T.dark ? 0.3 : 0.18) : 0.04 });
          if (nar) A.text(g, done ? outcomes[i] : '', x + chipW / 2, y + chipH / 2, { size: 10.5, bold: true, align: 'center', color: col });
          else {
            A.text(g, (a.write ? 'W' : '') + A.hex(a.addr, 4), x + chipW / 2, y + 10, { size: 9.5, mono: true, align: 'center', color: done || now ? T.ink : T.muted });
            A.text(g, done ? outcomes[i] : now ? '…' : '', x + chipW / 2, y + 23, { size: 11, bold: true, align: 'center', color: col });
          }
        });
        if (!nar) {
          const nr = Math.ceil(stream.length / perRow);
          let qy = py + nr * (chipH + gap) + 18;
          const lines = [
            'Cache: ' + cfg.size + ' B, ' + G.block + '-byte blocks, ' + G.lines + ' lines, ' + (G.ways === 1 ? 'direct-mapped' : G.ways === G.lines ? 'fully associative' : G.ways + '-way set-associative (' + G.sets + ' sets)'),
            'Address split: tag ' + G.tagBits + ' | index ' + G.idxBits + ' | offset ' + G.offBits + ' bits',
            'Memory traffic: ' + C.stats.blockReads + ' block reads, ' + C.stats.writeBacks + ' write-backs, ' + C.stats.wordWrites + ' word writes',
          ];
          if (bumped) lines.push('(Block size raised to ' + G.block + ' B so the cache has at most 16 lines.)');
          lines.forEach((s) => {
            A.fitText(g, s, px, qy, pw, { size: 11, color: T.muted });
            qy += 17;
          });
        }
      }

      function narrate() {
        const G = geo();
        if (badNote) return say(badNote);
        if (anim) {
          const r = anim.res;
          const tagS = '0x' + A.hex(r.tag, tagDigits());
          if (anim.phase === 0) return say('**' + (r.write ? 'Write to ' : 'Read ') + fmtA(r.addr) + '.** The low ' + G.offBits + ' bits are the **offset** (' + r.off + ': the byte inside a ' + G.block + '-byte block)' + (G.idxBits ? ', the next ' + G.idxBits + ' the **index** (' + r.idx + ')' : '') + ', and the top ' + G.tagBits + ' bits the **tag** (' + tagS + ').');
          if (anim.phase === 1) return say(G.idxBits ? 'Index ' + r.idx + ' selects **set ' + r.idx + '**. The block can only live in ' + (G.ways === 1 ? 'that one line' : 'one of its ' + G.ways + ' lines') + '.' : 'Fully associative: there is no index, so the block may be in **any** of the ' + G.lines + ' lines — every one must be checked.');
          if (anim.phase === 2) {
            const n = r.compares.filter((x) => x != null).length;
            return say('Compare tag ' + tagS + ' with the ' + (n ? n + ' valid line' + (n > 1 ? 's' : '') : 'valid lines (there are none)') + ' of the set' + (G.ways > 1 ? ' — all at once, one comparator per way' : '') + '. ' + (r.hit ? 'One matches.' : 'No match.'));
          }
          if (r.hit) return say('**Hit.** ' + (r.write ? (cfg.write === 'wb' ? 'The word is written into the cache line and the line is marked **dirty**; memory is updated later, when the line is evicted.' : 'The word is written into the line **and** to main memory (write-through).') : 'The data are read from the cache in about 1 ns.'));
          if (!r.filled) return say('**Write miss without write-allocate:** the word goes straight to main memory; the cache is not changed.');
          let s = '**Miss.** The whole block ' + A.hex(r.addr - r.off, 4) + '–' + A.hex(r.addr - r.off + G.block - 1, 4) + ' is read from main memory (about 50 ns) into ' + (G.ways > 1 ? 'way ' + r.way + ' of ' : '') + 'set ' + r.idx + '. ';
          if (r.victim) s += 'The set was full, so the block with tag 0x' + A.hex(r.victim.tag, tagDigits()) + ' was evicted (' + (cfg.policy === 'lru' ? 'least recently used' : cfg.policy === 'fifo' ? 'loaded first' : 'chosen at random') + ')' + (r.writeBack ? ' — it was **dirty**, so it was written back to memory first.' : '.');
          else s += 'There was an empty line.';
          if (r.write) s += cfg.write === 'wb' ? ' Then the write marks the line dirty.' : ' The write also goes to memory.';
          return say(s);
        }
        if (pos >= stream.length) {
          const S = C.stats;
          return say('Done: **' + S.hits + ' hits, ' + S.misses + ' misses**, hit ratio ' + (S.accesses ? Math.round((100 * S.hits) / S.accesses) : 0) + ' %. Try another associativity or block size with the same stream and compare.');
        }
        return say('The cache is ' + (pos ? 'ready' : 'empty (all V = 0)') + '. Press **Next access** to follow access ' + (pos + 1) + ' step by step, or play to run the stream.');
      }

      const roA = ctx.readout('Accesses');
      const roH = ctx.readout('Hits / misses');
      const roR = ctx.readout('Hit ratio', { color: 'var(--accent)' });
      const roT = ctx.readout('Average access time');
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          if (loop.running) {
            if (!anim) {
              if (!startAccess()) {
                loop.pause();
              }
            } else {
              anim.u += dt;
              if (anim.u >= DUR[anim.phase]) {
                anim.u = 0;
                anim.phase++;
                if (anim.phase > 3) {
                  finishAccess();
                  if (stopAfter || pos >= stream.length) {
                    stopAfter = false;
                    loop.pause();
                  }
                }
              }
            }
          } else {
            // step button: one phase at a time
            if (!anim) startAccess();
            else {
              anim.phase++;
              anim.u = 0;
              if (anim.phase > 3) finishAccess();
            }
          }
        }
        draw();
        narrate();
        const s = state();
        roA.set(s.pos + ' / ' + s.total);
        roH.set(s.hits + ' / ' + s.misses);
        roR.set(s.pos ? (100 * s.hitRatio).toFixed(0) + ' %' : '—');
        roT.set(s.pos ? s.amat.toFixed(1) + ' ns' : '—');
        ctx.emit(s);
      }, { autoplay: false });
      ctx.playbar(loop, { reset: () => { build(); badNote = ''; }, stepDt: 1 });

      const gC = ctx.group('Cache');
      const segS = ctx.segmented({ label: 'Size (bytes)', options: [32, 64, 128, 256].map((v) => [v, String(v)]), value: cfg.size, group: gC, onChange: (v) => { cfg.size = Number(v); rebuild(); } });
      const segB = ctx.segmented({ label: 'Block (bytes)', options: [4, 8, 16].map((v) => [v, String(v)]), value: cfg.block, group: gC, onChange: (v) => { cfg.block = Number(v); rebuild(); } });
      const segW = ctx.segmented({ label: 'Lines per set', options: [[1, '1 (direct)'], [2, '2-way'], [4, '4-way'], ['full', 'fully assoc.']], value: cfg.ways, group: gC, onChange: (v) => { cfg.ways = v === 'full' ? 'full' : Number(v); rebuild(); } });
      const gP = ctx.group('Policies');
      const segR = ctx.segmented({ label: 'Replacement', options: [['lru', 'LRU'], ['fifo', 'FIFO'], ['random', 'random']], value: cfg.policy, group: gP, onChange: (v) => { cfg.policy = v; rebuild(); } });
      const segWr = ctx.segmented({ label: 'Writes', options: [['wb', 'write-back'], ['wt', 'write-through']], value: cfg.write, group: gP, onChange: (v) => { cfg.write = v; rebuild(); } });
      const tgA = ctx.toggle({ label: 'Write-allocate', value: cfg.allocate, group: gP, onChange: (v) => { cfg.allocate = v; rebuild(); } });
      const gS = ctx.group('Addresses');
      const selP = ctx.select({ label: 'Stream', options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].name]).concat([['custom', 'Your addresses']]), value: preset, group: gS, onChange: (v) => { choose(v); } });
      const ti = A.textInput(gS, 'Your addresses (hex, W = write)', { value: '0100 0104 0200 W0108 0100', placeholder: '0100 0104 W0200', aria: 'Addresses to look up, in hex', width: 230 });
      ctx.button('Use these', () => useTyped(), 'small', null, gS);
      ti.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') useTyped();
      });
      const gR = ctx.group('Run');
      ctx.button('Next access', () => nextAccess(), 'small primary', null, gR);
      ctx.button('Run all', () => { loop.pause(); instant(stream.length); loop.redraw(); }, 'small', null, gR);
      ctx.button('Start again', () => { loop.pause(); build(); badNote = ''; loop.redraw(); }, 'small ghost', 'reset', gR);

      function rebuild() {
        loop.pause();
        build();
        segB.set(cfg.block);
        c.fit();
        loop.redraw();
      }
      function choose(v) {
        preset = v;
        if (v === 'custom') {
          useTyped();
          return;
        }
        stream = PRESETS[v].list;
        badNote = '';
        rebuild();
      }
      function useTyped() {
        const r = A.parseAddresses(ti.input.value, 16);
        custom = r.list.slice(0, 48);
        preset = 'custom';
        if (selP.input) selP.input.value = 'custom';
        stream = custom;
        const clean = (s) => String(s).replace(/[^0-9A-Za-z$:]/g, '').slice(0, 12);
        badNote = r.bad.length ? 'Not understood and skipped: ' + r.bad.slice(0, 4).map((b) => '`' + clean(b) + '`').join(', ') + (r.bad.length > 4 ? ' …' : '') + '. Use hex addresses from 0000 to FFFF (16 bits), e.g. 0100 01A4 W0200.' : '';
        if (!custom.length && !badNote) badNote = 'Type some hex addresses first, e.g. 0100 0104 W0200.';
        rebuild();
        if (badNote) setTimeout(() => { badNote = ''; }, 0);
      }
      function nextAccess() {
        badNote = '';
        if (anim) finishAccess();
        if (pos >= stream.length) {
          loop.redraw();
          return;
        }
        if (EL.settings.get('motion') === 'reduced') {
          instant(1);
          loop.redraw();
          return;
        }
        startAccess();
        stopAfter = true;
        loop.play();
      }
      ctx.onSettings(() => loop.redraw());

      function state() {
        const G = geo();
        const S = C.stats;
        const done = pos; // completed accesses
        // statistics count completed accesses only (an access being animated is already in C.stats)
        let hits = 0;
        for (const ch of outcomes) if (ch === 'H') hits++;
        const misses = done - hits;
        const hr = done ? hits / done : 0;
        return {
          size: cfg.size, block: G.block, ways: cfg.ways, waysN: G.ways, sets: G.sets, lines: G.lines,
          offBits: G.offBits, idxBits: G.idxBits, tagBits: G.tagBits,
          policy: cfg.policy, write: cfg.write, allocate: cfg.allocate, preset,
          pos: done, total: stream.length, hits, misses, hitRatio: hr, amat: T_HIT + (1 - hr) * T_MISS,
          outcomes, done: done >= stream.length, animating: !!anim, phase: anim ? anim.phase : null,
          last: last ? { addr: last.addr, hit: last.hit, tag: last.tag, idx: last.idx, off: last.off, way: last.way, writeBack: last.writeBack, victimTag: last.victim ? last.victim.tag : null } : null,
          blockReads: S.blockReads, writeBacks: S.writeBacks, wordWrites: S.wordWrites,
          dirtyLines: C.sets.flat().filter((l) => l.valid && l.dirty).length,
        };
      }
      return {
        state,
        set(p) {
          loop.pause();
          let re = false;
          if (p.size) { cfg.size = Number(p.size); segS.set(cfg.size); re = true; }
          if (p.block) { cfg.block = Number(p.block); re = true; }
          if (p.ways) { cfg.ways = p.ways === 'full' ? 'full' : Number(p.ways); segW.set(cfg.ways); re = true; }
          if (p.policy) { cfg.policy = p.policy; segR.set(cfg.policy); re = true; }
          if (p.write) { cfg.write = p.write === 'wt' ? 'wt' : 'wb'; segWr.set(cfg.write); re = true; }
          if (p.allocate != null) { cfg.allocate = !!p.allocate; tgA.input.checked = cfg.allocate; re = true; }
          if (p.addresses != null) {
            ti.input.value = String(p.addresses);
            const r = A.parseAddresses(ti.input.value, 16);
            stream = r.list.slice(0, 48);
            preset = 'custom';
            if (selP.input) selP.input.value = 'custom';
            re = true;
          } else if (p.preset && PRESETS[p.preset]) {
            preset = p.preset;
            stream = PRESETS[preset].list;
            if (selP.input) selP.input.value = preset;
            re = true;
          }
          if (re || p.reset) build();
          segB.set(cfg.block);
          c.fit();
          badNote = '';
          if (p.step) instant(p.step | 0);
          if (p.run) instant(stream.length);
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
