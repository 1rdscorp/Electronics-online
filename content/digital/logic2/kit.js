/* Digital → codes, universal gates, gate timing and programmable logic (Stage 2).
 * Shared helpers for the sims, exercises and labs in this folder (namespace EL.logic2Kit).
 *   - a few extra styles for the HTML panels beside the canvases (on top of EL.dlogic's)
 *   - number codes: Gray, BCD, excess-3, parity, ASCII names
 *   - canvas helpers: rows of bit cells, small value tags
 * Builds on EL.dlogic (content/digital/logic/common.js) and EL.blocksKit (digital/blocks/sim-kit.js).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const L2 = (EL.logic2Kit = EL.logic2Kit || {});

  /* ------------------------------------------------------------ style */
  const CSS = `
.l2-panel{display:flex;flex-direction:column;gap:10px}
.l2-net{display:grid;grid-template-columns:auto 1fr 1fr;gap:6px 8px;align-items:center;font-size:.86rem}
.l2-net .gname{font:700 .9rem var(--font-mono);color:var(--ink)}
.l2-net .gname.dim{color:var(--muted);font-weight:500}
.l2-net select{font:500 .9rem var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;min-height:34px;padding:0 4px;min-width:0;width:100%}
.l2-net select:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.l2-net .hdr{font:600 .75rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.l2-out{display:flex;gap:8px;align-items:center;font-size:.86rem;flex-wrap:wrap}
.l2-out select{font:500 .9rem var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;min-height:34px;padding:0 6px}
.l2-btns{display:flex;flex-wrap:wrap;gap:6px}
.l2-verdict{font-weight:700;font-size:.92rem;padding:6px 10px;border-radius:8px;border:1px solid var(--line)}
.l2-verdict.ok{color:var(--good);border-color:var(--good);background:var(--good-soft)}
.l2-verdict.no{color:var(--bad);border-color:var(--bad)}
.l2-tt td.ok{color:var(--good);font-weight:700}
.l2-tt td.no{color:var(--bad);font-weight:700}
.l2-tt td.g{color:var(--muted)}
.l2-tt th.sep,.l2-tt td.sep{border-left:1px solid var(--line)}
.l2-tt.many th,.l2-tt.many td{padding-left:2px;padding-right:2px}
.l2-expr{font-size:1.05rem;line-height:1.6;overflow-x:auto;padding-top:4px}
.l2-expr .lbl{font:600 .8rem var(--font-body);color:var(--muted);margin-right:6px}
`;
  L2.css = function () {
    if (EL.dlogic && EL.dlogic.css) EL.dlogic.css();
    if (document.getElementById('l2-style')) return;
    const s = document.createElement('style');
    s.id = 'l2-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  /* ------------------------------------------------------------ codes */
  L2.gray = (n) => (n ^ (n >>> 1)) >>> 0;
  L2.grayToBin = (g) => {
    let b = g;
    for (let s = g >>> 1; s; s >>>= 1) b ^= s;
    return b >>> 0;
  };
  L2.bits = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  L2.popcount = (x) => {
    let c = 0;
    for (x >>>= 0; x; x >>>= 1) c += x & 1;
    return c;
  };
  /** Parity bit that makes the total number of 1s even (kind 'even') or odd ('odd'). */
  L2.parityBit = (n, kind) => (L2.popcount(n) % 2) ^ (kind === 'odd' ? 1 : 0);
  /** BCD digits of n (most significant first), at least `digits` long. */
  L2.digits = (n, digits = 1) => String(Math.floor(Math.abs(n))).padStart(digits, '0').split('').map(Number);
  /** BCD as a bit string with a space between digit groups: 47 → "0100 0111". */
  L2.bcd = (n, digits = 1) => L2.digits(n, digits).map((d) => L2.bits(d, 4)).join(' ');
  L2.xs3 = (n, digits = 1) => L2.digits(n, digits).map((d) => L2.bits(d + 3, 4)).join(' ');
  /** Group a bit string in fours from the right: 1011010 → 101 1010. */
  L2.group4 = (s) => String(s).replace(/\B(?=(\d{4})+(?!\d))/g, ' ');
  /** Accepted spellings of a bit string answer (with/without spaces, with a b-suffix or 0b prefix). */
  L2.bitAnswers = (s) => {
    const plain = String(s).replace(/\s+/g, '');
    const set = new Set([plain, L2.group4(plain), String(s), '0b' + plain, plain + '₂']);
    return Array.from(set);
  };
  L2.ASCII_NAMES = { 0: 'NUL', 7: 'BEL', 8: 'BS', 9: 'TAB', 10: 'LF', 13: 'CR', 27: 'ESC', 32: 'space', 127: 'DEL' };
  L2.charName = (c) => (L2.ASCII_NAMES[c] != null ? L2.ASCII_NAMES[c] : String.fromCharCode(c));

  /* ------------------------------------------------------------ canvas helpers */
  L2.rgba = (c, a) => EL.blocksKit.rgba(c, a);

  /**
   * A row of bit cells. bits: string like '0110' (spaces start a new group with a gap).
   * o: {size, gap, groupGap, color(i, bit) → color, fill(i, bit), hi:[indices], font, label, labelW, align:'left'|'center'|'right'}
   * Returns {x0, w, centers:[[x,y]...]} (centers for the bit characters only, left to right).
   */
  L2.bitRow = function (g, x, y, bits, o = {}) {
    const t = EL.theme();
    const s = o.size || 22;
    const gap = o.gap == null ? 3 : o.gap;
    const gg = o.groupGap == null ? s * 0.45 : o.groupGap;
    const chars = String(bits).split('');
    let w = 0;
    let n = 0;
    chars.forEach((ch, i) => {
      if (ch === ' ') w += gg;
      else {
        if (n) w += gap;
        w += s;
        n++;
      }
      if (ch === ' ' && i === 0) w -= gg;
    });
    let x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const centers = [];
    let cx = x0;
    let k = 0;
    chars.forEach((ch) => {
      if (ch === ' ') {
        cx += gg;
        return;
      }
      if (k) cx += gap;
      const bit = ch === '1' ? 1 : ch === '0' ? 0 : null;
      const col = (o.color && o.color(k, bit, ch)) || (bit ? t.high : bit === 0 ? t.muted : t.ink);
      const fill = (o.fill && o.fill(k, bit, ch)) || (bit ? L2.rgba(t.high, t.dark ? 0.2 : 0.12) : t.panel);
      g.save();
      D.roundRect(g, cx, y - s / 2, s, s, Math.min(5, s / 4));
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = o.hi && o.hi.includes(k) ? o.hiColor || t.accent : bit ? L2.rgba(t.high, 0.8) : t.line;
      g.lineWidth = o.hi && o.hi.includes(k) ? 2.2 : 1.2;
      g.stroke();
      g.restore();
      D.label(g, ch, cx + s / 2, y + 0.5, { align: 'center', size: o.font || Math.round(s * 0.6), bold: true, mono: true, color: col });
      centers.push([cx + s / 2, y]);
      cx += s;
      k++;
    });
    return { x0, w, centers };
  };

  /** Width that L2.bitRow would use. */
  L2.bitRowWidth = function (bits, o = {}) {
    const s = o.size || 22;
    const gap = o.gap == null ? 3 : o.gap;
    const gg = o.groupGap == null ? s * 0.45 : o.groupGap;
    const chars = String(bits).trim().split('');
    let w = 0;
    let n = 0;
    chars.forEach((ch) => {
      if (ch === ' ') w += gg;
      else {
        if (n) w += gap;
        w += s;
        n++;
      }
    });
    return w;
  };

  /** Clickable regions: hits.push({x,y,w,h,...}); L2.hit(hits, p) returns the last region under p. */
  L2.hit = function (hits, p) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const r = hits[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r;
    }
    return null;
  };
  /** Pointer cursor over clickable regions. */
  L2.hover = function (c, getHits) {
    c.cv.addEventListener('pointermove', (e) => {
      const p = c.pos(e);
      c.cv.style.cursor = L2.hit(getHits(), p) ? 'pointer' : '';
    });
  };


  /* ------------------------------------------------------------ SVG helpers for lesson figures */
  // Theme-aware: colors are CSS variables, so the figures follow light/dark mode.
  const S = (L2.svg = {});
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  S.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">';
  S.close = () => '</svg>';
  /** Text. o: {size, weight, color, anchor:'start'|'middle'|'end', mono, italic} */
  S.text = (x, y, t, o = {}) =>
    '<text x="' + x + '" y="' + y + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    ' style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 500) + ' ' + (o.size || 12) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || 'var(--c-ink)') + '">' + t + '</text>';
  /** Text with an overbar over the whole string (for complemented signals). */
  S.textBar = (x, y, t, o = {}) => {
    const size = o.size || 12;
    const w = String(t).replace(/<[^>]+>/g, '').length * size * (o.mono ? 0.62 : 0.6);
    const x0 = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
    return S.text(x, y, t, o) + S.line(x0, y - size * 0.92, x0 + w, y - size * 0.92, { color: o.color || 'var(--c-ink)', width: 1.2 });
  };
  S.line = (x1, y1, x2, y2, o = {}) =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linecap:round"/>';
  S.poly = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => p[0] + ',' + p[1]).join(' ') + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linejoin:round;stroke-linecap:round"/>';
  S.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.rx == null ? 6 : o.rx) + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.color || 'var(--c-line)') + ';stroke-width:' + (o.width || 1.4) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  S.circle = (x, y, r, o = {}) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + '"/>';
  S.dot = (x, y, o = {}) => S.circle(x, y, o.r || 3.2, { fill: o.color || 'var(--c-ink)', color: o.color || 'var(--c-ink)', width: 1 });
  S.arrow = (x1, y1, x2, y2, o = {}) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hd = o.head || 7;
    const p1 = [x2 - hd * Math.cos(a - 0.4), y2 - hd * Math.sin(a - 0.4)];
    const p2 = [x2 - hd * Math.cos(a + 0.4), y2 - hd * Math.sin(a + 0.4)];
    const col = o.color || 'var(--c-ink)';
    let s = S.line(x1, y1, x2, y2, o);
    s += '<polygon points="' + x2 + ',' + y2 + ' ' + p1.join(',') + ' ' + p2.join(',') + '" style="fill:' + col + '"/>';
    if (o.both) {
      const q1 = [x1 + hd * Math.cos(a - 0.4), y1 + hd * Math.sin(a - 0.4)];
      const q2 = [x1 + hd * Math.cos(a + 0.4), y1 + hd * Math.sin(a + 0.4)];
      s += '<polygon points="' + x1 + ',' + y1 + ' ' + q1.join(',') + ' ' + q2.join(',') + '" style="fill:' + col + '"/>';
    }
    return s;
  };
  /**
   * Gate symbol pointing right. type: and, or, xor, nand, nor, xnor, not, buf.
   * (x, y) = middle of the input side; w = body width; h = body height.
   * o: {n: number of inputs, inBubbles: [indices], color, fill, label}
   * Returns {svg, ins: [[x, y]…], out: [x, y]}
   */
  S.gate = (type, x, y, w, h, o = {}) => {
    const col = o.color || 'var(--c-ink)';
    const fill = o.fill || 'var(--c-panel)';
    const st = 'style="fill:' + fill + ';stroke:' + col + ';stroke-width:1.8;stroke-linejoin:round"';
    const base = type.replace(/^n(?=and|or)/, '').replace(/^x?n(or)$/, 'x$1');
    const t = type;
    const neg = /^(nand|nor|xnor|not)$/.test(t);
    const n = o.n || (t === 'not' || t === 'buf' ? 1 : 2);
    const top = y - h / 2;
    const bot = y + h / 2;
    let body = '';
    let back = 0;
    if (t === 'and' || t === 'nand') {
      const r = h / 2;
      body = '<path d="M' + x + ',' + top + ' H' + (x + w - r) + ' A' + r + ',' + r + ' 0 0 1 ' + (x + w - r) + ',' + bot + ' H' + x + ' Z" ' + st + '/>';
    } else if (t === 'or' || t === 'nor' || t === 'xor' || t === 'xnor') {
      back = w * 0.18;
      body = '<path d="M' + x + ',' + top + ' Q' + (x + w * 0.6) + ',' + top + ' ' + (x + w) + ',' + y + ' Q' + (x + w * 0.6) + ',' + bot + ' ' + x + ',' + bot + ' Q' + (x + back) + ',' + y + ' ' + x + ',' + top + ' Z" ' + st + '/>';
      if (t === 'xor' || t === 'xnor') body += '<path d="M' + (x - 6) + ',' + top + ' Q' + (x - 6 + back) + ',' + y + ' ' + (x - 6) + ',' + bot + '" style="fill:none;stroke:' + col + ';stroke-width:1.8"/>';
    } else {
      body = '<path d="M' + x + ',' + top + ' L' + (x + w) + ',' + y + ' L' + x + ',' + bot + ' Z" ' + st + '/>';
    }
    let out = [x + w, y];
    if (neg) {
      body += S.circle(x + w + 4.5, y, 4.5, { color: col, fill });
      out = [x + w + 9, y];
    }
    const ins = [];
    const span = n === 1 ? 0 : h * (n > 2 ? 0.76 : 0.56);
    for (let i = 0; i < n; i++) {
      const yy = n === 1 ? y : y - span / 2 + (span * i) / (n - 1);
      let xx = x + (back ? back * (1 - Math.pow((2 * (yy - y)) / h, 2)) * 0.5 : 0);
      if (t === 'xor' || t === 'xnor') xx = x - 6 + back * (1 - Math.pow((2 * (yy - y)) / h, 2)) * 0.5;
      if (o.inBubbles && o.inBubbles.includes(i)) {
        body += S.circle(xx - 4.5, yy, 4.5, { color: col, fill });
        xx -= 9;
      }
      ins.push([xx, yy]);
    }
    if (o.label) body += S.text(x + w * 0.42, y + 4, o.label, { anchor: 'middle', size: 11, weight: 700, color: 'var(--c-muted)' });
    void base;
    return { svg: body, ins, out };
  };

  /* ------------------------------------------------------------ lesson figures (L2.fig)
   * Small builders for the lesson figures of this folder. They sit on EL.dlogic.svg (content/digital/logic/common.js),
   * so gates, expressions, bit cells and waveforms look like those of the logic lessons; colors are CSS variables only.
   * (L2.svg above is the older helper set; other folders still use it, so it stays as it is.)
   *   F.S (= EL.dlogic.svg), F.C (color names), F.title, F.note, F.divider, F.route, F.area, F.box, F.block, F.dim,
   *   F.cross, F.xorNode, F.gateDown, F.res, F.cap, F.diode, F.mux, F.dff, F.tri, F.plot */
  const F = (L2.fig = {});
  const G = EL.dlogic.svg;
  const C = (F.C = {
    ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', line: 'var(--c-line)', grid: 'var(--c-grid)', panel: 'var(--c-panel)', bg: 'var(--c-bg)',
    acc: 'var(--c-accent)', dig: 'var(--c-digital)', ana: 'var(--c-analog)', good: 'var(--c-good)', bad: 'var(--c-bad)', warn: 'var(--c-warn)',
    pos: 'var(--c-pos)', field: 'var(--c-field)',
  });
  const r1 = (v) => Math.round(v * 10) / 10;
  F.S = G;
  /** Bold title of a panel and a muted note (both centered on x unless o.anchor says otherwise). */
  F.title = (x, y, t, o = {}) => G.text(x, y, t, Object.assign({ size: 13.5, weight: 700, anchor: 'middle' }, o));
  F.note = (x, y, t, o = {}) => G.text(x, y, t, Object.assign({ size: 12.5, weight: 600, color: C.muted, anchor: 'middle' }, o));
  /** Thin line between two panels (vertical when x1 = x2). */
  F.divider = (x1, y1, x2, y2) => G.line(x1, y1, x2, y2, { color: C.line, width: 1 });
  /** Wire from a to b with one vertical run at xv (halfway by default). o as for S.wire. */
  F.route = (a, b, xv, o) => {
    const x = xv == null ? (a[0] + b[0]) / 2 : xv;
    return G.wire([a, [x, a[1]], [x, b[1]], b], o);
  };
  /** A soft colored area without an outline (zones of a plot, highlighted cells). */
  F.area = (x, y, w, h, color, opacity, rx) =>
    '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + (rx == null ? 5 : rx) + '" style="fill:' + color + ';fill-opacity:' + (opacity == null ? 0.14 : opacity) + '"/>';
  /** Outlined box. o: {color, fill, width, rx, dash, fillOpacity} */
  F.box = (x, y, w, h, o = {}) => G.rect(x, y, w, h, { fill: o.fill || C.panel, color: o.color || C.ink, width: o.width || 1.8, rx: o.rx == null ? 6 : o.rx, dash: o.dash, fillOpacity: o.fillOpacity });
  /** Box of a block diagram with centered lines of text. o as for F.box plus {size, weight, textColor, lh}. */
  F.block = (x, y, w, h, lines, o = {}) => {
    const ls = [].concat(lines);
    const size = o.size || 13;
    const lh = o.lh || size + 4;
    let s = F.box(x, y, w, h, o);
    const y0 = y + h / 2 - ((ls.length - 1) * lh) / 2 + size * 0.36;
    ls.forEach((t, i) => (s += G.text(x + w / 2, y0 + i * lh, t, { size, weight: o.weight || 700, anchor: 'middle', color: o.textColor || C.ink })));
    return s;
  };
  /** Dimension: a double-headed arrow from x1 to x2 at height y with a label (above; below with o.below). o: {color, size, dy} */
  F.dim = (x1, x2, y, label, o = {}) => {
    const col = o.color || C.ana;
    let s = G.arrow(x1, y, x2, y, { color: col, width: 1.8, both: true, head: o.head || 7 });
    if (label) s += G.text((x1 + x2) / 2 + (o.dx || 0), y + (o.below ? 17 : -7) + (o.dy || 0), label, { size: o.size || 13, weight: 700, anchor: 'middle', color: col });
    return s;
  };
  /**
   * A row of bit cells like S.cells, with tinted cells: o.tint(i, v) returns a color (or nothing); such a cell gets a soft
   * fill, an outline and a digit of that color. Other options and the returned object as for S.cells.
   */
  F.cells = (x, y, vals, o = {}) => {
    const tint = o.tint || (() => null);
    const r = G.cells(x, y, vals, Object.assign({}, o, {
      fill: (i, v) => (tint(i, v) ? 'none' : o.fill ? o.fill(i, v) : C.panel),
      stroke: (i, v) => tint(i, v) || (o.stroke && o.stroke(i, v)),
      color: (i, v) => tint(i, v) || (o.color && o.color(i, v)),
    }));
    let under = '';
    vals.forEach((v, i) => {
      const c = tint(i, v);
      if (c) under += F.area(r.cx[i] - r.cw / 2, y, r.cw, r.h, c, o.tintOpacity || 0.14);
    });
    r.svg = under + r.svg;
    return r;
  };
  /** The × of a programmed connection in an array drawing. */
  F.cross = (x, y, o = {}) => {
    const d = o.r || 5;
    const st = { color: o.color || C.acc, width: o.width || 2.4 };
    return G.line(x - d, y - d, x + d, y + d, st) + G.line(x - d, y + d, x + d, y - d, st);
  };
  /** ⊕ node of a data-flow drawing (one XOR gate), radius o.r (9). */
  F.xorNode = (x, y, o = {}) => {
    const r = o.r || 9;
    const col = o.color || C.ink;
    return G.circle(x, y, r, { color: col, width: 1.8, fill: o.fill || C.panel }) + G.line(x - r, y, x + r, y, { color: col, width: 1.6, cap: 'butt' }) + G.line(x, y - r, x, y + r, { color: col, width: 1.6, cap: 'butt' });
  };
  /** A gate pointing down: (x, y) is the middle of its input side (the top). Returns {svg, ins, out} in page coordinates. */
  F.gateDown = (type, x, y, o = {}) => {
    const g = G.gate(type, x, y, o);
    const turn = (p) => [r1(x - (p[1] - y)), r1(y + (p[0] - x))];
    return { svg: '<g transform="rotate(90 ' + r1(x) + ' ' + r1(y) + ')">' + g.svg + '</g>', ins: g.ins.map(turn), out: turn(g.out), w: g.w };
  };
  /** Zig-zag resistor between (x1, y1) and (x2, y2) (horizontal or vertical), with its leads. o: {color, len (40)} */
  F.res = (x1, y1, x2, y2, o = {}) => {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const len = Math.min(o.len || 40, L);
    const ux = (x2 - x1) / L;
    const uy = (y2 - y1) / L;
    const s0 = (L - len) / 2;
    const pts = [[x1, y1], [x1 + ux * s0, y1 + uy * s0]];
    for (let k = 0; k < 6; k++) {
      const t = s0 + (len * (k + 0.5)) / 6;
      const d = k % 2 ? 6.5 : -6.5;
      pts.push([x1 + ux * t - uy * d, y1 + uy * t + ux * d]);
    }
    pts.push([x1 + ux * (s0 + len), y1 + uy * (s0 + len)], [x2, y2]);
    return G.wire(pts, { color: o.color || C.wire, width: 2 });
  };
  /** Capacitor in a vertical wire from (x, y1) down to (x, y2): two plates in the middle. o: {color, w (plate width, 22)} */
  F.cap = (x, y1, y2, o = {}) => {
    const col = o.color || C.wire;
    const ym = (y1 + y2) / 2;
    const w = (o.w || 22) / 2;
    return G.wire([[x, y1], [x, ym - 3.5]], { color: col }) + G.wire([[x, ym + 3.5], [x, y2]], { color: col }) +
      G.line(x - w, ym - 3.5, x + w, ym - 3.5, { color: col, width: 2.4 }) + G.line(x - w, ym + 3.5, x + w, ym + 3.5, { color: col, width: 2.4 });
  };
  /** Diode in a vertical wire, conducting upward (anode at the bottom) from (x, y2) to (x, y1), y1 < y2. o: {color} */
  F.diode = (x, y1, y2, o = {}) => {
    const col = o.color || C.wire;
    const ym = (y1 + y2) / 2;
    return G.wire([[x, y1], [x, ym - 7]], { color: col }) + G.wire([[x, ym + 7], [x, y2]], { color: col }) +
      '<polygon points="' + r1(x - 8) + ',' + r1(ym + 7) + ' ' + r1(x + 8) + ',' + r1(ym + 7) + ' ' + r1(x) + ',' + r1(ym - 7) + '" style="fill:' + C.panel + ';stroke:' + col + ';stroke-width:2;stroke-linejoin:round"/>' +
      G.line(x - 8, ym - 7, x + 8, ym - 7, { color: col, width: 2.2 });
  };
  /** 2-to-1 multiplexer (a trapezoid, inputs on the left). (x, y) = middle of its left side. o: {h (52), w (26), labels: ['0', '1']}
   *  Returns {svg, ins: [[x, y], [x, y]], out, sel: [x, y] (bottom, for the select line), top: [x, y]}. */
  F.mux = (x, y, o = {}) => {
    const h = o.h || 52;
    const w = o.w || 26;
    const sl = h * 0.16;
    let s = '<polygon points="' + r1(x) + ',' + r1(y - h / 2) + ' ' + r1(x + w) + ',' + r1(y - h / 2 + sl) + ' ' + r1(x + w) + ',' + r1(y + h / 2 - sl) + ' ' + r1(x) + ',' + r1(y + h / 2) + '" style="fill:' + C.panel + ';stroke:' + (o.color || C.ink) + ';stroke-width:2;stroke-linejoin:round"/>';
    const ys = [y - h * 0.24, y + h * 0.24];
    (o.labels || ['0', '1']).forEach((t, i) => (s += G.text(x + 5, ys[i] + 4.2, t, { size: 11.5, weight: 600, color: C.muted, raw: true })));
    return { svg: s, ins: [[x, ys[0]], [x, ys[1]]], out: [x + w, y], sel: [x + w / 2, y + h / 2 - sl / 2], top: [x + w / 2, y - h / 2 + sl / 2] };
  };
  /** D flip-flop box. (x, y) = top-left corner. o: {w (56), h (64)}. Returns {svg, d, q, clk (the clock pin, on the left)}. */
  F.dff = (x, y, o = {}) => {
    const w = o.w || 56;
    const h = o.h || 64;
    let s = F.box(x, y, w, h, { rx: 4 });
    s += G.text(x + 7, y + h * 0.3 + 4.5, 'D', { size: 13, weight: 700 }) + G.text(x + w - 7, y + h * 0.3 + 4.5, 'Q', { size: 13, weight: 700, anchor: 'end' });
    const cy = y + h * 0.74;
    s += G.path('M' + r1(x) + ',' + r1(cy - 7) + ' L' + r1(x + 10) + ',' + r1(cy) + ' L' + r1(x) + ',' + r1(cy + 7), { width: 1.8 });
    return { svg: s, d: [x, y + h * 0.3], q: [x + w, y + h * 0.3], clk: [x, cy] };
  };
  /** Three-state buffer pointing right; (x, y) = middle of its input side. Returns {svg, in, out, en: [x, y] (top, for the enable line)}. */
  F.tri = (x, y, o = {}) => {
    const g = G.gate('buf', x, y, { h: o.h || 30 });
    return { svg: g.svg, in: g.ins[0], out: g.out, en: [x + g.w * 0.45, y - (o.h || 30) * 0.275] };
  };
  /**
   * Plot frame. o: {x, y, w, h (the plot area), x0, x1, y0, y1 (data range), xlog, ylog}
   * Returns {X(v), Y(v), frame(), xticks(vals, fmt), yticks(vals, fmt), xlabel(t), ylabel(t, dx), curve(fn | points, o), point(x, y, o)}:
   * each method returns an SVG fragment; curve samples a function at 120 points.
   */
  F.plot = (o) => {
    const lx = (v) => (o.xlog ? Math.log10(v) : v);
    const ly = (v) => (o.ylog ? Math.log10(v) : v);
    const X = (v) => o.x + ((lx(v) - lx(o.x0)) / (lx(o.x1) - lx(o.x0))) * o.w;
    const Y = (v) => o.y + o.h - ((ly(v) - ly(o.y0)) / (ly(o.y1) - ly(o.y0))) * o.h;
    const P = { X, Y };
    P.frame = () => G.wire([[o.x, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h]], { color: C.ink, width: 1.8 });
    P.xticks = (vals, fmt, grid) => vals.map((v) => (grid === false ? '' : G.line(X(v), o.y, X(v), o.y + o.h, { color: C.grid, width: 1 })) + G.line(X(v), o.y + o.h, X(v), o.y + o.h + 5, { color: C.ink, width: 1.4 }) +
      G.text(X(v), o.y + o.h + 19, fmt ? fmt(v) : String(v), { size: 12, anchor: 'middle', color: C.muted, raw: true })).join('');
    P.yticks = (vals, fmt, grid) => vals.map((v) => (grid === false ? '' : G.line(o.x, Y(v), o.x + o.w, Y(v), { color: C.grid, width: 1 })) + G.line(o.x - 5, Y(v), o.x, Y(v), { color: C.ink, width: 1.4 }) +
      G.text(o.x - 9, Y(v) + 4.2, fmt ? fmt(v) : String(v), { size: 12, anchor: 'end', color: C.muted, raw: true })).join('');
    P.xlabel = (t) => G.text(o.x + o.w / 2, o.y + o.h + 39, t, { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    P.ylabel = (t, dx) => '<g transform="rotate(-90 ' + r1(o.x - (dx || 46)) + ' ' + r1(o.y + o.h / 2) + ')">' + G.text(o.x - (dx || 46), o.y + o.h / 2, t, { size: 12.5, weight: 600, anchor: 'middle', color: C.muted }) + '</g>';
    P.curve = (fn, q = {}) => {
      let pts;
      if (typeof fn === 'function') {
        pts = [];
        const a = q.from == null ? o.x0 : q.from;
        const b = q.to == null ? o.x1 : q.to;
        for (let k = 0; k <= 120; k++) {
          const v = o.xlog ? a * Math.pow(b / a, k / 120) : a + ((b - a) * k) / 120;
          pts.push([v, fn(v)]);
        }
      } else pts = fn;
      return G.wire(pts.map((p) => [X(p[0]), Y(p[1])]), { color: q.color || C.acc, width: q.width || 2.4, dash: q.dash });
    };
    P.point = (x, y, q = {}) => '<circle cx="' + r1(X(x)) + '" cy="' + r1(Y(y)) + '" r="' + (q.r || 4.5) + '" style="fill:' + (q.color || C.acc) + ';stroke:' + C.bg + ';stroke-width:1.5"/>';
    return P;
  };

  /** Format nanoseconds nicely: 1.234 → "1.23 ns". */
  L2.ns = (v) => (v == null || !isFinite(v) ? '—' : (Math.round(v * 100) / 100).toFixed(2) + ' ns');
})();
