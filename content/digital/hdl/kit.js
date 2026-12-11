/* Digital → HDL & FPGA design — shared helpers for the HDL lessons (EL.hdlKit).
 *
 * Uses EL.blocksKit, EL.regKit and EL.fsmKit read-only.
 *   H.svg            SVG helpers for lesson figures (EL.fsmKit.svg plus a few extras)
 *   H.text()         plain canvas text — no subscript parsing, so `std_logic` and `y_reg` stay intact
 *   H.tokens()       split a listing into lines of [class, text] tokens (from EL.highlight)
 *   H.code()         draw a listing on the canvas in the site's code colours, with marked lines,
 *                    a pointer arrow and notes at the end of lines
 *   H.lang(), H.setLang(), H.onLang()   the site-wide VHDL | Verilog preference
 *   H.STD, H.RES, H.resolve()            std_logic values and the IEEE 1164 resolution table
 *   H.levelCol()     colour for a std_logic / Verilog value
 *   H.box()          a named value box (register, signal, variable)
 *   H.mux(), H.latchBox()  multiplexer and D-latch symbols
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const H = (EL.hdlKit = {});
  const TH = () => EL.theme();

  H.bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  H.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  H.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  H.rgba = (c, a) => K.rgba(c, a);

  /* ------------------------------------------------------------------ SVG */
  const S = Object.create(EL.fsmKit.svg);
  H.svg = S;
  /** Rounded box with a title and an optional second line. */
  S.box = (x, y, w, h, title, sub, o = {}) =>
    S.rect(x, y, w, h, { r: o.r == null ? 8 : o.r, col: o.col || 'var(--c-ink)', fill: o.fill, dash: o.dash, w: o.w }) +
    S.text(x + w / 2, y + h / 2 + (sub ? -3 : 4.5), title, { anchor: 'middle', size: o.size || 13, w: 700, col: o.tcol || 'var(--c-ink)' }) +
    (sub ? S.text(x + w / 2, y + h / 2 + 14, sub, { anchor: 'middle', size: o.subSize || 11.5, w: 500, col: 'var(--c-muted)', mono: o.mono }) : '');
  /** Plain monospace text (no subscript parsing). */
  S.mono = (x, y, s, o = {}) =>
    '<text x="' + x + '" y="' + y + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    ' style="font:' + (o.w || 600) + ' ' + (o.size || 12) + 'px var(--font-mono);white-space:pre;font-variant-ligatures:none;font-feature-settings:\'liga\' 0,\'calt\' 0;fill:' + (o.col || 'var(--c-ink)') + '">' +
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</text>';
  /** Rounded box with a monospace title (type and signal names: no subscript parsing) and a second line. */
  S.boxMono = (x, y, w, h, title, sub, o = {}) =>
    S.rect(x, y, w, h, { r: o.r == null ? 8 : o.r, col: o.col || 'var(--c-ink)', fill: o.fill }) +
    S.mono(x + w / 2, y + h / 2 + (sub ? -3 : 4.5), title, { anchor: 'middle', size: o.size || 13, w: 700, col: o.tcol || 'var(--c-ink)' }) +
    (sub ? S.text(x + w / 2, y + h / 2 + 14, sub, { anchor: 'middle', size: o.subSize || 11.5, w: 500, col: 'var(--c-muted)' }) : '');
  /** 2-to-1 (or n-to-1) multiplexer trapezoid, inputs on the left, select at the bottom. Returns {svg, ins, out, sel}. */
  S.mux = (x, y, w, h, n, o = {}) => {
    const k = Math.max(6, w * 0.32);
    let s = '<path d="M' + x + ' ' + y + ' L' + (x + w) + ' ' + (y + k) + ' L' + (x + w) + ' ' + (y + h - k) + ' L' + x + ' ' + (y + h) + ' Z" style="fill:var(--c-panel);stroke:' + (o.col || 'var(--c-ink)') + ';stroke-width:1.8;stroke-linejoin:round"/>';
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = Math.round((y + (h * (i + 0.5)) / n) * 10) / 10;
      ins.push([x, yy]);
      if (o.numbers !== false) s += S.text(x + 5, yy + 4, String(o.labels ? o.labels[i] : i), { size: 10, w: 600, col: 'var(--c-muted)' });
    }
    return { svg: s, ins, out: [x + w, y + h / 2], sel: [x + w / 2, y + h - k / 2] };
  };

  /* ------------------------------------------------------------------ canvas text */
  /** Monospace fonts with programming ligatures draw <= as ≤ on a canvas. Runs of operator characters are
   *  therefore drawn one character at a time. Returns the width. */
  const LIG = /[<>=!:\-|&/*.~^+]{2,}/;
  H.fillMono = function (g, s, x, y) {
    s = String(s);
    if (!LIG.test(s)) {
      g.fillText(s, x, y);
      return g.measureText(s).width;
    }
    const align = g.textAlign;
    const total = g.measureText(s).width;
    let xx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    g.textAlign = 'left';
    for (const ch of s) {
      g.fillText(ch, xx, y);
      xx += g.measureText(ch).width;
    }
    g.textAlign = align;
    return total;
  };
  /** Plain canvas text. o: {size, mono, bold, color, align ('left'|'center'|'right'), baseline}. Returns the width. */
  H.text = function (g, s, x, y, o = {}) {
    const t = TH();
    s = String(s);
    g.save();
    g.font = (o.bold ? '600 ' : o.weight ? o.weight + ' ' : '') + (o.size || 12) + 'px ' + (o.mono ? t.mono : t.font);
    g.fillStyle = o.color || t.ink;
    g.textAlign = o.align || 'left';
    g.textBaseline = o.baseline || 'middle';
    if (o.mono) H.fillMono(g, s, x, y);
    else g.fillText(s, x, y);
    const w = g.measureText(s).width;
    g.restore();
    return w;
  };
  H.measure = function (g, s, size, mono, bold) {
    const t = TH();
    g.save();
    g.font = (bold ? '600 ' : '') + size + 'px ' + (mono ? t.mono : t.font);
    const w = g.measureText(String(s)).width;
    g.restore();
    return w;
  };
  /** Split s into lines no wider than maxW (word wrap). */
  H.wrap = function (g, s, maxW, size, bold) {
    const words = String(s).split(' ');
    const out = [];
    let line = '';
    words.forEach((wd) => {
      const tryL = line ? line + ' ' + wd : wd;
      if (line && H.measure(g, tryL, size, false, bold) > maxW) {
        out.push(line);
        line = wd;
      } else line = tryL;
    });
    if (line) out.push(line);
    return out;
  };

  /* ------------------------------------------------------------------ code on the canvas */
  // The site draws code listings on a dark panel in both themes; these are the same token colours.
  H.TOK = { kw: '#82aaff', type: '#c792ea', fn: '#ffcb6b', str: '#c3e88d', num: '#f78c6c', com: '#8394ab', attr: '#89ddff', dir: '#89ddff', lbl: '#ffcb6b', reg: '#c792ea' };
  H.CODE_BG = '#0c1424';
  H.CODE_INK = '#dbe6f5';
  H.CODE_MARK = '#ffd166';
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
  const tokCache = new Map();
  /** Lines of [cls|null, text] tokens, using the site's own highlighter. */
  H.tokens = function (src, lang) {
    const key = lang + '\u0001' + src;
    if (tokCache.has(key)) return tokCache.get(key);
    const html = EL.highlight ? EL.highlight(src, lang) : EL.util.esc(src);
    const lines = html.split('\n').map((ln) => {
      const out = [];
      ln.replace(/<span class="tok-(\w+)">([^<]*)<\/span>|([^<]+)/g, (m, cls, inner, plain) => {
        if (cls) out.push([cls, unesc(inner)]);
        else if (plain) out.push([null, unesc(plain)]);
        return '';
      });
      return out;
    });
    tokCache.set(key, lines);
    return lines;
  };

  /**
   * Draw a listing. src: string or array of lines. o: {lang, size, lineH, pad, w (panel width), title,
   *   mark: {lineIndex: colour} (0-based), dim: Set of 0-based lines, arrow: 0-based line (pointer at the left),
   *   arrowCol, notes: {lineIndex: {text, color}} (drawn after the line or right-aligned), gutter (px for the arrow)}.
   * Returns {x, y, w, h, lineY(i), textX, charW}.
   */
  H.code = function (g, src, x, y, o = {}) {
    const t = TH();
    const lines = Array.isArray(src) ? src : String(src).split('\n');
    const toks = H.tokens(lines.join('\n'), o.lang || 'vhdl');
    const size = o.size || 12.5;
    const lineH = o.lineH || Math.round(size * 1.45);
    const pad = o.pad == null ? 8 : o.pad;
    const gutter = o.gutter == null ? 16 : o.gutter;
    const titleH = o.title ? lineH + 2 : 0;
    const h = titleH + lines.length * lineH + pad * 2;
    const charW = H.measure(g, 'M', size, true);
    const w = o.w || Math.max(...lines.map((l) => l.length)) * charW + gutter + pad * 2;
    g.save();
    D.roundRect(g, x, y, w, h, 8);
    g.fillStyle = H.CODE_BG;
    g.fill();
    if (!t.dark) {
      g.strokeStyle = 'rgba(0,0,0,0.15)';
      g.lineWidth = 1;
      g.stroke();
    }
    g.restore();
    const textX = x + pad + gutter;
    const lineY = (i) => y + pad + titleH + i * lineH + lineH / 2;
    if (o.title) H.text(g, o.title, x + pad, y + pad + lineH / 2, { size: size - 1.5, mono: true, bold: true, color: '#8fb3d9' });
    lines.forEach((_, i) => {
      const yy = lineY(i);
      const mk = o.mark && o.mark[i];
      if (mk) {
        g.save();
        g.fillStyle = K.rgba(mk, 0.2);
        g.fillRect(x + 1, yy - lineH / 2, w - 2, lineH);
        g.fillStyle = mk;
        g.fillRect(x + 1, yy - lineH / 2, 3, lineH);
        g.restore();
      }
      const dim = o.dim && o.dim.has(i);
      let xx = textX;
      g.save();
      if (dim) g.globalAlpha = 0.38;
      (toks[i] || []).forEach(([cls, text]) => {
        g.font = (cls === 'kw' ? '600 ' : '') + (cls === 'com' ? 'italic ' : '') + size + 'px ' + t.mono;
        g.fillStyle = cls ? H.TOK[cls] || H.CODE_INK : H.CODE_INK;
        g.textBaseline = 'middle';
        g.textAlign = 'left';
        xx += H.fillMono(g, text, xx, yy + 0.5);
      });
      g.restore();
      const note = o.notes && o.notes[i];
      if (note) {
        const nx = note.right ? x + w - pad : Math.max(xx + 10, note.minX || 0);
        const nw = H.measure(g, note.text, size - 1, true, true) + 10;
        const bx = note.right ? nx - nw : nx;
        g.save();
        D.roundRect(g, bx, yy - lineH / 2 + 2, nw, lineH - 4, 4);
        g.fillStyle = K.rgba(note.color || H.CODE_MARK, 0.22);
        g.fill();
        g.restore();
        H.text(g, note.text, bx + 5, yy + 0.5, { size: size - 1, mono: true, bold: true, color: note.color || H.CODE_MARK });
      }
    });
    if (o.arrow != null && o.arrow >= 0) {
      const yy = lineY(o.arrow);
      const ax = x + pad + 1;
      g.save();
      g.fillStyle = o.arrowCol || H.CODE_MARK;
      g.beginPath();
      g.moveTo(ax, yy - 5.5);
      g.lineTo(ax + 10, yy);
      g.lineTo(ax, yy + 5.5);
      g.closePath();
      g.fill();
      g.restore();
    }
    return { x, y, w, h, lineY, textX, charW, lineH };
  };
  /** Height of a listing drawn with H.code. */
  H.codeH = (nLines, o = {}) => {
    const size = o.size || 12.5;
    const lineH = o.lineH || Math.round(size * 1.45);
    return (o.title ? lineH + 2 : 0) + nLines * lineH + (o.pad == null ? 8 : o.pad) * 2;
  };

  /* ------------------------------------------------------------------ language preference */
  /** 'vhdl' or 'verilog': the learner's last choice on any tabbed listing (default VHDL). */
  H.lang = function (fallback) {
    const v = String((EL.store && EL.store.get('codeLang', '')) || '').toLowerCase();
    if (v === 'vhdl' || v === 'verilog') return v;
    return fallback === 'verilog' ? 'verilog' : 'vhdl';
  };
  /** Store the choice and tell tabbed listings on the page to follow it. */
  H.setLang = function (lang) {
    if (lang !== 'vhdl' && lang !== 'verilog') return;
    if (EL.store) EL.store.set('codeLang', lang);
    try { document.dispatchEvent(new CustomEvent('el-code-lang', { detail: lang })); } catch (e) { /* ignore */ }
  };
  /** Follow tab clicks elsewhere on the page. */
  H.onLang = function (ctx, fn) {
    const on = (e) => {
      const v = String(e.detail || '').toLowerCase();
      if (v === 'vhdl' || v === 'verilog') fn(v);
    };
    document.addEventListener('el-code-lang', on);
    ctx.onCleanup(() => document.removeEventListener('el-code-lang', on));
  };

  /* ------------------------------------------------------------------ std_logic */
  H.STD = ['U', 'X', '0', '1', 'Z', 'W', 'L', 'H', '-'];
  H.STD_NAME = {
    U: 'uninitialized', X: 'forcing unknown', 0: 'forcing 0', 1: 'forcing 1', Z: 'high impedance',
    W: 'weak unknown', L: 'weak 0', H: 'weak 1', '-': 'don’t care',
  };
  // IEEE 1164 resolution table, rows and columns in the order of H.STD.
  const RES_ROWS = ['UUUUUUUUU', 'UXXXXXXXX', 'UX0X0000X', 'UXX11111X', 'UX01ZWLHX', 'UX01WWWWX', 'UX01LWLWX', 'UX01HWWHX', 'UXXXXXXXX'];
  H.RES = RES_ROWS.map((r) => r.split(''));
  H.idx = (v) => H.STD.indexOf(String(v).toUpperCase() === 'U' ? 'U' : String(v).toUpperCase());
  /** Resolve two driver values. */
  H.resolve = (a, b) => H.RES[H.idx(a)][H.idx(b)];
  /** Resolve any number of drivers (no drivers = 'Z'). */
  H.resolveAll = (list) => (list.length ? list.reduce((acc, v) => H.resolve(acc, v), 'Z') : 'Z');

  /** Colour of a logic value: 0/1 (also L/H), Z, X/W, U, '-', null. */
  H.levelCol = function (v) {
    const t = TH();
    const s = v == null ? '' : String(v).toUpperCase();
    if (s === '1' || s === 'H') return t.high;
    if (s === '0' || s === 'L') return t.low;
    if (s === 'X' || s === 'W') return t.bad;
    if (s === 'U') return t.warn;
    return t.muted;
  };

  /* ------------------------------------------------------------------ parts */
  /**
   * Value box: name above or to the left, value inside. o: {name, value, w, h, flash (0..1), col, stale, size,
   *   nameSide ('above' | 'left'), sub (small text under the box), dashed}
   */
  H.box = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const col = o.col || t.digital;
    const fl = o.flash > 0 ? o.flash : 0;
    g.save();
    if (fl > 0) {
      g.shadowColor = t.accent;
      g.shadowBlur = 14 * fl;
    }
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = fl > 0 ? K.rgba(t.accent, 0.12 + 0.25 * fl) : o.fill || K.rgba(col, t.dark ? 0.14 : 0.08);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = o.stale ? t.warn : fl > 0 ? t.accent : col;
    g.lineWidth = o.stale ? 2.2 : 1.6;
    if (o.stale || o.dashed) g.setLineDash([5, 3]);
    g.stroke();
    g.restore();
    if (o.value != null) H.text(g, String(o.value), x + w / 2, y + h / 2 + 0.5, { align: 'center', size: o.size || 15, mono: true, bold: true, color: o.valCol || t.ink });
    if (o.name) {
      if (o.nameSide === 'left') H.text(g, o.name, x - 6, y + h / 2, { align: 'right', size: o.nameSize || 12.5, mono: true, bold: true, color: o.nameCol || t.ink });
      else H.text(g, o.name, x + w / 2, y - 9, { align: 'center', size: o.nameSize || 12, mono: true, bold: true, color: o.nameCol || t.ink });
    }
    if (o.sub) H.text(g, o.sub, x + w / 2, y + h + 10, { align: 'center', size: 10.5, color: o.subCol || t.muted });
  };

  /** Multiplexer trapezoid (inputs left, output right, select at the bottom). Returns {ins, out, sel}. */
  H.mux = function (g, x, y, w, h, n, o = {}) {
    const t = TH();
    const k = Math.max(8, w * 0.32);
    g.save();
    if (o.glow) {
      g.shadowColor = t.accent;
      g.shadowBlur = 10;
    }
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y + k);
    g.lineTo(x + w, y + h - k);
    g.lineTo(x, y + h);
    g.closePath();
    g.fillStyle = o.glow ? K.rgba(t.accent, t.dark ? 0.2 : 0.1) : t.panel;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = o.glow ? t.accent : t.ink;
    g.lineWidth = 1.8;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = y + (h * (i + 0.5)) / n;
      ins.push([x, yy]);
      H.text(g, o.labels ? o.labels[i] : String(i), x + 4, yy, { size: 10, mono: true, color: o.active === i ? t.accent : t.muted, bold: o.active === i });
    }
    if (o.title) H.text(g, o.title, x + w / 2, y - 8, { align: 'center', size: 10.5, color: t.muted });
    return { ins, out: [x + w, y + h / 2], sel: [x + w / 2, y + h - k / 2] };
  };

  /**
   * D latch / D flip-flop box. o: {kind: 'latch' | 'ff', bit (value shown inside), flash, warn (latch drawn in the
   *   warning colour), enLabel ('EN'), name, resetPin (adds an R input at the bottom)}
   * Returns pins {d, en (or clk), q, r}.
   */
  H.store = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const col = o.warn ? t.warn : t.ink;
    const fl = o.flash > 0 ? o.flash : 0;
    g.save();
    if (fl > 0) {
      g.shadowColor = t.accent;
      g.shadowBlur = 14 * fl;
    }
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = o.warn ? K.rgba(t.warn, t.dark ? 0.16 : 0.1) : fl > 0 ? K.rgba(t.accent, 0.12 + 0.2 * fl) : t.panel;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = col;
    g.lineWidth = o.warn ? 2.2 : 1.8;
    g.stroke();
    g.restore();
    const yD = y + h * 0.3, yC = y + h * 0.72;
    H.text(g, 'D', x + 5, yD, { size: 11, bold: true, color: col });
    H.text(g, 'Q', x + w - 5, yD, { size: 11, bold: true, align: 'right', color: col });
    if (o.kind === 'ff') {
      g.save();
      g.strokeStyle = col;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, yC - 6);
      g.lineTo(x + 8, yC);
      g.lineTo(x, yC + 6);
      g.stroke();
      g.restore();
    } else H.text(g, o.enLabel || 'EN', x + 5, yC, { size: 10.5, bold: true, color: col });
    if (o.bit != null) H.text(g, String(o.bit), x + w / 2 + 3, y + h * 0.52, { align: 'center', size: 14, mono: true, bold: true, color: H.levelCol(o.bit) });
    if (o.name) H.text(g, o.name, x + w / 2, y - 9, { align: 'center', size: 11, bold: true, color: o.warn ? t.warn : t.muted });
    const pins = { d: [x, yD], q: [x + w, yD] };
    if (o.kind === 'ff') pins.clk = [x, yC];
    else pins.en = [x, yC];
    if (o.resetPin) {
      pins.r = [x + w / 2, y + h];
      H.text(g, 'R', x + w / 2, y + h - 8, { align: 'center', size: 10, bold: true, color: col });
    }
    return pins;
  };

  /** Clickable input pad with a value (0/1 or a short string). Returns its hit rectangle. */
  H.pad = function (g, x, y, name, v, o = {}) {
    const t = TH();
    const w = o.w || 26, h = o.h || 24;
    const col = H.levelCol(v);
    g.save();
    D.roundRect(g, x - w / 2, y - h / 2, w, h, 5);
    g.fillStyle = v === 1 || v === '1' ? K.rgba(t.high, t.dark ? 0.24 : 0.14) : t.panel;
    g.fill();
    g.strokeStyle = o.focus ? t.accent : o.clickable === false ? t.line : col;
    g.lineWidth = o.focus ? 2.6 : 1.6;
    g.stroke();
    g.restore();
    H.text(g, String(v == null ? '–' : v), x, y + 0.5, { align: 'center', size: o.fs || 13, mono: true, bold: true, color: col });
    if (name) {
      const side = o.side || 'left';
      const lo = { size: o.labelSize || 12, mono: true, bold: true, color: o.labelColor || t.ink };
      if (side === 'left') H.text(g, name, x - w / 2 - 5, y, Object.assign(lo, { align: 'right' }));
      else if (side === 'right') H.text(g, name, x + w / 2 + 5, y, Object.assign(lo, { align: 'left' }));
      else if (side === 'above') H.text(g, name, x, y - h / 2 - 8, Object.assign(lo, { align: 'center' }));
      else H.text(g, name, x, y + h / 2 + 9, Object.assign(lo, { align: 'center' }));
    }
    return { x: x - w / 2, y: y - h / 2, w, h };
  };

  /** Wire coloured by a logic value; 'Z' dashed, 'X' in the error colour. */
  H.wire = function (g, pts, v, o = {}) {
    if (!pts || pts.length < 2) return;
    const s = v == null ? '' : String(v).toUpperCase();
    D.wire(g, pts, { color: o.color || H.levelCol(v), width: o.width || (s === '1' || s === 'H' ? 3 : 2.3), dash: s === 'Z' || s === '' ? [5, 4] : o.dash });
  };

  /** Hit test of a point against a list of {x, y, w, h, ...} rectangles (with a margin). */
  H.hit = function (rects, p, m = 4) {
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (r && p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m) return r;
    }
    return null;
  };

  /** Text answers for a std_logic value: 1, '1', "1" all accepted. */
  H.stdAnswers = (v) => [v, "'" + v + "'", '"' + v + '"'];
})();
