/* Electronics Online — QR code generator (Stage 6).
 *
 * A small QR code encoder written from scratch (ISO/IEC 18004, Model 2), with no dependencies.
 * It is used to show the progress transfer code, so another device can scan it with its camera.
 *
 *   EL.qr.encode(text, {ecc: 'M'})   -> {size, modules, version, ecc, mask, mode}, or null when the
 *                                       text is too long for version 40. modules[y][x] is true for dark.
 *   EL.qr.svg(text, {ecc: 'M', margin: 4, dark: '#000', light: '#fff', title: 'QR code', size})
 *                                    -> SVG string, or null. `size` (px) sets width/height; leave it
 *                                       out to size the SVG with CSS. light: 'none' leaves no background.
 *   EL.qr.fits(text, ecc = 'M')      -> boolean
 *   EL.qr.capacity(ecc = 'M')        -> most UTF-8 bytes that fit in byte mode at version 40
 *                                       (L 2953, M 2331, Q 1663, H 1273)
 *
 * What it does:
 *   - one segment per code, in the most compact mode that covers the whole text: numeric (digits
 *     only), alphanumeric (0-9 A-Z space $%*+-./:, about 1.4 times denser than bytes) or byte (UTF-8);
 *   - the smallest version (1-40) that holds the text at the chosen error correction level (L, M, Q, H);
 *   - Reed-Solomon error correction over GF(256) (polynomial 0x11D) with the standard block tables;
 *   - all eight masks, each scored with the four standard penalty rules; the lowest score wins.
 * Advanced options for tests: {mask: 0-7} forces a mask, {minVersion: 1-40} sets the smallest version.
 * Keep a light margin (quiet zone) of 4 modules around the code; phones need it to find the code.
 */
