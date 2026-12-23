/* Digital → Computer architecture (Stage 5). Shared helpers (EL.archKit) for the pipelining, I/O and
 * memory-hierarchy sims, lesson figures and practice generators:
 *   - A.asm / A.pipeline: a cycle-accurate model of a five-stage pipeline (IF ID EX MEM WB) with
 *     hazard detection, forwarding, three ways of handling branches and an optional shared memory port
 *   - A.cacheGeometry / A.Cache: a cache model (direct-mapped, set-associative, fully associative;
 *     LRU, FIFO or random replacement; write-back or write-through, with or without write-allocate)
 *   - A.VM: a paged virtual memory with a page table, a TLB and LRU page replacement
 *   - A.ioSchedule: cycle-by-cycle CPU activity for polling, interrupt-driven I/O and DMA
 *   - formatting and canvas helpers (theme-aware)
 *   - A.fig: the inline-SVG builder of the lesson figures (EL.memKit.fig plus pipeline, bus and time-bar parts)
 *     and A.pipeFig: a space-time diagram drawn from the result of A.pipeline
 * The models are pure functions/classes so that the verification scripts can run them outside the page.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const A = (EL.archKit = EL.archKit || {});

  /* ================================================================ numbers and text */
  A.hex = (n, d = 1) => (n >>> 0).toString(16).toUpperCase().padStart(d, '0');
  A.bin = (n, w) => (w <= 0 ? '' : (n >>> 0).toString(2).padStart(w, '0').slice(-w));
  A.log2 = (n) => Math.round(Math.log2(n));
  /** 1536 → '1.5 KB', 65536 → '64 KB', 32 → '32 B' (powers of two). */
  A.bytes = (n) => {
    const u = [[2 ** 30, 'GB'], [2 ** 20, 'MB'], [2 ** 10, 'KB']];
    for (const [v, s] of u) if (n >= v) return +(n / v).toPrecision(4) + ' ' + s;
    return n + ' B';
  };
  /** Deterministic pseudo-random numbers (for random replacement, so labs and replays agree). */
  A.lcg = (seed = 12345) => {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  /* ================================================================ the five-stage pipeline */
  const STAGES = (A.STAGES = ['IF', 'ID', 'EX', 'MEM', 'WB']);
  A.STAGE_NAMES = {
    IF: 'instruction fetch',
    ID: 'decode / register read',
    EX: 'execute (ALU)',
    MEM: 'data memory access',
    WB: 'write-back',
  };

  /**
   * Turn a short listing (one instruction per line, our own fixed syntax) into instruction records.
   *   LOAD Rd, [Rs]        STORE Rt, [Rs]        BEQ Ra, Rb, label   BNE Ra, Rb, label
   *   OP Rd, Ra, Rb        OP Rd, Ra, #imm       NOP
   * A record: {text, label, op, cls: 'alu'|'load'|'store'|'branch'|'nop', rd, rs: [..], target}
   * Only used for listings written by the course, never for learner text.
   */
  A.asm = function (lines) {
    const out = [];
    const labels = {};
    lines.forEach((raw) => {
      let s = String(raw).replace(/;.*$/, '').trim();
      let label = null;
      const m = s.match(/^([A-Za-z_]\w*):\s*(.*)$/);
      if (m) {
        label = m[1];
        s = m[2];
      }
      if (!s) return;
      const op = s.split(/\s+/)[0].toUpperCase();
      const args = s.slice(op.length).split(',').map((a) => a.trim()).filter(Boolean);
      const reg = (a) => {
        const r = String(a || '').match(/R(\d+)/i);
        return r ? Number(r[1]) : null;
      };
      const rec = { text: s.replace(/\s+/g, ' ').replace(/^(\w+) /, '$1 '), label, op, rd: null, rs: [], target: null };
      if (op === 'LOAD') {
        rec.cls = 'load';
        rec.rd = reg(args[0]);
        rec.rs = [reg(args[1])];
      } else if (op === 'STORE') {
        rec.cls = 'store';
        rec.rs = [reg(args[0]), reg(args[1])];
      } else if (op === 'BEQ' || op === 'BNE') {
        rec.cls = 'branch';
        rec.rs = [reg(args[0]), reg(args[1])];
        rec.targetLabel = args[2];
      } else if (op === 'NOP') {
        rec.cls = 'nop';
      } else {
        rec.cls = 'alu';
        rec.rd = reg(args[0]);
        rec.rs = args.slice(1).map(reg).filter((r) => r != null);
      }
      rec.rs = rec.rs.filter((r) => r != null);
      if (label) labels[label] = out.length;
      out.push(rec);
    });
    out.forEach((r) => {
      if (r.cls === 'branch') r.target = labels[r.targetLabel] != null ? labels[r.targetLabel] : out.length;
    });
    return out;
  };

  /** Short form of an instruction for narrow screens: 'ADD R2,R1,R3'. */
  A.shortText = (ins) => ins.text.replace(/,\s+/g, ',');

  /**
   * Run a program through the pipeline, one clock cycle at a time.
   * opt: {
   *   forwarding: bool  — forward results from the EX/MEM and MEM/WB registers into EX
   *   branch: 'stall' (stop fetching until the branch is resolved) | 'nt' (predict not taken) | 't' (predict taken, target known at fetch)
   *   taken: bool or function(ins, pc, count) — the real outcome of each branch
   *   unified: bool  — one memory port for instructions and data (structural hazard)
   * }
   * Rules: every source register is needed at the start of EX; an ALU result can be forwarded from the
   * end of EX, a loaded value from the end of MEM; without forwarding a value is read in ID in the cycle
   * its producer is in WB (written in the first half of the cycle, read in the second); branches are
   * resolved at the end of EX.
   * Returns {rows, snaps, total, n, dataBubbles, controlBubbles, structBubbles, flushed, cpi, ideal}.
   *   rows[k] = {k, pc, ins, start, fetch, cells: {t: {stage, kind: 'run'|'stall'|'wait'|'flush'}}, flushed, first: {IF:t, ID:t, …}, done}
   *   snaps[t] = {t, IF, ID, EX, MEM, WB (slot: {r: k} or {b: cause}), ev: [...]} for t = 1 … total
   */
  A.pipeline = function (prog, opt = {}) {
    const fwd = !!opt.forwarding;
    const mode = opt.branch === 'nt' || opt.branch === 't' ? opt.branch : 'stall';
    const outcome = typeof opt.taken === 'function' ? opt.taken : () => opt.taken !== false;
    const unified = !!opt.unified;
    const rows = [];
    const snaps = [null];
    const exCause = []; // cause of the slot that enters EX in each cycle (null = a real instruction)
    let pc = 0;
    let waitStart = null;
    const branchCount = {};
    const real = (s) => s && s.r != null;
    const insOf = (s) => (real(s) ? rows[s.r].ins : null);
    const isBranch = (s) => real(s) && rows[s.r].ins.cls === 'branch';
    const isMem = (s) => real(s) && (rows[s.r].ins.cls === 'load' || rows[s.r].ins.cls === 'store');

    function tryFetch(t, nx, ev) {
      if (pc >= prog.length) return { b: 'end' };
      let why = null;
      if (mode === 'stall' && (isBranch(nx.ID) || isBranch(nx.EX))) why = 'control';
      else if (unified && isMem(nx.MEM)) why = 'structural';
      if (why) {
        if (waitStart == null) waitStart = t;
        ev.push({ type: 'fetchBlocked', why, pc });
        return { b: 'fetch', why };
      }
      const ins = prog[pc];
      const k = rows.length;
      rows.push({ k, pc, ins, start: waitStart != null ? waitStart : t, fetch: t, cells: {}, flushed: false, first: {}, done: false });
      waitStart = null;
      pc = ins.cls === 'branch' && mode === 't' ? ins.target : pc + 1;
      return { r: k };
    }

    // cycle 1
    let cur = { IF: null, ID: { b: 'start' }, EX: { b: 'start' }, MEM: { b: 'start' }, WB: { b: 'start' } };
    {
      const ev = [];
      cur.IF = tryFetch(1, cur, ev);
      cur.ev = ev;
    }
    let t = 1;
    const LIMIT = opt.maxCycles || 400;
    for (; t <= LIMIT; t++) {
      // record where every instruction is during cycle t
      STAGES.forEach((st) => {
        const s = cur[st];
        if (!real(s)) return;
        const row = rows[s.r];
        const prevCell = row.cells[t - 1];
        const kind = prevCell && prevCell.stage === st ? 'stall' : 'run';
        row.cells[t] = { stage: st, kind };
        if (row.first[st] == null) row.first[st] = t;
        if (st === 'WB') row.done = true;
      });
      const ev = cur.ev || [];
      // forwarding used by the instruction in EX during cycle t
      // (The consumer read its registers in ID during cycle t − 1. A producer now in MEM was then in EX,
      // one now in WB was then in MEM: neither had written the register file yet.)
      if (fwd && real(cur.EX)) {
        const c = insOf(cur.EX);
        const pm = insOf(cur.MEM);
        const pw = insOf(cur.WB);
        c.rs.forEach((r) => {
          if (pm && pm.rd === r) ev.push({ type: 'forward', reg: r, from: 'EX/MEM', src: cur.MEM.r, dst: cur.EX.r });
          else if (pw && pw.rd === r) ev.push({ type: 'forward', reg: r, from: 'MEM/WB', src: cur.WB.r, dst: cur.EX.r });
        });
      }
      // hazard check in ID
      let stall = false;
      let stallInfo = null;
      // branch resolution at the end of EX
      let flush = false;
      let redirect = null;
      if (isBranch(cur.EX)) {
        const br = rows[cur.EX.r];
        const n = (branchCount[br.pc] = (branchCount[br.pc] || 0) + 1);
        const tk = !!outcome(br.ins, br.pc, n);
        br.taken = tk;
        const next = tk ? br.ins.target : br.pc + 1;
        if (mode === 'stall') {
          pc = next;
          ev.push({ type: 'resolve', taken: tk, row: br.k, mode });
        } else {
          const predicted = mode === 't';
          if (predicted !== tk) {
            flush = true;
            redirect = next;
          }
          ev.push({ type: 'resolve', taken: tk, row: br.k, mode, mispredict: predicted !== tk });
        }
      }
      if (!flush && real(cur.ID)) {
        const c = insOf(cur.ID);
        for (const r of c.rs) {
          const pe = insOf(cur.EX);
          const pm = insOf(cur.MEM);
          if (pe && pe.rd === r) {
            if (!fwd || pe.cls === 'load') {
              stall = true;
              stallInfo = { reg: r, prod: cur.EX.r, where: 'EX', load: pe.cls === 'load' };
              break;
            }
            continue; // the newest value comes from the EX stage: forwarded next cycle
          }
          if (pm && pm.rd === r && !fwd) {
            stall = true;
            stallInfo = { reg: r, prod: cur.MEM.r, where: 'MEM', load: pm.cls === 'load' };
            break;
          }
        }
        if (stall) ev.push(Object.assign({ type: 'stall', row: cur.ID.r }, stallInfo));
      }
      snaps[t] = Object.assign({ t }, cur, { ev });

      // ---- the clock edge: compute the occupancy of cycle t + 1
      const nx = { WB: cur.MEM, MEM: cur.EX, ev: [] };
      if (flush) {
        const fl = [];
        if (real(cur.ID)) {
          rows[cur.ID.r].flushed = true;
          rows[cur.ID.r].cells[t + 1] = { stage: 'flush', kind: 'flush' };
          fl.push(cur.ID.r);
          nx.EX = { b: 'flush' };
        } else nx.EX = cur.ID;
        if (real(cur.IF)) {
          rows[cur.IF.r].flushed = true;
          rows[cur.IF.r].cells[t + 1] = { stage: 'flush', kind: 'flush' };
          fl.push(cur.IF.r);
          nx.ID = { b: 'flush' };
        } else nx.ID = cur.IF || { b: 'fetch' };
        nx.ev.push({ type: 'flushed', rows: fl });
        pc = redirect;
        waitStart = null;
        nx.IF = tryFetch(t + 1, nx, nx.ev);
      } else if (stall) {
        nx.EX = { b: 'data' };
        nx.ID = cur.ID;
        nx.IF = real(cur.IF) ? cur.IF : tryFetch(t + 1, nx, nx.ev);
      } else {
        nx.EX = cur.ID;
        nx.ID = cur.IF;
        nx.IF = tryFetch(t + 1, nx, nx.ev);
      }
      exCause[t + 1] = real(nx.EX) ? null : nx.EX.b === 'fetch' ? 'fetch:' + (nx.EX.why || 'control') : nx.EX.b;
      cur = nx;
      const busy = STAGES.some((st) => real(cur[st]));
      if (!busy && pc >= prog.length) break;
    }
    // the last cycle in which an instruction is in WB
    let total = 0;
    rows.forEach((r) => {
      if (r.first.WB) total = Math.max(total, r.first.WB);
      // waiting cells before the fetch
      for (let c = r.start; c < r.fetch; c++) r.cells[c] = { stage: 'wait', kind: 'wait' };
    });
    snaps.length = total + 1;
    const lastEX = total - 2;
    let dataBubbles = 0, controlBubbles = 0, structBubbles = 0, flushSlots = 0;
    for (let c = 3; c <= lastEX; c++) {
      const cause = exCause[c];
      if (!cause) continue;
      if (cause === 'data') dataBubbles++;
      else if (cause === 'flush') flushSlots++;
      else if (cause === 'fetch:structural') structBubbles++;
      else controlBubbles++; // waiting for a branch (or running past the end before a redirect)
    }
    const n = rows.filter((r) => r.done).length;
    const flushed = rows.filter((r) => r.flushed).length;
    return {
      rows, snaps, total, n, flushed, dataBubbles, controlBubbles, structBubbles, flushSlots,
      ideal: n ? STAGES.length - 1 + n : 0,
      cpi: n ? total / n : 0,
      opt: { forwarding: fwd, branch: mode, unified },
    };
  };

  /** Stalls between a producer and a consumer that is `gap` instructions later (0 = right after it). */
  A.depStalls = (producer, gap, forwarding) => {
    // producer: 'alu' | 'load'
    if (forwarding) return producer === 'load' && gap === 0 ? 1 : 0;
    return Math.max(0, 2 - gap);
  };

  /* ================================================================ caches */
  /**
   * Geometry of a cache. size and block in bytes; ways: 1 (direct-mapped), 2, 4 … or 'full'.
   * Returns {size, block, lines, ways, sets, offBits, idxBits, tagBits, addrBits}.
   */
  A.cacheGeometry = function (size, block, ways, addrBits = 16) {
    const lines = Math.max(1, Math.floor(size / block));
    const w = ways === 'full' || ways === 0 ? lines : Math.min(lines, ways);
    const sets = Math.max(1, Math.floor(lines / w));
    const offBits = A.log2(block);
    const idxBits = A.log2(sets);
    return { size, block, lines, ways: w, full: w === lines && lines > 1, sets, offBits, idxBits, tagBits: addrBits - offBits - idxBits, addrBits };
  };
  A.splitAddress = function (addr, geo) {
    const off = addr & (geo.block - 1);
    const idx = (addr >>> geo.offBits) & (geo.sets - 1);
    const tag = addr >>> (geo.offBits + geo.idxBits);
    return { off, idx, tag };
  };

  /** A cache with state. cfg: {size, block, ways, policy: 'lru'|'fifo'|'random', write: 'wb'|'wt', allocate: bool, addrBits, seed} */
  A.Cache = function (cfg) {
    const geo = A.cacheGeometry(cfg.size, cfg.block, cfg.ways, cfg.addrBits || 16);
    const policy = cfg.policy || 'lru';
    const wb = (cfg.write || 'wb') === 'wb';
    const allocate = cfg.allocate !== false;
    const rnd = A.lcg(cfg.seed || 2024);
    const C = { geo, policy, write: wb ? 'wb' : 'wt', allocate };
    let time = 0;
    C.reset = () => {
      C.sets = Array.from({ length: geo.sets }, () => Array.from({ length: geo.ways }, () => ({ valid: false, tag: 0, dirty: false, loaded: -1, used: -1, base: null })));
      C.stats = { accesses: 0, hits: 0, misses: 0, reads: 0, writes: 0, blockReads: 0, wordWrites: 0, writeBacks: 0 };
      time = 0;
    };
    C.reset();
    /** One access; returns a full account of what happened. */
    C.access = function (addr, isWrite) {
      addr = addr & ((1 << geo.addrBits) - 1);
      time++;
      const { off, idx, tag } = A.splitAddress(addr, geo);
      const set = C.sets[idx];
      const S = C.stats;
      S.accesses++;
      if (isWrite) S.writes++;
      else S.reads++;
      const res = { addr, write: !!isWrite, off, idx, tag, hit: false, way: -1, victim: null, writeBack: false, filled: false, wroteThrough: false, compares: set.map((l) => (l.valid ? l.tag === tag : null)) };
      let way = set.findIndex((l) => l.valid && l.tag === tag);
      if (way >= 0) {
        res.hit = true;
        res.way = way;
        S.hits++;
        const l = set[way];
        l.used = time;
        if (isWrite) {
          if (wb) l.dirty = true;
          else {
            S.wordWrites++;
            res.wroteThrough = true;
          }
        }
        return res;
      }
      S.misses++;
      if (isWrite && !allocate) {
        S.wordWrites++;
        res.wroteThrough = true;
        return res;
      }
      // choose a victim: an empty line first, then by the replacement policy
      way = set.findIndex((l) => !l.valid);
      if (way < 0) {
        if (policy === 'fifo') way = set.reduce((b, l, i) => (l.loaded < set[b].loaded ? i : b), 0);
        else if (policy === 'random') way = Math.floor(rnd() * set.length);
        else way = set.reduce((b, l, i) => (l.used < set[b].used ? i : b), 0);
        const v = set[way];
        res.victim = { tag: v.tag, dirty: v.dirty, base: v.base };
        if (v.dirty) {
          S.writeBacks++;
          res.writeBack = true;
        }
      }
      const l = set[way];
      l.valid = true;
      l.tag = tag;
      l.base = addr - off;
      l.loaded = l.used = time;
      l.dirty = false;
      S.blockReads++;
      res.filled = true;
      res.way = way;
      if (isWrite) {
        if (wb) l.dirty = true;
        else {
          S.wordWrites++;
          res.wroteThrough = true;
        }
      }
      return res;
    };
    return C;
  };

  /**
   * Parse a typed address list: hex (0x1A4, 1A4h, $1A4, or bare 01A4 unless o.bare === 'dec'; then bare
   * numbers are decimal), separated by spaces or commas;
   * a leading W (or w:) marks a write, R a read. Returns {list: [{addr, write}], bad: [tokens]}.
   * Learner text is only matched against these patterns, never evaluated.
   */
  A.parseAddresses = function (text, addrBits = 16, o = {}) {
    const bareHex = o.bare !== 'dec'; // bare numbers are hex unless o.bare === 'dec'
    const list = [];
    const bad = [];
    const max = 2 ** addrBits;
    String(text || '')
      .split(/[\s,;]+/)
      .filter(Boolean)
      .slice(0, 200)
      .forEach((tok) => {
        let s = tok.trim();
        let write = false;
        const m = s.match(/^([RrWw]):?(.+)$/);
        if (m && /^[RrWw]:?[0-9A-Fa-fx$]/.test(s) && !/^[0-9]/.test(s)) {
          write = /w/i.test(m[1]);
          s = m[2];
        }
        let v = NaN;
        if (/^0x[0-9a-f]+$/i.test(s)) v = parseInt(s.slice(2), 16);
        else if (/^\$[0-9a-f]+$/i.test(s)) v = parseInt(s.slice(1), 16);
        else if (/^[0-9a-f]+h$/i.test(s)) v = parseInt(s.slice(0, -1), 16);
        else if (/^[0-9]+$/.test(s) && !bareHex) v = parseInt(s, 10);
        else if (/^[0-9a-f]+$/i.test(s)) v = parseInt(s, 16);
        if (!isFinite(v) || v < 0 || v >= max) bad.push(tok);
        else list.push({ addr: v, write });
      });
    return { list, bad };
  };

  /* ================================================================ virtual memory */
  /**
   * A paged virtual memory: 16-bit virtual addresses, 4 KB pages (VPN = top 4 bits, 12-bit offset),
   * `frames` physical page frames, a page table with valid/dirty bits and a small fully associative
   * TLB with LRU replacement. Page replacement: LRU over the frames.
   * cfg: {frames, tlbSize, resident: [[vpn, frame], …], dirty: [vpn…]}
   */
  A.VM = function (cfg) {
    const V = { offBits: 12, vpnBits: 4, frames: cfg.frames || 8, tlbSize: cfg.tlbSize || 4 };
    let time = 0;
    V.reset = () => {
      time = 0;
      V.pt = Array.from({ length: 1 << V.vpnBits }, (_, vpn) => ({ vpn, valid: false, frame: null, dirty: false, used: -1 }));
      V.frameOf = Array.from({ length: V.frames }, () => null); // vpn held by each frame
      V.tlb = [];
      V.stats = { accesses: 0, tlbHits: 0, tlbMisses: 0, faults: 0, writeBacks: 0 };
      (cfg.resident || []).forEach(([vpn, f], i) => {
        V.pt[vpn].valid = true;
        V.pt[vpn].frame = f;
        V.pt[vpn].used = -100 + i; // older than anything the program touches
        V.frameOf[f] = vpn;
      });
      (cfg.dirty || []).forEach((vpn) => (V.pt[vpn].dirty = true));
      (cfg.tlb || []).forEach((vpn, i) => {
        if (V.pt[vpn].valid) V.tlb.push({ vpn, frame: V.pt[vpn].frame, used: -50 + i });
      });
    };
    V.reset();
    /** Translate one access. Returns the steps taken: {va, vpn, off, tlbHit, ptValid, fault, victim, frame, pa, …}. */
    V.access = function (va, isWrite) {
      time++;
      va &= 0xffff;
      const vpn = va >>> V.offBits;
      const off = va & ((1 << V.offBits) - 1);
      V.stats.accesses++;
      const r = { va, vpn, off, write: !!isWrite, tlbHit: false, ptValid: false, fault: false, victim: null, freeFrame: false, tlbEvict: null };
      let e = V.tlb.find((x) => x.vpn === vpn);
      if (e) {
        r.tlbHit = true;
        V.stats.tlbHits++;
      } else {
        V.stats.tlbMisses++;
        const pte = V.pt[vpn];
        r.ptValid = pte.valid;
        if (!pte.valid) {
          r.fault = true;
          V.stats.faults++;
          let f = V.frameOf.indexOf(null);
          if (f >= 0) r.freeFrame = true;
          else {
            // LRU frame
            let best = 0;
            for (let i = 1; i < V.frames; i++) if (V.pt[V.frameOf[i]].used < V.pt[V.frameOf[best]].used) best = i;
            f = best;
            const old = V.pt[V.frameOf[f]];
            r.victim = { vpn: old.vpn, dirty: old.dirty, frame: f };
            if (old.dirty) V.stats.writeBacks++;
            old.valid = false;
            old.frame = null;
            old.dirty = false;
            V.tlb = V.tlb.filter((x) => x.vpn !== old.vpn);
          }
          V.frameOf[f] = vpn;
          pte.valid = true;
          pte.frame = f;
          pte.dirty = false;
        }
        // load the translation into the TLB
        if (V.tlb.length >= V.tlbSize) {
          let bi = 0;
          V.tlb.forEach((x, i) => {
            if (x.used < V.tlb[bi].used) bi = i;
          });
          r.tlbEvict = V.tlb[bi].vpn;
          V.tlb.splice(bi, 1);
        }
        e = { vpn, frame: pte.frame, used: time };
        V.tlb.push(e);
      }
      e.used = time;
      const pte = V.pt[vpn];
      pte.used = time;
      if (isWrite) pte.dirty = true;
      r.frame = pte.frame;
      r.pa = (pte.frame << V.offBits) | off;
      return r;
    };
    return V;
  };

  /* ================================================================ I/O transfer modes */
  /* A device delivers N bytes, one every P clock cycles, through a one-byte data register with a
   * ready flag (handshake: it cannot put the next byte there before the previous one was taken, so a
   * CPU that is too slow holds the device up). The CPU's own program uses instructions of `ins`
   * cycles and accepts an interrupt only at the end of an instruction. Costs, in clock cycles:
   *   poll   — one pass of the status-polling loop (read status, test, branch)
   *   copy   — reading the data register and storing the byte (polling)
   *   ins    — one instruction of the CPU's own program
   *   entry  — interrupt entry (save PC and flags, fetch the vector); the data register is read `readAt` cycles into the routine
   *   isr    — body of the interrupt service routine for one byte
   *   exit   — return from interrupt
   *   setup  — programming the DMA controller */
  A.IO_COST = { poll: 4, copy: 6, ins: 3, entry: 6, isr: 10, exit: 4, readAt: 2, setup: 12 };
  /**
   * Cycle-by-cycle schedule of one block transfer. mode: 'poll' | 'irq' | 'dma'; dma: 'steal' | 'burst'.
   * Returns {segs:[{a,b,kind}] (CPU activity over [a,b): work poll copy entry isr exit setup stolen burst),
   * arrive[k], read[k], accept[k] (irq), done (cycle at which the CPU knows the block is in memory),
   * cost (CPU cycles not spent on the program up to done), frac = cost/done, ideal = N·P, held}.
   */
  A.ioSchedule = function (o) {
    const C = Object.assign({}, A.IO_COST, o.cost || {});
    const N = o.N, P = o.P, mode = o.mode, burst = o.dma === 'burst';
    const segs = [];
    const put = (t, kind) => {
      const l = segs[segs.length - 1];
      if (l && l.kind === kind && l.b === t) l.b = t + 1;
      else segs.push({ a: t, b: t + 1, kind });
    };
    const span = (a, n, kind) => {
      for (let i = 0; i < n; i++) put(a + i, kind);
    };
    const arrive = [], read = [], accept = [];
    let a = P; // arrival time of the byte the device is offering now
    let k = 0;
    let t = 0;
    const took = (r) => {
      // byte k is taken from the data register in cycle r
      arrive.push(a);
      read.push(r);
      a = Math.max(a + P, r + 1);
      k++;
    };
    const LIMIT = 400000;
    if (mode === 'poll') {
      while (k < N && t < LIMIT) {
        const ready = a <= t; // the status register is read in the first cycle of the pass
        span(t, C.poll, 'poll');
        t += C.poll;
        if (ready) {
          took(t);
          span(t, C.copy, 'copy');
          t += C.copy;
        }
      }
    } else if (mode === 'irq') {
      let left = C.ins;
      let boundary = false; // true right after RETI: the CPU checks for interrupts before the next instruction
      while (k < N && t < LIMIT) {
        if (boundary && a < t) {
          accept.push(t);
          span(t, C.entry, 'entry');
          t += C.entry;
          took(t + C.readAt);
          span(t, C.isr, 'isr');
          t += C.isr;
          span(t, C.exit, 'exit');
          t += C.exit;
          left = C.ins;
          boundary = true;
          continue;
        }
        put(t, 'work');
        t++;
        left--;
        boundary = left === 0;
        if (boundary) left = C.ins;
      }
    } else {
      span(0, C.setup, 'setup');
      t = C.setup;
      let left = C.ins;
      let irqAt = null; // end-of-block interrupt raised in this cycle
      let holding = false;
      let boundary = true;
      while (t < LIMIT) {
        if (boundary && irqAt != null && irqAt < t) break;
        if (k < N && (a <= t || holding)) {
          // the DMA controller owns the bus in this cycle
          if (burst) holding = true;
          if (a <= t) {
            took(t);
            if (k === N) {
              irqAt = t + 1;
              holding = false;
            }
          }
          put(t, burst ? 'burst' : 'stolen');
          t++;
          boundary = false;
          continue;
        }
        put(t, 'work');
        t++;
        left--;
        boundary = left === 0;
        if (boundary) left = C.ins;
      }
      accept.push(t);
      span(t, C.entry, 'entry');
      t += C.entry;
      span(t, C.isr, 'isr');
      t += C.isr;
      span(t, C.exit, 'exit');
      t += C.exit;
    }
    const done = t;
    let cost = 0;
    segs.forEach((sg) => {
      if (sg.kind !== 'work') cost += sg.b - sg.a;
    });
    return { mode, dma: o.dma, N, P, C, segs, arrive, read, accept, done, cost, frac: done ? cost / done : 0, ideal: N * P, held: arrive.length ? arrive[arrive.length - 1] - N * P : 0 };
  };
  /** What a schedule is doing in cycle t (for narration). */
  A.ioAt = (sch, t) => {
    for (const sg of sch.segs) if (t >= sg.a && t < sg.b) return sg.kind;
    return t >= sch.done ? 'free' : 'work';
  };

  /* ================================================================ canvas helpers */
  const TH = () => EL.theme();
  /** Color of each pipeline stage (theme-aware). */
  A.stageColor = (st) => {
    const t = TH();
    return { IF: t.digital, ID: t.field, EX: t.analog, MEM: t.good, WB: t.dark ? '#2dd4bf' : '#0d9488' }[st] || t.muted;
  };
  A.rgba = (c, a) => EL.blocksKit.rgba(c, a);
  /** Hatched rectangle (stall cells, bubbles). */
  A.hatch = function (g, x, y, w, h, color, o = {}) {
    if (w <= 0 || h <= 0) return;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.strokeStyle = A.rgba(color, o.alpha || 0.55);
    g.lineWidth = o.lw || 1.1;
    g.beginPath();
    const st = o.step || 6;
    for (let xx = x - h; xx < x + w + h; xx += st) {
      g.moveTo(xx, y + h);
      g.lineTo(xx + h, y);
    }
    g.stroke();
    g.restore();
  };
  /** Box with a tinted fill and a colored border. */
  A.box = function (g, x, y, w, h, color, o = {}) {
    const t = TH();
    const D = EL.draw;
    g.save();
    D.roundRect(g, x, y, w, h, o.r == null ? 6 : o.r);
    g.fillStyle = o.fill || A.rgba(color, o.alpha != null ? o.alpha : t.dark ? 0.24 : 0.13);
    g.fill();
    if (o.dash) g.setLineDash(o.dash);
    g.strokeStyle = o.stroke || color;
    g.lineWidth = o.lw || 1.4;
    g.stroke();
    g.restore();
  };
  /** Text that is shortened with an ellipsis to fit maxW. Returns the drawn width. */
  A.fitText = function (g, text, x, y, maxW, o = {}) {
    const t = TH();
    const size = o.size || 12;
    g.save();
    g.font = (o.bold ? '600 ' : '') + size + 'px ' + (o.mono ? t.mono : t.font);
    let s = String(text);
    if (g.measureText(s).width > maxW) {
      while (s.length > 1 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1);
      s += '…';
    }
    g.fillStyle = o.color || t.ink;
    g.textAlign = o.align || 'left';
    g.textBaseline = o.baseline || 'middle';
    g.fillText(s, x, y);
    const w = g.measureText(s).width;
    g.restore();
    return w;
  };
  /** Plain text (no sub/superscript parsing, so underscores and carets are safe). */
  A.text = function (g, text, x, y, o = {}) {
    const t = TH();
    g.save();
    g.font = (o.bold ? '600 ' : '') + (o.size || 12) + 'px ' + (o.mono ? t.mono : t.font);
    g.fillStyle = o.color || t.ink;
    g.textAlign = o.align || 'left';
    g.textBaseline = o.baseline || 'middle';
    if (o.bg) {
      const w = g.measureText(String(text)).width;
      const sx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
      const s = o.size || 12;
      g.fillStyle = o.bg;
      EL.draw.roundRect(g, sx - 3, y - s * 0.65 - 1, w + 6, s * 1.3 + 2, 4);
      g.fill();
      g.fillStyle = o.color || t.ink;
    }
    g.fillText(String(text), x, y);
    const w = g.measureText(String(text)).width;
    g.restore();
    return w;
  };
  A.measure = function (g, text, size, o = {}) {
    const t = TH();
    g.save();
    g.font = (o.bold ? '600 ' : '') + size + 'px ' + (o.mono ? t.mono : t.font);
    const w = g.measureText(String(text)).width;
    g.restore();
    return w;
  };
  /** Clickable regions: {x, y, w, h, …}. */
  A.hit = (hits, p) => {
    for (let i = hits.length - 1; i >= 0; i--) {
      const r = hits[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r;
    }
    return null;
  };
  /** A labeled text input inside a control group. Returns {wrap, input}. */
  A.textInput = function (group, label, o = {}) {
    const h = EL.util.h;
    const input = h('input.q-input', { type: 'text', value: o.value || '', spellcheck: 'false', autocomplete: 'off', 'aria-label': o.aria || label, placeholder: o.placeholder || '' });
    input.style.width = o.width || '100%';
    input.style.minWidth = '0';
    const wrap = h('label.ctl', h('span.ctl-label', label), input);
    wrap.style.flex = o.flex || '1 1 260px';
    wrap.style.maxWidth = o.maxWidth || '460px';
    group.appendChild(wrap);
    return { wrap, input };
  };
  /** Ease 0..1. */
  A.ease = (x) => {
    const k = Math.max(0, Math.min(1, x));
    return k * k * (3 - 2 * k);
  };

  /* ================================================================ lesson figures
   * A.fig(width, height, ariaLabel) -> builder b: the inline-SVG builder of the memory lessons (EL.memKit.fig,
   * itself EL.semiKit.fig: wire, line, path, rect, circle, poly, text with _{sub} and ^{sup}, arrow, dot, axes,
   * curve, panel, block, bar, busline, gate, cells, steps, busv, dim, num, raw, svg …) plus the parts the
   * architecture figures share, so that all figures of the folder have one look. Colors are CSS variables only.
   *   b.S                                   color of each pipeline stage (b.S.IF … b.S.WB), as in the sims
   *   b.tint(x, y, w, h, c, o)              box filled with a tint of its border color; o: {fop, w, r, dash}
   *   b.lines(x, y, [text…], o)             several lines of text; o as b.text plus {lh}
   *   b.route(points, o)                    polyline that ends in an arrowhead; o: {c, w, head, dash}
   *   b.hat(x, y, w, h, c, o)               diagonal hatching inside a rectangle; o: {step, w, op}
   *   b.stage(x, y, w, h, st, sub)          a pipeline stage box in its color with its name (and a second line)
   *   b.preg(x, y, h, name, o) -> {in, out, clk}   pipeline register: a tall bar with a clock wedge, name on top
   *   b.mux(x, y, h, o) -> {out, in(k, n)}  multiplexer (a trapezoid that narrows to the right); o: {w}
   *   b.alu(x, y, h, o) -> {a, b, out}      ALU outline, inputs on the left
   *   b.seg(x, y, w, h, c, text, o)         one segment of a time bar; o: {fop, tc, sz, hat, mono}
   *   b.tag(x, y, text, c, o)               small filled label (white-on-color), centered at (x, y)
   */
  const STAGE_C = (A.STAGE_C = {
    IF: 'var(--c-digital)', ID: 'var(--c-field)', EX: 'var(--c-analog)', MEM: 'var(--c-good)',
    WB: 'color-mix(in srgb, var(--c-good) 60%, var(--c-digital))',
  });
  A.fig = function (W, H, aria) {
    const b = EL.memKit.fig(W, H, aria);
    const C = b.C;
    b.S = STAGE_C;
    const r1 = (v) => Math.round(v * 10) / 10;
    b.tint = (x, y, w, h, c, q) => {
      q = q || {};
      b.rect(x, y, w, h, { fill: c, fop: q.fop == null ? 0.14 : q.fop, c: q.line || c, w: q.w == null ? 1.8 : q.w, r: q.r == null ? 5 : q.r, dash: q.dash });
    };
    b.lines = (x, y, arr, q) => {
      q = q || {};
      const lh = q.lh || Math.round((q.sz || 13) * 1.32);
      arr.forEach((t, i) => b.text(x, y + i * lh, t, q));
    };
    b.route = (pts, q) => {
      q = q || {};
      const n = pts.length;
      if (n > 2) b.wire(pts.slice(0, n - 1), { c: q.c || C.ink, w: q.w || 2, dash: q.dash });
      b.arrow(pts[n - 2][0], pts[n - 2][1], pts[n - 1][0], pts[n - 1][1], q);
    };
    b.hat = (x, y, w, h, c, q) => {
      q = q || {};
      let d = '';
      for (let k = -h + 3; k < w; k += q.step || 6) {
        const t0 = Math.max(0, -k), t1 = Math.min(h, w - k);
        if (t1 - t0 < 1) continue;
        d += 'M' + r1(x + k + t0) + ',' + r1(y + h - t0) + 'L' + r1(x + k + t1) + ',' + r1(y + h - t1);
      }
      b.path(d, { c: c || C.muted, w: q.w || 1.3, op: q.op == null ? 0.7 : q.op, cap: 'butt' });
    };
    b.stage = (x, y, w, h, st, sub) => {
      const c = STAGE_C[st];
      b.tint(x, y, w, h, c, { fop: 0.1, w: 2.2, r: 9 });
      b.text(x + w / 2, y + 23, st, { sz: 15.5, b: 2, c });
      if (sub) b.text(x + w / 2, y + 41, sub, { sz: 12.5, b: 0, c: C.muted });
    };
    b.preg = (x, y, h, name, q) => {
      q = q || {};
      const w = q.w || 20;
      b.rect(x, y, w, h, { fill: C.panel, c: C.ink, w: 2.2, r: 2 });
      b.wire([[x + 3.5, y + h], [x + w / 2, y + h - 10], [x + w - 3.5, y + h]], { c: C.ink, w: 1.6 });
      if (name) b.text(x + w / 2, y - 9, name, { sz: q.sz || 12.5, b: 2, mono: 1 });
      return { in: [x, y + h / 2], out: [x + w, y + h / 2], clk: [x + w / 2, y + h] };
    };
    b.mux = (x, y, h, q) => {
      q = q || {};
      const w = q.w || 30;
      b.poly([[x, y], [x + w, y + h * 0.18], [x + w, y + h * 0.82], [x, y + h]], { fill: C.panel, c: q.c || C.ink, w: 2 });
      return { out: [x + w, y + h / 2], in: (k, n) => [x, y + (h * (k + 0.75)) / (n + 0.5)] };
    };
    b.alu = (x, y, h, q) => {
      q = q || {};
      const w = q.w || 64, c = q.c || STAGE_C.EX;
      b.poly([[x, y], [x + w, y + h * 0.28], [x + w, y + h * 0.72], [x, y + h], [x, y + h * 0.62], [x + 13, y + h / 2], [x, y + h * 0.38]], { fill: C.panel, c, w: 2.2 });
      b.text(x + w / 2 + 7, y + h / 2 + 5, 'ALU', { sz: 14, b: 2, c });
      return { a: [x, y + h * 0.19], b: [x, y + h * 0.81], out: [x + w, y + h / 2] };
    };
    b.seg = (x, y, w, h, c, text, q) => {
      q = q || {};
      b.rect(x, y, w, h, { fill: c, fop: q.fop == null ? 0.2 : q.fop, c: q.line || c, w: q.w == null ? 1.6 : q.w, r: q.r == null ? 3 : q.r, dash: q.dash });
      if (q.hat) b.hat(x, y, w, h, c, { op: 0.55 });
      if (text) b.text(x + w / 2, y + h / 2 + (q.sz || 12.5) * 0.36, text, { sz: q.sz || 12.5, c: q.tc || C.ink, b: q.b == null ? 1 : q.b, mono: q.mono });
    };
    b.tag = (x, y, text, c, q) => {
      q = q || {};
      const sz = q.sz || 12;
      const w = q.w || String(text).length * sz * 0.6 + 12;
      b.rect(x - w / 2, y - sz * 0.75, w, sz * 1.5, { fill: c, c: 'none', w: 0, r: 4 });
      b.text(x, y + sz * 0.36, text, { sz, b: 2, c: C.page, mono: q.mono });
    };
    return b;
  };

  /**
   * Space-time (pipeline) diagram as an SVG string, drawn from the result of A.pipeline: one row per instruction,
   * one column per clock cycle. A cell holds the stage name; a hatched cell is a cycle in which the instruction
   * is held in the same stage (a stall), a dashed empty cell a fetch that has to wait, ✕ a flushed instruction.
   * o: {label (aria), cell (46), labelW, forward (draw the forwarding paths the model used),
   *     rings: [{row, cycle, c}] (outline cells), edge: {after (cycle), text, c} (dashed line at the end of a cycle),
   *     band: {cycle, text, c} (outline one whole column), note (a line of text under the legend),
   *     minW, padBottom, after(b, geo) (extra drawing; geo: {X(cycle), Y(row), cw, ch, W, H, bottom})}
   */
  A.pipeFig = function (res, o = {}) {
    const cw = o.cell || 46, ch = 30, top = 36;
    const rows = res.rows, N = res.total;
    const txt = (r) => (r.ins.label ? r.ins.label + ': ' : '') + r.ins.text;
    const lw = o.labelW || Math.max(132, Math.max(...rows.map((r) => txt(r).length)) * 7.6 + 22);
    const fwd = [];
    if (o.forward) res.snaps.forEach((sn) => sn && sn.ev.forEach((e) => e.type === 'forward' && fwd.push(Object.assign({ t: sn.t }, e))));
    const has = { stall: false, wait: false, flush: false };
    rows.forEach((r) => Object.keys(r.cells).forEach((k) => (has[r.cells[k].kind] = true)));
    const legend = [];
    if (has.stall) legend.push(['stall', 'held in the same stage (stall)']);
    if (has.wait) legend.push(['wait', 'fetch has to wait']);
    if (has.flush) legend.push(['flush', 'flushed']);
    if (fwd.some((e) => e.from === 'EX/MEM')) legend.push(['fx', 'forwarded from EX/MEM']);
    if (fwd.some((e) => e.from === 'MEM/WB')) legend.push(['fm', 'forwarded from MEM/WB']);
    const bottom = top + rows.length * ch;
    const W = Math.max(lw + N * cw + 12, o.minW || 0);
    const H = bottom + (legend.length ? 34 : 8) + (o.note ? 22 : 0) + (o.edge || o.band ? 20 : 0) + (o.padBottom || 0);
    const b = A.fig(W, H, o.label || 'Pipeline diagram: one row per instruction, one column per clock cycle');
    const C = b.C;
    const X = (c) => lw + (c - 1) * cw, Y = (i) => top + i * ch;
    b.text(8, top - 13, 'clock cycle', { a: 'l', sz: 12, b: 0, c: C.muted });
    for (let c = 1; c <= N; c++) b.text(X(c) + cw / 2, top - 13, String(c), { sz: 12.5, mono: 1, b: 0, c: C.muted });
    const swatch = (kind, x, y, w, h, col, name) => {
      if (kind === 'stall') {
        b.hat(x, y, w, h, col, { op: 0.5 });
        b.rect(x, y, w, h, { c: col, w: 1.4, r: 5, dash: '4 3' });
        if (name) b.text(x + w / 2, y + h / 2 + 4.5, name, { sz: 12.5, b: 1, halo: 1 });
      } else if (kind === 'wait') b.rect(x, y, w, h, { c: C.muted, w: 1.4, r: 5, dash: '3 3' });
      else if (kind === 'flush') {
        b.rect(x, y, w, h, { c: C.bad, w: 1.6, r: 5 });
        b.text(x + w / 2, y + h / 2 + 4.5, '✕', { sz: 13, b: 2, c: C.bad });
      }
    };
    rows.forEach((r, i) => {
      const y = Y(i);
      b.text(8, y + ch / 2 + 4.5, txt(r), { a: 'l', sz: 12.5, mono: 1, b: r.flushed ? 0 : 1, c: r.flushed ? C.muted : C.ink });
      Object.keys(r.cells).forEach((ck) => {
        const c = Number(ck);
        if (c > N) return;
        const cell = r.cells[c];
        const x = X(c) + 2.5, yy = y + 2, w = cw - 5, h = ch - 4;
        if (cell.kind === 'run') {
          const col = STAGE_C[cell.stage];
          b.rect(x, yy, w, h, { fill: col, fop: 0.16, c: col, w: 1.6, r: 5 });
          b.text(x + w / 2, yy + h / 2 + 4.5, cell.stage, { sz: 12.5, b: 2 });
        } else swatch(cell.kind, x, yy, w, h, STAGE_C[cell.stage], cell.stage);
      });
    });
    (o.rings || []).forEach((q) => b.rect(X(q.cycle) + 0.5, Y(q.row), cw - 1, ch, { c: q.c || C.bad, w: 2.4, r: 7 }));
    if (o.band) {
      const q = o.band;
      b.rect(X(q.cycle) - 1, top - 3, cw + 2, bottom - top + 6, { c: q.c || C.accent, w: 2, r: 8, dash: '6 4' });
      b.text(X(q.cycle) + cw / 2, bottom + 20, q.text, { sz: 12.5, c: q.c || C.accent, a: q.a });
    }
    if (o.edge) {
      const q = o.edge, x = X(q.after + 1);
      b.line(x, top - 4, x, bottom + 6, { c: q.c || C.bad, w: 2, dash: '6 4', cap: 'butt' });
      b.text(x, bottom + 20, q.text, { sz: 12.5, c: q.c || C.bad, a: q.a });
    }
    // forwarding: from the pipeline register behind the producer into the EX cell of the user, along the column edge
    fwd.forEach((e) => {
      const x = X(e.t), y1 = Y(e.src) + ch / 2, y2 = Y(e.dst) + ch / 2;
      const col = e.from === 'EX/MEM' ? C.accent : C.good;
      b.wire([[x - 3, y1], [x, y1], [x, y2]], { c: col, w: 2.4 });
      b.arrow(x - 1, y2, x + 9, y2, { c: col, w: 2.4, head: 8 });
      b.dot(x - 3, y1, { r: 3.4, c: col });
    });
    const yExtra = bottom + (o.edge || o.band ? 20 : 0);
    if (legend.length) {
      let x = 8;
      const y = yExtra + 12;
      legend.forEach(([kind, t]) => {
        if (kind === 'fx' || kind === 'fm') {
          const col = kind === 'fx' ? C.accent : C.good;
          b.dot(x + 3, y + 8, { r: 3.4, c: col });
          b.arrow(x + 3, y + 8, x + 26, y + 8, { c: col, w: 2.4, head: 8 });
        } else swatch(kind, x, y, 26, 17, kind === 'stall' ? STAGE_C.ID : C.muted);
        b.text(x + 33, y + 13, t, { a: 'l', sz: 12, b: 0, c: C.muted });
        x += 33 + t.length * 6.3 + 22;
      });
    }
    if (o.note) b.text(8, yExtra + (legend.length ? 34 : 8) + 13, o.note, { a: 'l', sz: 12, b: 0, c: C.muted });
    if (o.after) o.after(b, { X, Y, cw, ch, W, H, bottom, top, lw });
    return b.svg();
  };
})();
