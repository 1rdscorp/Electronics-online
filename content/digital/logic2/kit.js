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
   * o: {size, gap, groupGap, color(i, bit) → colour, fill(i, bit), hi:[indices], font, label, labelW, align:'left'|'center'|'right'}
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
  // Theme-aware: colours are CSS variables, so the figures follow light/dark mode.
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

  /** Format nanoseconds nicely: 1.234 → "1.23 ns". */
  L2.ns = (v) => (v == null || !isFinite(v) ? '—' : (Math.round(v * 100) / 100).toFixed(2) + ' ns');
})();