(function () {
  'use strict';
  const EL = (window.EL = window.EL || {});

  /* ----------------------------------------------------------------- tables */
  // Index 0 of each row is unused (versions start at 1). Rows: L, M, Q, H.
  const ECC_PER_BLOCK = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  ];
  const NUM_BLOCKS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
  ];
  const LEVELS = { L: 0, M: 1, Q: 2, H: 3 };
  const LEVEL_NAMES = ['L', 'M', 'Q', 'H'];
  const FORMAT_LEVEL = [1, 0, 3, 2]; // the two error-correction bits in the format information

  const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  const MODES = {
    numeric: { name: 'numeric', indicator: 1, countBits: [10, 12, 14] },
    alnum: { name: 'alphanumeric', indicator: 2, countBits: [9, 11, 13] },
    byte: { name: 'byte', indicator: 4, countBits: [8, 16, 16] },
  };
  const countBits = (mode, ver) => mode.countBits[ver < 10 ? 0 : ver < 27 ? 1 : 2];

  const level = (ecc) => {
    const e = LEVELS[String(ecc == null ? 'M' : ecc).toUpperCase()];
    return e == null ? 1 : e;
  };

  /** Modules left for data and error correction after the function patterns. */
  function rawModules(ver) {
    let r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const n = Math.floor(ver / 7) + 2;
      r -= (25 * n - 10) * n - 55;
      if (ver >= 7) r -= 36;
    }
    return r;
  }
  const dataCodewords = (ver, e) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[e][ver] * NUM_BLOCKS[e][ver];

  /** Centre coordinates of the alignment patterns (rows and columns are the same list). */
  function alignmentPositions(ver) {
    if (ver === 1) return [];
    const n = Math.floor(ver / 7) + 2;
    const step = Math.floor((ver * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
    const out = [6];
    for (let pos = ver * 4 + 10; out.length < n; pos -= step) out.splice(1, 0, pos);
    return out;
  }

  /* ---------------------------------------------------------- Reed-Solomon */
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const gmul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

  const generators = {};
  /** Generator polynomial (x - a^0)(x - a^1)...(x - a^(n-1)), highest power first, leading 1 left out. */
  function generator(n) {
    if (generators[n]) return generators[n];
    const g = new Uint8Array(n);
    g[n - 1] = 1;
    let root = 1;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        g[j] = gmul(g[j], root);
        if (j + 1 < n) g[j] ^= g[j + 1];
      }
      root = gmul(root, 2);
    }
    return (generators[n] = g);
  }

  function rsRemainder(data, gen) {
    const n = gen.length;
    const r = new Uint8Array(n);
    for (let i = 0; i < data.length; i++) {
      const f = data[i] ^ r[0];
      r.copyWithin(0, 1);
      r[n - 1] = 0;
      if (f) {
        const lf = LOG[f];
        for (let j = 0; j < n; j++) if (gen[j]) r[j] ^= EXP[LOG[gen[j]] + lf];
      }
    }
    return r;
  }

  /* -------------------------------------------------------------- segments */
  function utf8(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c >= 0xd800 && c < 0xdc00 && i + 1 < str.length) {
        const d = str.charCodeAt(i + 1);
        if (d >= 0xdc00 && d < 0xe000) {
          c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
          i++;
        }
      }
      if (c >= 0xd800 && c < 0xe000) c = 0xfffd; // a lone surrogate becomes the replacement character
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }

  /** Bits are kept as an array of 0/1 values: simple, and fast enough for 23,648 bits. */
  function put(bits, value, len) {
    for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  }

  /** One segment for the whole text, in the most compact mode that covers every character, or null
   *  when the text is longer than any QR code can hold (7089 digits is the most at version 40-L). */
  function makeSegment(text) {
    text = String(text == null ? '' : text);
    if (text.length > 7089) return null;
    const bits = [];
    if (/^[0-9]+$/.test(text)) {
      for (let i = 0; i < text.length; i += 3) {
        const chunk = text.slice(i, i + 3);
        put(bits, parseInt(chunk, 10), chunk.length * 3 + 1);
      }
      return { mode: MODES.numeric, count: text.length, bits };
    }
    if (/^[0-9A-Z $%*+\-./:]+$/.test(text)) {
      let i = 0;
      for (; i + 1 < text.length; i += 2) put(bits, ALNUM.indexOf(text[i]) * 45 + ALNUM.indexOf(text[i + 1]), 11);
      if (i < text.length) put(bits, ALNUM.indexOf(text[i]), 6);
      return { mode: MODES.alnum, count: text.length, bits };
    }
    const bytes = utf8(text);
    for (let i = 0; i < bytes.length; i++) put(bits, bytes[i], 8);
    return { mode: MODES.byte, count: bytes.length, bits };
  }

  /** Smallest version from minVer up that holds the segment, or 0 when none does. */
  function chooseVersion(seg, e, minVer) {
    if (!seg) return 0;
    for (let ver = minVer || 1; ver <= 40; ver++) {
      const cb = countBits(seg.mode, ver);
      if (seg.count < 1 << cb && 4 + cb + seg.bits.length <= dataCodewords(ver, e) * 8) return ver;
    }
    return 0;
  }

  /** Data codewords: header, data, terminator, padding to a byte, then 0xEC 0x11 pad bytes. */
  function dataBytes(seg, ver, e) {
    const cap = dataCodewords(ver, e) * 8;
    const bits = [];
    put(bits, seg.mode.indicator, 4);
    put(bits, seg.count, countBits(seg.mode, ver));
    for (let i = 0; i < seg.bits.length; i++) bits.push(seg.bits[i]);
    put(bits, 0, Math.min(4, cap - bits.length));
    put(bits, 0, (8 - (bits.length % 8)) % 8);
    const out = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      out.push(b);
    }
    for (let pad = 0xec; out.length < cap / 8; pad ^= 0xec ^ 0x11) out.push(pad);
    return out;
  }

  /** Split into blocks, add error correction to each, and interleave. */
  function finalCodewords(data, ver, e) {
    const numBlocks = NUM_BLOCKS[e][ver];
    const eccLen = ECC_PER_BLOCK[e][ver];
    const raw = Math.floor(rawModules(ver) / 8);
    const numShort = numBlocks - (raw % numBlocks);
    const shortData = Math.floor(raw / numBlocks) - eccLen;
    const gen = generator(eccLen);
    const blocks = [];
    for (let i = 0, k = 0; i < numBlocks; i++) {
      const len = shortData + (i < numShort ? 0 : 1);
      const d = data.slice(k, k + len);
      k += len;
      blocks.push({ d, ecc: rsRemainder(d, gen) });
    }
    const out = [];
    for (let i = 0; i <= shortData; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
    for (let i = 0; i < eccLen; i++) for (const b of blocks) out.push(b.ecc[i]);
    return out;
  }

  /* ---------------------------------------------------------------- matrix */
  function formatBits(e, mask) {
    const data = (FORMAT_LEVEL[e] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  function versionBits(ver) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    return (ver << 12) | rem;
  }

  const MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];

  function Matrix(ver) {
    const size = ver * 4 + 17;
    const mod = new Uint8Array(size * size); // 1 = dark
    const fn = new Uint8Array(size * size); // 1 = function pattern (never masked)
    const set = (x, y, dark) => {
      mod[y * size + x] = dark ? 1 : 0;
      fn[y * size + x] = 1;
    };

    // timing patterns
    for (let i = 0; i < size; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    // finder patterns with their light separators
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          set(x, y, d !== 2 && d !== 4);
        }
      }
    });
    // alignment patterns, except where they would overlap a finder
    const al = alignmentPositions(ver);
    const last = al.length - 1;
    for (let i = 0; i <= last; i++) {
      for (let j = 0; j <= last; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
    // version information (version 7 and up): two 6x3 blocks
    if (ver >= 7) {
      const bits = versionBits(ver);
      for (let i = 0; i < 18; i++) {
        const dark = (bits >>> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        set(a, b, dark);
        set(b, a, dark);
      }
    }

    /** Format information (two copies) and the dark module. */
    const drawFormat = (bits) => {
      const bit = (i) => (bits >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6));
      set(8, 8, bit(7));
      set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, 1);
    };
    drawFormat(0); // reserve the format areas before the data goes in

    /** Data and error-correction bits in the two-column zig-zag, skipping function modules. */
    const drawCodewords = (cw) => {
      const total = cw.length * 8;
      let i = 0;
      for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5; // skip the vertical timing column
        const upward = ((right + 1) & 2) === 0;
        for (let v = 0; v < size; v++) {
          const y = upward ? size - 1 - v : v;
          for (let j = 0; j < 2; j++) {
            const k = y * size + right - j;
            if (fn[k]) continue;
            if (i < total) mod[k] = (cw[i >>> 3] >>> (7 - (i & 7))) & 1;
            i++; // remainder bits (past the last codeword) stay light
          }
        }
      }
    };

    const applyMask = (m) => {
      const f = MASKS[m];
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const k = y * size + x;
          if (!fn[k] && f(x, y)) mod[k] ^= 1;
        }
      }
    };

    return { size, mod, drawFormat, drawCodewords, applyMask };
  }

  /** The four penalty rules. Modules outside the symbol count as light (the quiet zone). */
  function penalty(mod, size) {
    let p = 0;
    const line = new Uint8Array(size);
    for (let pass = 0; pass < 2; pass++) {
      for (let a = 0; a < size; a++) {
        for (let b = 0; b < size; b++) line[b] = pass ? mod[b * size + a] : mod[a * size + b];
        // Rule 1: five or more same-coloured modules in a row: 3 points, plus 1 for each extra module.
        let run = 1;
        for (let b = 1; b < size; b++) {
          if (line[b] === line[b - 1]) run++;
          else {
            if (run >= 5) p += run - 2;
            run = 1;
          }
        }
        if (run >= 5) p += run - 2;
        // Rule 3: dark-light-dark-dark-dark-light-dark with four light modules before or after it:
        // 40 points for each side that is light.
        for (let b = 0; b + 7 <= size; b++) {
          if (!(line[b] && !line[b + 1] && line[b + 2] && line[b + 3] && line[b + 4] && !line[b + 5] && line[b + 6])) continue;
          let before = true;
          let after = true;
          for (let k = 1; k <= 4; k++) {
            if (b - k >= 0 && line[b - k]) before = false;
            if (b + 6 + k < size && line[b + 6 + k]) after = false;
          }
          if (before) p += 40;
          if (after) p += 40;
        }
      }
    }
    // Rule 2: every 2x2 block of one colour: 3 points.
    let dark = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const k = y * size + x;
        const c = mod[k];
        dark += c;
        if (x + 1 < size && y + 1 < size && c === mod[k + 1] && c === mod[k + size] && c === mod[k + size + 1]) p += 3;
      }
    }
    // Rule 4: 10 points for each full 5% step the dark share is away from 50%.
    const total = size * size;
    p += 10 * Math.max(0, Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1);
    return p;
  }

  /* ------------------------------------------------------------------- API */
  function encode(text, opts) {
    opts = opts || {};
    const e = level(opts.ecc);
    const seg = makeSegment(text);
    const minVer = Math.min(40, Math.max(1, Math.floor(+opts.minVersion) || 1));
    const ver = chooseVersion(seg, e, minVer);
    if (!ver) return null;

    const M = Matrix(ver);
    M.drawCodewords(finalCodewords(dataBytes(seg, ver, e), ver, e));

    let mask = opts.mask == null ? -1 : Math.floor(+opts.mask);
    if (!(mask >= 0 && mask <= 7)) {
      let best = Infinity;
      for (let m = 0; m < 8; m++) {
        M.applyMask(m);
        M.drawFormat(formatBits(e, m));
        const score = penalty(M.mod, M.size);
        if (score < best) {
          best = score;
          mask = m;
        }
        M.applyMask(m); // XOR again to undo
      }
    }
    M.applyMask(mask);
    M.drawFormat(formatBits(e, mask));

    const modules = [];
    for (let y = 0; y < M.size; y++) {
      const row = new Array(M.size);
      for (let x = 0; x < M.size; x++) row[x] = M.mod[y * M.size + x] === 1;
      modules.push(row);
    }
    return { size: M.size, modules, version: ver, ecc: LEVEL_NAMES[e], mask, mode: seg.mode.name };
  }

  const escAttr = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /** SVG: one path for the dark modules. Runs in a row become one rectangle, and identical runs in
   *  the rows below are stacked into the same rectangle, which keeps the path short. */
  function svg(text, opts) {
    opts = opts || {};
    const q = encode(text, opts);
    if (!q) return null;
    const margin = opts.margin == null ? 4 : Math.max(0, Math.floor(+opts.margin) || 0);
    const dark = escAttr(opts.dark || '#000');
    const light = opts.light == null ? '#fff' : String(opts.light);
    const title = escAttr(opts.title == null ? 'QR code' : opts.title);
    const n = q.size + 2 * margin;

    // Each rectangle starts with a move relative to the previous one's corner (where "z" leaves the
    // pen), so the numbers stay small: "m3 0h2v1h-2z".
    const parts = [];
    let px0 = 0;
    let py0 = 0;
    const emit = (x0, x1, y, hgt) => {
      const x = x0 + margin;
      const yy = y + margin;
      const dx = parts.length ? x - px0 : x;
      const dy = parts.length ? yy - py0 : yy;
      parts.push((parts.length ? 'm' : 'M') + dx + (dy < 0 ? '' : ' ') + dy + 'h' + (x1 - x0) + 'v' + hgt + 'h-' + (x1 - x0) + 'z');
      px0 = x;
      py0 = yy;
    };
    let open = new Map(); // "x0,x1" -> first row of a rectangle still growing downwards
    for (let y = 0; y <= q.size; y++) {
      const next = new Map();
      const row = q.modules[y];
      if (row) {
        for (let x = 0; x < q.size; ) {
          if (!row[x]) {
            x++;
            continue;
          }
          let x1 = x + 1;
          while (x1 < q.size && row[x1]) x1++;
          const key = x + ',' + x1;
          next.set(key, open.has(key) ? open.get(key) : y);
          open.delete(key);
          x = x1;
        }
      }
      open.forEach((y0, key) => {
        const [x0, x1] = key.split(',').map(Number);
        emit(x0, x1, y0, y - y0);
      });
      open = next;
    }

    const px = Math.floor(+opts.size) > 0 ? ' width="' + Math.floor(+opts.size) + '" height="' + Math.floor(+opts.size) + '"' : '';
    const bg = light && light !== 'none' && light !== 'transparent' ? '<rect width="' + n + '" height="' + n + '" fill="' + escAttr(light) + '"/>' : '';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '"' + px + ' role="img" aria-label="' + title + '">' +
      '<title>' + title + '</title>' + bg +
      '<path fill="' + dark + '" shape-rendering="crispEdges" d="' + parts.join('') + '"/></svg>'
    );
  }

  function fits(text, ecc) {
    return chooseVersion(makeSegment(text), level(ecc), 1) > 0;
  }

  function capacity(ecc) {
    return Math.floor((dataCodewords(40, level(ecc)) * 8 - 4 - countBits(MODES.byte, 40)) / 8);
  }

  EL.qr = { encode, svg, fits, capacity };
})();
