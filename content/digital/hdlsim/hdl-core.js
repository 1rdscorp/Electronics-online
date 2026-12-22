/* EL.hdl — core of the HDL simulator: 4-state bit-vector values, the event-driven simulation kernel
 * (time-ordered event queue, delta cycles, Verilog blocking / non-blocking and VHDL signal / variable
 * semantics, resolved drivers) and the waveform model. No DOM: it also runs in Node for the tests.
 *
 *   Values      {a, b, u} planes of up to 32 bits: a=value bits, b=unknown bits, u=uninitialized.
 *               0 = (0,0)  1 = (1,0)  Z = (0,1)  X = (1,1)  U = (1,1) with u=1 (VHDL 'U').
 *               Integers, booleans, enums and times are plain JS numbers.
 *   simulate(model, opts)  runs an elaborated model (see hdl-elab.js) and returns the result.
 *   fmt(sig, v, radix)     formats a value for the waveform, the console and state().
 */
(function () {
  'use strict';
  const EL = (typeof window !== 'undefined' ? window : globalThis).EL;
  const H = (EL.hdl = EL.hdl || {});

  /* ================================================================ errors */
  /** An error with a position in the learner's code. file: 'design' | 'tb'. */
  class HdlError extends Error {
    constructor(msg, ln, col, file) {
      // a message can quote the learner's text: keep it readable when that text is enormous
      super(typeof msg === 'string' && msg.length > 600 ? msg.slice(0, 380) + ' … ' + msg.slice(-120) : msg);
      this.ln = ln || 0;
      this.col = col || 0;
      this.file = file || '';
    }
  }
  H.HdlError = HdlError;
  H.err = (msg, node) => new HdlError(msg, node && node.ln, node && node.col, node && node.file);
  /** White space that is not a plain space: no-break and other spaces that arrive with pasted text. */
  H.isOddSpace = (c) => c === '\u00a0' || c === '\ufeff' || c === '\u200b' || c === '\u202f' || c === '\u3000' || c === '\v' || (c >= '\u2000' && c <= '\u200a');
  /** The message for a character that cannot start any token. */
  H.badChar = function (c) {
    const code = c.charCodeAt(0);
    const hex = 'U+' + code.toString(16).toUpperCase().padStart(4, '0');
    if ('\u201c\u201d\u201e\u00ab\u00bb'.includes(c)) return 'This is a curly quote (' + c + '), probably pasted from a document. Type a straight double quote: "';
    if ('\u2018\u2019'.includes(c)) return 'This is a curly quote (' + c + '), probably pasted from a document. Type a straight single quote: \'';
    if ('\u2013\u2014\u2212'.includes(c)) return 'This is a long dash (' + c + '), probably pasted from a document. Type a plain minus sign: -';
    if (code < 32 || (code >= 127 && code < 160)) return 'There is an invisible control character here (' + hex + '). Delete it.';
    if (code >= 0xd800 && code <= 0xdfff) return 'This symbol can be used only inside strings and comments.';
    if (code > 126) return 'The character `' + c + '` can be used only inside strings and comments: names use the letters a to z, digits and _.';
    return 'Unexpected character `' + c + '`.';
  };
  /** JavaScript ran out of stack: the learner's code is nested very deeply. */
  H.tooDeep = (e) => e instanceof RangeError && /call stack/i.test(e.message);
  H.TOO_DEEP = 'This code is nested too deeply for this simulator: too many parentheses, operators or blocks inside each other. Split it into smaller parts.';

  /* ================================================================ values */
  const MASK = (w) => (w >= 32 ? 0xffffffff : 2 ** w - 1);

  /* Verilog $random: the uniform generator given in IEEE 1364 (so a seed gives the same sequence as
   * other simulators). S = {v: seed as a signed 32-bit number}; S.v is updated, the result returned. */
  const rdv = new DataView(new ArrayBuffer(4));
  H.verilogRandom = function (S) {
    if ((S.v | 0) === 0) S.v = 259341593;
    S.v = (Math.imul(69069, S.v | 0) + 1) | 0;
    rdv.setUint32(0, (((S.v >>> 0) >>> 9) | 0x3f800000) >>> 0);
    let c = rdv.getFloat32(0);
    c = c + c * 0.00000011920928955078125;
    let r = 4294967295 * (c - 1.0) - 2147483648;
    r = ((r + 2147483648) / 4294967295) * 4294967296 - 2147483648;
    return (r >= 0 ? Math.trunc(r) : Math.trunc(r - 1)) | 0;
  };
  const u32 = (x) => x >>> 0;
  /** Any JS number → its low w bits as an unsigned number (handles negatives and > 2^32). */
  function wrap(n, w) {
    if (!isFinite(n)) n = 0;
    n = Math.trunc(n);
    if (n < 0 || n > 0xffffffff) n = ((n % 4294967296) + 4294967296) % 4294967296;
    return u32(n & MASK(w));
  }
  const V = {
    MASK,
    wrap,
    x: (w) => ({ a: MASK(w), b: MASK(w), u: 0 }),
    u: (w) => ({ a: MASK(w), b: MASK(w), u: MASK(w) }),
    z: (w) => ({ a: 0, b: MASK(w), u: 0 }),
    n: (n, w) => ({ a: wrap(n, w), b: 0, u: 0 }),
    known: (v) => v.b === 0,
    /** Number value or null when any bit is unknown. */
    num(v, w, signed) {
      if (v.b) return null;
      if (signed && w > 0 && (v.a / 2 ** (w - 1)) >= 1) return v.a - 2 ** w;
      return v.a;
    },
    /** Resize: truncate or extend (sign-extend when signed; X/Z/U in the sign bit extend too). */
    resize(v, from, to, signed) {
      if (to === from) return v;
      const mt = MASK(to);
      if (to < from) return { a: u32(v.a & mt), b: u32(v.b & mt), u: u32(v.u & mt) };
      if (!signed) return v;
      const top = from - 1;
      const ext = u32(mt & ~MASK(from));
      const sa = (v.a >>> top) & 1, sb = (v.b >>> top) & 1, su = (v.u >>> top) & 1;
      return { a: u32(v.a | (sa ? ext : 0)), b: u32(v.b | (sb ? ext : 0)), u: u32(v.u | (su ? ext : 0)) };
    },
    eq: (p, q) => p.a === q.a && p.b === q.b && p.u === q.u,
    not(v, w) {
      const m = MASK(w);
      return { a: u32((~v.a | v.b) & m), b: v.b, u: v.u };
    },
    and(p, q, w) {
      const m = MASK(w);
      const k0 = (~p.a & ~p.b) | (~q.a & ~q.b);
      const k1 = p.a & ~p.b & q.a & ~q.b;
      const unk = u32(~(k0 | k1) & m);
      return { a: u32((k1 | unk) & m), b: unk, u: u32(unk & (p.u | q.u)) };
    },
    or(p, q, w) {
      const m = MASK(w);
      const k1 = (p.a & ~p.b) | (q.a & ~q.b);
      const k0 = ~p.a & ~p.b & ~q.a & ~q.b;
      const unk = u32(~(k0 | k1) & m);
      return { a: u32((k1 | unk) & m), b: unk, u: u32(unk & (p.u | q.u)) };
    },
    xor(p, q, w) {
      const m = MASK(w);
      const unk = u32((p.b | q.b) & m);
      return { a: u32((((p.a ^ q.a) & ~unk) | unk) & m), b: unk, u: u32(unk & (p.u | q.u)) };
    },
    /** Resolve two drivers bit by bit (std_logic / Verilog wire): Z yields, 0 vs 1 → X, U wins. */
    resolve(p, q, w) {
      const m = MASK(w);
      const pz = p.b & ~p.a, qz = q.b & ~q.a;
      const takeQ = pz & m, takeP = qz & ~pz & m;
      const both = ~pz & ~qz & m;
      const same = both & ~p.b & ~q.b & ~(p.a ^ q.a);
      const bad = both & ~same;
      return {
        a: u32((q.a & takeQ) | (p.a & takeP) | (p.a & same) | bad),
        b: u32((q.b & takeQ) | (p.b & takeP) | bad),
        u: u32((q.u & takeQ) | (p.u & takeP) | (bad & (p.u | q.u))),
      };
    },
    /** Character of bit i: '0' '1' 'Z' 'X' 'U' (VHDL) or lower-case x/z (Verilog, no U). */
    bit(v, i, lang) {
      const a = (v.a >>> i) & 1, b = (v.b >>> i) & 1;
      if (!b) return a ? '1' : '0';
      if (!a) return lang === 'verilog' ? 'z' : 'Z';
      if ((v.u >>> i) & 1 && lang !== 'verilog') return 'U';
      return lang === 'verilog' ? 'x' : 'X';
    },
    bin(v, w, lang) {
      let s = '';
      for (let i = w - 1; i >= 0; i--) s += V.bit(v, i, lang);
      return s;
    },
    /** Parse '01XZU' text (MSB first) into a value of width s.length. */
    fromBits(s) {
      let a = 0, b = 0, u = 0;
      const w = s.length;
      for (let k = 0; k < w; k++) {
        const c = s[k].toUpperCase(), i = w - 1 - k;
        const bit = 2 ** i;
        if (c === '1' || c === 'H') a += bit;
        else if (c === 'Z') b += bit;
        else if (c === 'U') { a += bit; b += bit; u += bit; }
        else if (c === 'X' || c === 'W' || c === '-' || c === '?') { a += bit; b += bit; }
      }
      return { a, b, u };
    },
  };
  H.V = V;

  /* ================================================================ formatting */
  const unknownWord = (v, w, lang) => {
    const m = MASK(w);
    if (v.b === m && v.a === 0) return lang === 'verilog' ? 'z' : 'Z';
    if (lang !== 'verilog' && v.u === m) return 'U';
    return lang === 'verilog' ? 'x' : 'X';
  };
  function hexDigits(v, w, lang, base) {
    const bits = base === 16 ? 4 : 3;
    const n = Math.ceil(w / bits);
    let s = '';
    for (let k = n - 1; k >= 0; k--) {
      const lo = k * bits, hi = Math.min(w, lo + bits);
      const m = MASK(hi - lo) * 2 ** lo;
      const nb = ((v.b / 2 ** lo) & MASK(hi - lo));
      const na = ((v.a / 2 ** lo) & MASK(hi - lo));
      if (!nb) {
        s += na.toString(base).toUpperCase();
        continue;
      }
      const all = MASK(hi - lo);
      const nu = ((v.u / 2 ** lo) & all);
      const isZ = nb === all && na === 0;
      const isX = nb === all && na === all;
      let c;
      if (lang === 'verilog') c = isZ ? 'z' : isX ? 'x' : (na & nb) ? 'X' : 'Z';
      else c = isZ ? 'Z' : isX && nu === all ? 'U' : 'X';
      s += c;
      void m;
    }
    return s;
  }
  /** Format a value of type t (see hdl-elab: {k:'bits', w, signed} | int | bool | enum | time). */
  function fmtVal(t, v, radix, lang) {
    if (v == null) return '';
    switch (t.k) {
      case 'int': return String(v);
      case 'bool': return v ? 'true' : 'false';
      case 'enum': return t.names[v] != null ? t.names[v] : '?';
      case 'time': return fmtTime(v);
      case 'str': return String(v);
      default: break;
    }
    const w = t.w;
    if (t.bit || w === 1) return V.bit(v, 0, lang);
    switch (radix) {
      case 'bin': return V.bin(v, w, lang);
      case 'oct': return hexDigits(v, w, lang, 8);
      case 'hex': return hexDigits(v, w, lang, 16);
      case 'signed': case 'unsigned': case 'dec': {
        if (v.b) return unknownWord(v, w, lang);
        const n = V.num(v, w, radix === 'signed');
        return String(n);
      }
      default: return V.bin(v, w, lang);
    }
  }
  H.fmtVal = fmtVal;
  /** ps → '12.5 ns' style text. */
  function fmtTime(ps) {
    const ns = ps / 1000;
    if (Number.isInteger(ns)) return ns + ' ns';
    return Math.round(ns * 1000) / 1000 + ' ns';
  }
  H.fmtTime = fmtTime;
  H.nsText = (ps) => {
    const ns = ps / 1000;
    return String(Number.isInteger(ns) ? ns : Math.round(ns * 1000) / 1000);
  };

  /* ================================================================ event queue */
  class Heap {
    constructor() { this.h = []; }
    get size() { return this.h.length; }
    peek() { return this.h[0]; }
    push(x) {
      const h = this.h;
      h.push(x);
      let i = h.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (Heap.lt(h[i], h[p])) { [h[i], h[p]] = [h[p], h[i]]; i = p; } else break;
      }
    }
    pop() {
      const h = this.h;
      const top = h[0];
      const last = h.pop();
      if (h.length) {
        h[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < h.length && Heap.lt(h[l], h[m])) m = l;
          if (r < h.length && Heap.lt(h[r], h[m])) m = r;
          if (m === i) break;
          [h[i], h[m]] = [h[m], h[i]];
          i = m;
        }
      }
      return top;
    }
    static lt(x, y) { return x.t < y.t || (x.t === y.t && x.seq < y.seq); }
  }
  H.Heap = Heap;

  /* ================================================================ kernel */
  const LIMITS = {
    deltas: 1000,          // delta cycles in one time step
    activations: 200000,   // process activations in one time step (zero-delay loops in Verilog)
    steps: 1000000,        // instructions in one activation without waiting
    totalSteps: 30000000,  // instructions in one run
    history: 400000,       // waveform changes kept
    wallMs: 2000,          // wall-clock budget
  };
  H.LIMITS = LIMITS;

  /**
   * Run an elaborated model. opts: {limit (ps), trace(fn)}.
   * Returns {endTime, reason ('finish'|'limit'|'idle'|'error'|'failure'), messages, failures,
   *          warnings, error (HdlError|null), deltaMax}.
   */
  H.simulate = function (model, opts = {}) {
    const R = model.R;
    const limit = opts.limit != null ? opts.limit : 1000000;
    const trace = opts.trace || null;
    const sigs = model.sigs, procs = model.procs;
    const heap = new Heap();
    let seq = 0;
    let runnable = [];
    let nextDelta = [];      // transactions to apply in the next delta
    const isVlog = model.lang === 'verilog';
    let deltaWakes = [];     // processes waiting for the next delta (#0, wait for 0 ns)
    let steps = 0;
    let histCount = 0;
    const t0 = Date.now();
    const messages = [];
    let failures = 0;
    let stop = null; // {reason, msg}
    let curProc = null;
    let changeCount = new Map();

    R.now = 0;
    R.deltaId = 1;
    R.messages = messages;
    R.monitor = null;
    R.strobes = [];
    R.vseed = { v: 0 }; // the seed of Verilog's $random without an argument
    let seed = 0x2545f491;
    R.rand = () => {
      // xorshift32: repeatable from run to run
      seed ^= seed << 13; seed >>>= 0;
      seed ^= seed >>> 17;
      seed ^= seed << 5; seed >>>= 0;
      return seed;
    };
    let wbuf = null; // text written by $write that has not had its line break yet
    R.print = (text, sev, ln, file) => {
      if (wbuf) { text = wbuf.text + String(text); wbuf = null; }
      const m = { t: R.now, text: String(text), sev: sev || 'info', ln: ln || 0, file: file || '' };
      const fail = sev === 'error' || sev === 'failure' || /^\s*(\*+\s*)?(fail|error)\b/i.test(m.text);
      if (fail) { failures++; m.fail = true; }
      messages.push(m);
      if (messages.length > 5000) throw new HdlError('More than 5000 console messages: the simulation was stopped. Print less, or shorten the run.', ln, 0, file);
      return m;
    };
    /** Verilog $write: no line break is added, so the text stays pending until one arrives. */
    R.write = (text, ln, file) => {
      const lines = ((wbuf ? wbuf.text : '') + String(text)).split('\n');
      const at = wbuf || { ln, file };
      const rest = lines.pop();
      wbuf = null;
      lines.forEach((l) => R.print(l, 'info', at.ln, at.file));
      if (rest) wbuf = { text: rest, ln: at.ln, file: at.file };
    };
    R.finish = (why) => {
      if (!stop) stop = { reason: why || 'finish' };
    };
    R.rtErr = (msg, ln, file) => new HdlError(msg, ln, 0, file);

    /* --------------------------------------------- signal writes */
    function record(s) {
      if (!s.ht) return;
      const n = s.ht.length;
      if (n && s.ht[n - 1] === R.now) {
        // same time step: keep only the final value
        if (n > 1 && s.ha[n - 2] === s.a && s.hb[n - 2] === s.b && s.hu[n - 2] === s.u) {
          s.ht.pop(); s.ha.pop(); s.hb.pop(); s.hu.pop();
          histCount--;
        } else {
          s.ha[n - 1] = s.a; s.hb[n - 1] = s.b; s.hu[n - 1] = s.u;
        }
        return;
      }
      s.ht.push(R.now); s.ha.push(s.a); s.hb.push(s.b); s.hu.push(s.u);
      if (++histCount > LIMITS.history) throw new HdlError('The waveform grew past ' + LIMITS.history + ' changes: the simulation was stopped. Shorten the run time.');
    }
    function setEff(s, a, b, u) {
      if (s.a === a && s.b === b && s.u === u) return;
      s.la = s.a; s.lb = s.b; s.lu = s.u;
      s.a = a; s.b = b; s.u = u;
      s.ev = R.deltaId;
      record(s);
      if (changeCount) changeCount.set(s, (changeCount.get(s) || 0) + 1);
      if (s.w.length) notify(s);
    }
    H._setEff = setEff;
    /** Write bits under msk (already shifted into place) to a signal or one of its drivers. */
    function write(s, drv, msk, a, b, u) {
      if (s.isNum) return setEff(s, a, 0, 0);
      if (drv >= 0 && s.drv) {
        const d = s.drv[drv];
        d.a = u32((d.a & ~msk) | (a & msk));
        d.b = u32((d.b & ~msk) | (b & msk));
        d.u = u32((d.u & ~msk) | (u & msk));
        let r = s.drv[0];
        for (let k = 1; k < s.drv.length; k++) r = V.resolve(r, s.drv[k], s.width);
        return setEff(s, r.a, r.b, r.u);
      }
      setEff(s, u32((s.a & ~msk) | (a & msk)), u32((s.b & ~msk) | (b & msk)), u32((s.u & ~msk) | (u & msk)));
    }
    H._write = write;

    /* --------------------------------------------- waiting and waking */
    function wake(p) {
      p.epoch++;
      p.waiting = false;
      runnable.push(p);
    }
    function itemFires(it) {
      const nv = it.ex();
      const old = it.old;
      it.old = nv;
      if (typeof nv !== 'object') return nv !== old;
      if (it.edge === 'any') return !(nv.a === old.a && nv.b === old.b && nv.u === old.u);
      const o = (old.b & 1) ? ((old.a & 1) ? 'x' : 'z') : (old.a & 1) ? '1' : '0';
      const n = (nv.b & 1) ? ((nv.a & 1) ? 'x' : 'z') : (nv.a & 1) ? '1' : '0';
      if (o === n) return false;
      if (it.edge === 'pos') return (o === '0') || (n === '1');
      return (o === '1') || (n === '0');
    }
    function notify(s) {
      const ws = s.w;
      const keep = [];
      for (let k = 0; k < ws.length; k++) {
        const wt = ws[k];
        const p = wt.p;
        if (wt.e !== p.epoch || !p.waiting) continue;
        let fire;
        if (p.wkind === 'until') fire = !!p.cond();
        else fire = itemFires(p.items[wt.i]);
        if (fire) wake(p);
        else keep.push(wt);
      }
      s.w = keep;
    }
    function listen(p, list, i) {
      for (const s of list) {
        s.w.push({ p, i, e: p.epoch });
        if (s.w.length > 64 && s.w.length % 64 === 1) s.w = s.w.filter((wt) => wt.e === wt.p.epoch && wt.p.waiting);
      }
    }
    function suspend(p, ins) {
      p.epoch++;
      p.waiting = true;
      switch (ins.w) {
        case 'time': {
          const d = ins.ex();
          if (!(d >= 0)) throw new HdlError('A delay cannot be negative (got ' + fmtTime(d) + ').', ins.ln, 0, ins.file);
          if (d === 0) deltaWakes.push(p);
          else heap.push({ t: R.now + d, seq: seq++, p, e: p.epoch });
          return;
        }
        case 'delta': deltaWakes.push(p); return;
        case 'event':
          p.wkind = 'event';
          p.items = ins.items.map((it) => ({ ex: it.ex, edge: it.edge, old: it.ex() }));
          ins.items.forEach((it, i) => listen(p, it.sigs, i));
          return;
        case 'until':
          p.wkind = 'until';
          p.cond = ins.c;
          listen(p, ins.sigs, 0);
          if (ins.timeout) {
            const d = ins.timeout();
            heap.push({ t: R.now + Math.max(0, d), seq: seq++, p, e: p.epoch });
          }
          return;
        case 'forever':
          p.done = true;
          return;
        default:
          throw new Error('bad wait ' + ins.w);
      }
    }

    /* --------------------------------------------- transactions */
    function schedule(tg, v, delay, mode) {
      // tg: compiled target {w, parts:[{sig, drv, w, at (bit offset in value), off | idx()}]}
      for (const pt of tg.parts) {
        const off = pt.idx ? pt.idx() : pt.off;
        if (off < 0) continue;
        let a, b, u;
        if (pt.sig.isNum) { a = v; b = 0; u = 0; }
        else {
          const m = MASK(pt.w);
          const sh = 2 ** pt.at;
          a = Math.floor(v.a / sh) & m; b = Math.floor(v.b / sh) & m; u = Math.floor(v.u / sh) & m;
          const so = 2 ** off;
          a = u32(a * so); b = u32(b * so); u = u32(u * so);
        }
        const msk = pt.sig.isNum ? 0 : u32(MASK(pt.w) * 2 ** off);
        if (mode === 'now') { write(pt.sig, pt.drv, msk, a, b, u); continue; }
        const tx = { t: R.now + delay, seq: seq++, sig: pt.sig, drv: pt.drv, msk, a, b, u, dead: false, nba: mode === 'nba' };
        if (mode === 'sig' || mode === 'cont' || mode === 'inertial') {
          // a new transaction on a driver deletes its pending ones at the same or later times
          const pend = pt.sig.pend || (pt.sig.pend = []);
          let j = 0;
          for (let k = 0; k < pend.length; k++) {
            const q = pend[k];
            if (q.dead || q.done) continue;
            if (q.drv === tx.drv && (q.msk === tx.msk || (q.msk & tx.msk)) && (q.t > tx.t || (q.t === tx.t))) {
              // the new transaction replaces the pending one on the bits they share (v <= "0000"; v(2) <= '1';)
              const left = u32(q.msk & ~tx.msk);
              if (q.msk === tx.msk || !left) { q.dead = true; continue; }
              q.msk = left;
            }
            if (mode === 'inertial' && q.drv === tx.drv && q.msk === tx.msk && q.t < tx.t && !(q.a === a && q.b === b && q.u === u)) { q.dead = true; continue; }
            pend[j++] = q;
          }
          pend.length = j;
          pend.push(tx);
        } else if (mode === 'append') (pt.sig.pend || (pt.sig.pend = [])).push(tx);
        if (delay === 0) nextDelta.push(tx);
        else heap.push(tx);
      }
    }
    function applyUpdates(list) {
      R.deltaId++;
      let k = 0;
      for (const tx of list) {
        if (tx.dead) continue;
        tx.done = true;
        write(tx.sig, tx.drv, tx.msk, tx.a, tx.b, tx.u);
        // thousands of drivers on one signal make every update slow: keep an eye on the clock here too
        if ((++k & 255) === 0 && Date.now() - t0 > LIMITS.wallMs) throw new HdlError('The simulation took too long and was stopped at t = ' + fmtTime(R.now) + '. Shorten the run time.');
      }
    }

    /* --------------------------------------------- running a process */
    function runProc(p) {
      curProc = p;
      R.proc = p;
      const code = p.code;
      let n = 0;
      for (;;) {
        const ins = code[p.pc];
        if (++n > LIMITS.steps) throw new HdlError('A loop ran more than ' + LIMITS.steps.toLocaleString('en-US') + ' steps without waiting, in ' + p.name + '. Is a loop missing its exit, or an always block / process missing a delay or wait?', ins.ln, 0, ins.file);
        switch (ins.op) {
          case 'asg': {
            if (ins.wave) {
              ins.wave.forEach((el, k) => {
                const d = el.delay ? el.delay() : 0;
                if (!(d >= 0)) throw new HdlError('A delay must not be negative.', ins.ln, 0, ins.file);
                schedule(ins.tgt, el.ex(), d, k === 0 ? (ins.inertial && d > 0 ? 'inertial' : 'sig') : 'append');
              });
            } else {
              const v = ins.ex();
              const mode = ins.mode;
              if (mode === 'blk' || mode === 'var') schedule(ins.tgt, v, 0, 'now');
              else if (mode === 'cont' && !ins.delay) schedule(ins.tgt, v, 0, 'now');
              else schedule(ins.tgt, v, ins.delay ? ins.delay() : 0, mode === 'nba' ? 'nba' : mode === 'cont' ? 'inertial' : 'sig');
            }
            p.pc++;
            break;
          }
          case 'jf': p.pc = ins.c() ? p.pc + 1 : ins.to; break;
          case 'jt': p.pc = ins.c() ? ins.to : p.pc + 1; break;
          case 'jmp': p.pc = ins.to; break;
          case 'case': {
            const s = ins.sel();
            let to = ins.dflt;
            for (let k = 0; k < ins.arms.length; k++) if (ins.arms[k].m(s)) { to = ins.arms[k].to; break; }
            p.pc = to;
            break;
          }
          case 'call':
            ins.fn(p);
            p.pc++;
            if (stop) return n;
            break;
          case 'wait':
            if (ins.w === 'level') {
              if (ins.c()) { p.pc++; break; }
              p.pc++;
              suspend(p, { w: 'until', c: ins.c, sigs: ins.sigs });
              return n;
            }
            p.pc++;
            suspend(p, ins);
            return n;
          case 'halt':
            p.done = true;
            p.waiting = true;
            return n;
          default:
            throw new Error('bad op ' + ins.op);
        }
      }
    }

    /* --------------------------------------------- end of a time step */
    function endOfStep() {
      if (R.strobes.length) {
        const list = R.strobes;
        R.strobes = [];
        list.forEach((f) => f());
      }
      if (R.monitor) {
        // $monitor prints when one of its arguments (other than $time) changes
        const key = R.monitor.fn.key ? R.monitor.fn.key() : R.monitor.fn();
        if (key !== R.monitor.last) {
          R.monitor.last = key;
          R.print(R.monitor.fn(), 'info', R.monitor.ln, R.monitor.file);
        }
      }
    }
    function oscillation(kind) {
      const top = Array.from(changeCount.entries()).sort((x, y) => y[1] - x[1]).slice(0, 3).map((e) => e[0].name);
      return new HdlError('Combinational loop / oscillation at t = ' + fmtTime(R.now) + ': more than ' + kind + ' without time moving on' + (top.length ? '. Signals that keep changing: ' + top.join(', ') : '') + '.', curProc ? curProc.line : 0, 0, curProc ? curProc.file : '');
    }

    /* --------------------------------------------- main loop */
    let error = null;
    let deltaMax = 0;
    try {
      // Verilog declaration initializers (reg x = 0;) are starting values: they apply before any process runs
      if (model.inits && model.inits.length) {
        model.inits.forEach((it) => { it.sig.a = it.v.a; it.sig.b = it.v.b; it.sig.u = it.v.u; });
      }
      // the waveform starts with every signal's initial value
      sigs.forEach((s) => {
        s.ia = s.a; s.ib = s.b; s.iu = s.u;
        if (s.ht) { s.ht = [0]; s.ha = [s.a]; s.hb = [s.b]; s.hu = [s.u]; histCount++; }
      });
      // time 0: every process starts; Verilog declaration initializers arrive as the first updates
      runnable = procs.filter((p) => !p.done);
      runnable.forEach((p) => { p.waiting = false; });
      for (;;) {
        let deltas = 0, acts = 0;
        changeCount = new Map();
        if (trace) trace({ type: 'time', t: R.now });
        while (runnable.length || nextDelta.length || deltaWakes.length) {
          if (runnable.length) {
            const list = runnable;
            runnable = [];
            for (let k = 0; k < list.length; k++) {
              const p = list[k];
              if (p.done) continue;
              if (trace) trace({ type: 'run', p, delta: deltas });
              steps += runProc(p);
              if (stop) break;
              if (++acts > LIMITS.activations) throw oscillation(LIMITS.activations.toLocaleString('en-US') + ' process activations');
              if ((acts & 1023) === 0 && Date.now() - t0 > LIMITS.wallMs) throw new HdlError('The simulation took too long and was stopped at t = ' + fmtTime(R.now) + '. Shorten the run time.');
            }
            if (stop) break;
            if (steps > LIMITS.totalSteps) throw new HdlError('The simulation did too much work (more than ' + LIMITS.totalSteps.toLocaleString('en-US') + ' steps) and was stopped at t = ' + fmtTime(R.now) + '. Shorten the run time.');
            continue;
          }
          // Verilog: #0 (the inactive region) resumes before the non-blocking updates
          if (isVlog && deltaWakes.length) {
            if (++deltas > LIMITS.deltas) throw oscillation(LIMITS.deltas + ' delta cycles');
            deltaWakes.forEach((p) => { p.epoch++; p.waiting = false; runnable.push(p); });
            deltaWakes = [];
            continue;
          }
          // the active region is empty: next delta cycle
          if (++deltas > LIMITS.deltas) throw oscillation(LIMITS.deltas + ' delta cycles');
          const list = nextDelta;
          nextDelta = [];
          if (trace) trace({ type: 'delta', n: deltas, updates: list.filter((x) => !x.dead) });
          applyUpdates(list);
          if (deltaWakes.length) {
            deltaWakes.forEach((p) => { p.epoch++; p.waiting = false; runnable.push(p); });
            deltaWakes = [];
          }
        }
        deltaMax = Math.max(deltaMax, deltas);
        if (stop) break;
        endOfStep();
        if (stop) break;
        if (Date.now() - t0 > LIMITS.wallMs) throw new HdlError('The simulation took too long and was stopped at t = ' + fmtTime(R.now) + '. Shorten the run time.');
        // advance time
        let next = null;
        while (heap.size) {
          const x = heap.peek();
          if ((x.sig && x.dead) || (x.p && x.p.epoch !== x.e)) { heap.pop(); continue; }
          next = x.t;
          break;
        }
        if (next == null) { stop = { reason: 'idle' }; break; }
        if (next > limit) { R.now = limit; stop = { reason: 'limit' }; break; }
        R.now = next;
        R.deltaId++;
        const ups = [];
        while (heap.size && heap.peek().t === next) {
          const x = heap.pop();
          // a delayed Verilog non-blocking update (q <= #2 d) lands in the NBA region of its time step:
          // after the processes that wake at that same time have run
          if (x.sig) { if (!x.dead) (x.nba ? nextDelta : ups).push(x); }
          else if (x.p.epoch === x.e) { x.p.epoch++; x.p.waiting = false; runnable.push(x.p); }
        }
        if (ups.length) {
          if (trace) trace({ type: 'delta', n: 0, updates: ups });
          applyUpdates(ups);
        }
      }
    } catch (e) {
      if (!(e instanceof HdlError)) {
        // a bug in the simulator itself: report it as an error rather than breaking the page
        if (typeof console !== 'undefined') console.error(e);
        error = new HdlError(H.tooDeep(e) ? H.TOO_DEEP : 'Internal simulator error: ' + e.message);
      } else error = e;
      if (curProc && !error.ln) { error.ln = curProc.line; error.file = curProc.file; }
      stop = { reason: 'error' };
    }
    if (wbuf) {
      // an unfinished $write line is shown as it stands
      const w = wbuf;
      wbuf = null;
      try { R.print(w.text, 'info', w.ln, w.file); } catch (e) { /* the console is already full */ }
    }
    const endTime = R.now;
    return {
      endTime,
      reason: stop ? stop.reason : 'idle',
      messages,
      failures,
      error,
      deltaMax,
      steps,
    };
  };

  /* ================================================================ waveform model */
  /** Index of the last history entry at or before time t (−1 if none). */
  function histIndex(s, t) {
    const ht = s.ht;
    let lo = 0, hi = ht.length - 1, ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (ht[mid] <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return ans;
  }
  H.histIndex = histIndex;
  /** Value of signal s at time t (ps): {a,b,u} for bit types, a number otherwise. */
  H.valueAt = function (s, t) {
    const i = histIndex(s, t);
    const a = i < 0 ? s.ia : s.ha[i], b = i < 0 ? s.ib : s.hb[i], u = i < 0 ? s.iu : s.hu[i];
    return s.isNum ? a : { a, b, u };
  };
  /** Text of signal s at time t in a radix (bin / hex / unsigned / signed). */
  H.textAt = function (s, t, radix, lang) {
    return fmtVal(s.type, H.valueAt(s, t), radix || s.radix, lang);
  };
  /** Number of signal s at time t (null if unknown; enums give the literal index). */
  H.numAt = function (s, t, signed) {
    const v = H.valueAt(s, t);
    if (s.isNum) return v;
    return V.num(v, s.width, signed == null ? !!s.type.signed : signed);
  };
  /** Default radix for a signal. */
  H.defaultRadix = function (s) {
    const t = s.type;
    if (t.k !== 'bits') return 'dec';
    if (t.bit || t.w === 1) return 'bin';
    if (t.vk === 'uns' || t.isInt) return t.signed ? 'signed' : 'unsigned';
    if (t.vk === 'sgn' || t.signed) return 'signed';
    return t.w <= 4 ? 'bin' : 'hex';
  };
})();
