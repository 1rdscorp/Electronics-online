/* Digital → Microcontrollers (Stage 8). Shared helpers (EL.mcuKit) for the lessons on microprocessor
 * systems, microcontrollers, interfacing and displays:
 *   - numbers: hex and binary formatting, a byte typed as hex, binary, decimal or a character
 *   - the address-decoding model: a '138-style 3-to-8 decoder (inputs C B A on three address lines,
 *     enables G1, /G2A, /G2B) selecting memory and I/O chips; used by the bus-cycle and decoder-designer
 *     sims, the practice sets and the lab
 *   - serial frames: UART, I²C and SPI bit sequences
 *   - seven-segment patterns
 *   - small UI helpers: hit testing on a canvas, a text field in the control row, a little CSS
 * Learner text is parsed here, never evaluated.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const MK = (EL.mcuKit = EL.mcuKit || {});

  /* ------------------------------------------------------------ numbers */
  MK.hex = (n, d = 2) => (n >>> 0).toString(16).toUpperCase().padStart(d, '0');
  MK.bin = (n, w = 8) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  MK.bin4 = (n, w = 8) => MK.bin(n, w).replace(/(\d{4})(?=\d)/g, '$1 ');
  MK.range = (a, b, d = 4) => MK.hex(a, d) + '–' + MK.hex(b, d);
  /** Bytes as a word: 4 → '4 B', 2048 → '2K', 65536 → '64K'. */
  MK.size = (n) => (n >= 1024 && n % 1024 === 0 ? n / 1024 + 'K' : n + ' B');

  /**
   * A byte typed by the learner: '0x41', '41h', '$41', '0b0100 0001', '%01000001', '65', "'A'" or a single
   * character 'A'. Returns {ok, value, how} (how: 'hex' | 'bin' | 'dec' | 'char').
   */
  MK.parseByte = function (text) {
    const raw = String(text == null ? '' : text);
    const s = raw.trim();
    if (!s) return { ok: false };
    let m;
    const fin = (v, how) => (v >= 0 && v <= 255 ? { ok: true, value: v, how } : { ok: false, tooBig: true });
    if ((m = s.match(/^'(.)'$/)) || (m = s.match(/^"(.)"$/))) return fin(m[1].charCodeAt(0), 'char');
    const t = s.replace(/[\s_]/g, '');
    if ((m = t.match(/^(?:0x|\$)([0-9a-f]{1,2})$/i)) || (m = t.match(/^([0-9a-f]{1,2})h$/i))) return fin(parseInt(m[1], 16), 'hex');
    if ((m = t.match(/^(?:0b|%)([01]{1,8})$/i)) || (m = t.match(/^([01]{8})$/))) return fin(parseInt(m[1], 2), 'bin');
    if ((m = t.match(/^(\d{1,3})$/))) return fin(parseInt(m[1], 10), 'dec');
    if (raw.length === 1 && raw.charCodeAt(0) < 128) return fin(raw.charCodeAt(0), 'char');
    return { ok: false };
  };
  /** A 16-bit address typed in hex: '8000', '0x8000', '$8000', '8000h'. */
  MK.parseAddr = function (text) {
    const t = String(text == null ? '' : text).trim().replace(/[\s_]/g, '');
    const m = t.match(/^(?:0x|\$)?([0-9a-f]{1,4})h?$/i);
    if (!m) return null;
    return parseInt(m[1], 16);
  };
  /** Printable name of a byte as a character, or ''. */
  MK.charOf = (v) => (v >= 33 && v <= 126 ? "'" + String.fromCharCode(v) + "'" : v === 32 ? 'space' : '');

  /* ------------------------------------------------------------ address decoding ('138-style) */
  /*
   * cfg = {
   *   k: lowest decoder input line (A = A_k, B = A_{k+1}, C = A_{k+2}); the decoder splits the 64K space
   *      into blocks of 2^k bytes,
   *   g1: 'hi' or a line number (active-high enable), g2a, g2b: 'lo' or a line number (active-low enables),
   *   chips: [{id, name, kind: 'ROM'|'RAM'|'IO', size (bytes, a power of two), out: 0..7 or null}]
   * }
   */
  MK.CHIP_COLORS = { ram0: 'electron', ram1: 'field', io: 'analog', rom: 'good' };
  MK.chipCol = (t, c) => t[MK.CHIP_COLORS[c.id]] || t.accent;
  MK.presets = {
    full: {
      title: 'Memory fully decoded, 8K blocks',
      k: 13, g1: 'hi', g2a: 'lo', g2b: 'lo',
      chips: [
        { id: 'ram0', name: 'RAM 0', kind: 'RAM', size: 8192, out: 0 },
        { id: 'ram1', name: 'RAM 1', kind: 'RAM', size: 8192, out: 1 },
        { id: 'io', name: 'I/O port', kind: 'IO', size: 4, out: 4 },
        { id: 'rom', name: 'ROM', kind: 'ROM', size: 8192, out: 7 },
      ],
    },
    partial: {
      title: 'Partial decoding: A15 ignored',
      k: 12, g1: 'hi', g2a: 'lo', g2b: 'lo',
      chips: [
        { id: 'ram0', name: 'RAM 0', kind: 'RAM', size: 4096, out: 0 },
        { id: 'ram1', name: 'RAM 1', kind: 'RAM', size: 4096, out: 1 },
        { id: 'io', name: 'I/O port', kind: 'IO', size: 4, out: 5 },
        { id: 'rom', name: 'ROM', kind: 'ROM', size: 4096, out: 7 },
      ],
    },
    small: {
      title: '2K blocks, A15 and A14 on the enables',
      k: 11, g1: 'hi', g2a: 15, g2b: 14,
      chips: [
        { id: 'ram0', name: 'RAM 0', kind: 'RAM', size: 2048, out: 0 },
        { id: 'ram1', name: 'RAM 1', kind: 'RAM', size: 2048, out: 1 },
        { id: 'io', name: 'I/O port', kind: 'IO', size: 4, out: 6 },
        { id: 'rom', name: 'ROM', kind: 'ROM', size: 2048, out: 7 },
      ],
    },
  };
  MK.cloneCfg = (c) => ({ k: c.k, g1: c.g1, g2a: c.g2a, g2b: c.g2b, chips: c.chips.map((x) => Object.assign({}, x)) });
  MK.preset = (id) => MK.cloneCfg(MK.presets[id] || MK.presets.full);

  /** Required address bits from the enables: {req: {line: 0|1}, never: bool}. */
  MK.enableReq = function (cfg) {
    const req = {};
    let never = false;
    const need = (src, level) => {
      if (src === 'hi' || src === 'lo') {
        if ((src === 'hi' ? 1 : 0) !== level) never = true;
        return;
      }
      const L = Number(src);
      if (req[L] != null && req[L] !== level) never = true;
      req[L] = level;
    };
    need(cfg.g1, 1);
    need(cfg.g2a, 0);
    need(cfg.g2b, 0);
    return { req, never };
  };
  MK.isEnabled = function (cfg, a) {
    const { req, never } = MK.enableReq(cfg);
    if (never) return false;
    for (const L in req) if (((a >> L) & 1) !== req[L]) return false;
    return true;
  };
  /** What happens at address a: {en, y, chips: [index…], offset (inside the first chip)}. */
  MK.select = function (cfg, a) {
    a &= 0xffff;
    const en = MK.isEnabled(cfg, a);
    const y = en ? (a >> cfg.k) & 7 : null;
    const chips = [];
    if (en) cfg.chips.forEach((c, i) => c.out === y && chips.push(i));
    const c0 = chips.length ? cfg.chips[chips[0]] : null;
    const block = 1 << cfg.k;
    return { en, y, chips, offset: c0 ? a & (Math.min(c0.size, block) - 1) : null };
  };
  /** Everything the designer shows about a configuration. */
  MK.analyse = function (cfg) {
    const block = 1 << cfg.k;
    const top = cfg.k + 2;
    const { req, never } = MK.enableReq(cfg);
    const checked = Object.keys(req).map(Number).sort((a, b) => b - a);
    const ignoredHigh = [];
    for (let L = 15; L > top; L--) if (req[L] == null) ignoredHigh.push(L);
    let base0 = 0;
    for (const L in req) if (req[L]) base0 |= 1 << L;
    const byOut = {};
    cfg.chips.forEach((c) => {
      if (c.out != null) byOut[c.out] = (byOut[c.out] || 0) + 1;
    });
    const chips = cfg.chips.map((c) => {
      const lines = Math.round(Math.log2(c.size));
      if (c.out == null || never) return Object.assign({}, c, { lines, connected: c.out != null, first: null, images: 0, fold: 0, unreachable: 0, conflict: false, ignored: [] });
      const lo = base0 | (c.out << cfg.k);
      const span = Math.min(c.size, block);
      const fold = c.size < block ? block / c.size : 1;
      const images = Math.pow(2, ignoredHigh.length) * fold;
      // address lines this chip ignores: inside the block above its own lines, and the unchecked high lines
      const ignored = [];
      for (let L = cfg.k - 1; L >= lines; L--) ignored.push(L);
      ignoredHigh.forEach((L) => ignored.push(L));
      ignored.sort((a, b) => b - a);
      return Object.assign({}, c, {
        lines, connected: true, first: [lo, lo + span - 1], images, fold,
        unreachable: c.size > block ? c.size - block : 0, conflict: byOut[c.out] > 1, ignored,
      });
    });
    // owner of each 256-byte page (for the map bar): -1 free, -2 conflict, i chip, and whether it is the primary image
    const pages = new Int8Array(256).fill(-1);
    const primary = new Uint8Array(256);
    let free = 0;
    for (let p = 0; p < 256; p++) {
      const a = p << 8;
      const s = MK.select(cfg, a);
      if (!s.chips.length) {
        free += 256;
        continue;
      }
      pages[p] = s.chips.length > 1 ? -2 : s.chips[0];
      const c = chips[s.chips[0]];
      if (c.first && a >= (c.first[0] & 0xff00) && a <= c.first[1]) primary[p] = 1;
    }
    return {
      block, top, req, never, checked, ignoredHigh, chips, pages, primary, free,
      full: !never && ignoredHigh.length === 0 && chips.every((c) => !c.connected || (c.fold <= 1 && !c.unreachable)),
      conflicts: chips.filter((c) => c.conflict).length,
    };
  };
  /** Text of an enable source: 'hi' → '1 (+V)', 'lo' → '0 (GND)', 15 → 'A15'. */
  MK.srcName = (s) => (s === 'hi' ? '+V (1)' : s === 'lo' ? 'GND (0)' : 'A' + s);

  /* ------------------------------------------------------------ serial frames */
  /** UART frame, LSB first. o: {bits: 7|8, parity: 'none'|'even'|'odd', stop: 1|2}. Returns slots [{k, v, i}]. */
  MK.uart = function (byte, o = {}) {
    const bits = o.bits || 8;
    const out = [{ k: 'start', v: 0 }];
    let ones = 0;
    for (let i = 0; i < bits; i++) {
      const v = (byte >> i) & 1;
      ones += v;
      out.push({ k: 'd', i, v });
    }
    if (o.parity === 'even' || o.parity === 'odd') out.push({ k: 'p', v: o.parity === 'even' ? ones & 1 : (ones & 1) ^ 1 });
    for (let s = 0; s < (o.stop || 1); s++) out.push({ k: 'stop', v: 1 });
    return out;
  };
  /**
   * I²C write or read of one data byte. Returns slots: {k:'S'} start, {k:'a', i, v} address bits,
   * {k:'rw', v}, {k:'ack', v, by}, {k:'d', i, v, by}, {k:'P'} stop. by = who drives SDA in that slot.
   */
  MK.i2c = function (addr7, rw, data, o = {}) {
    const out = [{ k: 'S', by: 'master' }];
    for (let i = 6; i >= 0; i--) out.push({ k: 'a', i, v: (addr7 >> i) & 1, by: 'master' });
    out.push({ k: 'rw', v: rw ? 1 : 0, by: 'master' });
    const present = o.present !== false;
    out.push({ k: 'ack', v: present ? 0 : 1, by: present ? 'slave' : 'none' });
    if (present) {
      const by = rw ? 'slave' : 'master';
      for (let i = 7; i >= 0; i--) out.push({ k: 'd', i, v: (data >> i) & 1, by });
      // a write is acknowledged by the slave; a read ends with a NACK from the master
      out.push(rw ? { k: 'ack', v: 1, by: 'master', nack: true } : { k: 'ack', v: 0, by: 'slave' });
    }
    out.push({ k: 'P', by: 'master' });
    return out;
  };
  MK.i2cAddrByte = (addr7, rw) => ((addr7 & 0x7f) << 1) | (rw ? 1 : 0);
  /** SPI mode → {cpol, cpha}. */
  MK.spiMode = (m) => ({ cpol: (m >> 1) & 1, cpha: m & 1 });

  /* ------------------------------------------------------------ seven segments */
  MK.SEG7 = {
    0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
    A: 'abcefg', B: 'cdefg', C: 'adef', D: 'bcdeg', E: 'adefg', F: 'aefg', '-': 'g', ' ': '',
  };
  /** Segment byte with bit 0 = a … bit 6 = g (bit 7 = dp, off). activeLow inverts it (common anode). */
  MK.segByte = function (ch, activeLow) {
    const segs = MK.SEG7[String(ch).toUpperCase()] || '';
    let v = 0;
    'abcdefg'.split('').forEach((s, i) => {
      if (segs.indexOf(s) >= 0) v |= 1 << i;
    });
    return activeLow ? ~v & 0xff : v;
  };

  /* ------------------------------------------------------------ UI helpers */
  MK.hit = function (hits, p) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const r = hits[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r;
    }
    return null;
  };
  MK.hover = function (c, getHits) {
    c.cv.addEventListener('pointermove', (e) => {
      const p = c.pos(e);
      c.cv.style.cursor = MK.hit(getHits(), p) ? 'pointer' : '';
    });
  };
  /** A text field in the sim's control row. o: {label, value, placeholder, width, maxlength, group, check(text) → bool, onCommit(text)} */
  MK.field = function (ctx, o) {
    const h = EL.util.h;
    const inp = h('input', { type: 'text', value: o.value == null ? '' : String(o.value), spellcheck: 'false', autocomplete: 'off', 'aria-label': o.aria || o.label, placeholder: o.placeholder || '', maxlength: String(o.maxlength || 12) });
    if (o.width) inp.style.width = o.width + 'px';
    const wrap = h('label.ctl.mcu-field', h('span.ctl-label', o.label), inp);
    (o.group || ctx.controlsEl).appendChild(wrap);
    const valid = () => !o.check || o.check(inp.value);
    inp.addEventListener('input', () => inp.classList.toggle('bad', !valid()));
    const commit = () => {
      if (valid() && o.onCommit) o.onCommit(inp.value);
    };
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commit();
      }
    });
    inp.addEventListener('change', commit);
    wrap.input = inp;
    wrap.set = (v) => {
      inp.value = String(v);
      inp.classList.remove('bad');
    };
    return wrap;
  };
  /**
   * NPN transistor symbol at (x, y), circle radius s, base on the left, collector up, emitter down.
   * o: {color, on (glow)}. Returns the lead ends {b, c, e} where wires attach (the meter cannot see the
   * transistor itself: give each lead a D.meterPin).
   */
  MK.npn = function (g, x, y, s, t, o = {}) {
    const col = o.color || t.wire;
    const bx = x - s * 0.3, cx = x + s * 0.42;
    g.save();
    if (o.on) {
      g.fillStyle = MK.rgbaGlow(t);
      g.beginPath();
      g.arc(x, y, s * 1.5, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = col;
    g.fillStyle = t.simBg;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(x, y, s, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.lineCap = 'round';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(x - s - 10, y);
    g.lineTo(bx, y);
    g.moveTo(bx, y - s * 0.22);
    g.lineTo(cx, y - s * 0.62);
    g.lineTo(cx, y - s - 10);
    g.moveTo(bx, y + s * 0.22);
    g.lineTo(cx, y + s * 0.62);
    g.lineTo(cx, y + s + 10);
    g.stroke();
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(bx, y - s * 0.55);
    g.lineTo(bx, y + s * 0.55);
    g.stroke();
    // emitter arrow
    const a = Math.atan2(s * 0.4, cx - bx);
    const tx = cx - 1, ty = y + s * 0.62 - 0.5;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(tx, ty);
    g.lineTo(tx - 7 * Math.cos(a - 0.45), ty - 7 * Math.sin(a - 0.45));
    g.lineTo(tx - 7 * Math.cos(a + 0.45), ty - 7 * Math.sin(a + 0.45));
    g.closePath();
    g.fill();
    g.restore();
    return { b: [x - s - 10, y], c: [cx, y - s - 10], e: [cx, y + s + 10] };
  };
  MK.rgbaGlow = (t) => EL.blocksKit.rgba(t.glow, t.dark ? 0.28 : 0.35);

  /** Colour from the palette by name, with a fallback. */
  MK.col = (t, name) => t[name] || t.accent;

  if (!document.getElementById('mcu-kit-css')) {
    const st = document.createElement('style');
    st.id = 'mcu-kit-css';
    st.textContent =
      '.mcu-field input{font:500 15px var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:9px;min-height:40px;padding:0 10px;width:110px}' +
      '.mcu-field input.bad{border-color:var(--bad);outline-color:var(--bad)}';
    document.head.appendChild(st);
  }
})();
