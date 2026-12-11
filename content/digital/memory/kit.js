/* Digital → Memory (Stage 4). Shared helpers for the memory sims and lesson figures (EL.memKit).
 *   - number formatting: hex, binary, word counts (1K, 64K, 2M)
 *   - canvas helpers: MOS transistors in any orientation, analog-level colours, buses with a width
 *     slash, tri-state buffers, hatched "invalid data" boxes, high-impedance pads
 *   - SVG helpers for the lesson figures (theme-aware: CSS variables only)
 * Builds on EL.draw (D) and EL.blocksKit (K).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const M = (EL.memKit = EL.memKit || {});
  const TH = () => EL.theme();

  /* ------------------------------------------------------------ numbers */
  M.hex = (n, d = 1) => (n >>> 0).toString(16).toUpperCase().padStart(d, '0');
  M.bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  /** 1024 → '1K', 65536 → '64K', 2^21 → '2M', 300 → '300'. */
  M.words = (n) => {
    const u = [[2 ** 30, 'G'], [2 ** 20, 'M'], [2 ** 10, 'K']];
    for (const [v, s] of u) if (n >= v && n % v === 0) return n / v + s;
    return String(n);
  };
  /** Accepted spellings of a hex number: 'C00', '0xC00', '0C00', 'c00h', 'C00₁₆' … */
  M.hexAnswers = (n, digits) => {
    const s = M.hex(n, digits);
    const bare = M.hex(n, 1);
    const set = new Set([s, bare, '0x' + s, '0x' + bare, s + 'h', bare + 'h', s.toLowerCase(), bare.toLowerCase(), '0x' + s.toLowerCase(), '0x' + bare.toLowerCase(), s + '₁₆', '$' + s]);
    return Array.from(set);
  };
  /** Accept an address range a–b written in hexadecimal in the usual ways (1000–1FFF, 0x1000-0x1FFF, 1000h to 1FFFh …). */
  M.rangeAnswers = (a, b, digits) => {
    const A = M.hex(a, digits), B = M.hex(b, digits);
    const forms = [[A, B], ['0x' + A, '0x' + B], [A + 'h', B + 'h'], ['$' + A, '$' + B]];
    const seps = ['-', '–', ' - ', ' – ', ' to ', '..', '...', ' … ', '…'];
    const out = new Set();
    forms.forEach(([x, y]) => seps.forEach((sp) => out.add(x + sp + y)));
    return Array.from(out);
  };
  /** Accept a bit string with or without spaces. */
  M.bitAnswers = (s) => {
    const out = new Set([s, s.split('').join(' ')]);
    if (s.length > 4) {
      let g = '';
      for (let i = 0; i < s.length; i++) g += (i && (s.length - i) % 4 === 0 ? ' ' : '') + s[i];
      out.add(g);
    }
    return Array.from(out);
  };

  /* ------------------------------------------------------------ colours */
  const rgb = (c) => {
    c = String(c || '').trim();
    let m = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
    if (m) return [parseInt(m[1] + m[1], 16), parseInt(m[2] + m[2], 16), parseInt(m[3] + m[3], 16)];
    m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
    if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
    m = c.match(/^rgba?\(([^)]+)\)$/i);
    if (m) return m[1].split(',').slice(0, 3).map((s) => parseFloat(s));
    return [128, 128, 128];
  };
  /** Mix two colours: f = 0 → a, f = 1 → b. */
  M.mix = (a, b, f) => {
    const A = rgb(a), B = rgb(b);
    const k = Math.max(0, Math.min(1, f));
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',') + ')';
  };
  /** Colour of an analog node voltage between 0 (low colour) and vdd (high colour). */
  M.vcol = (v, vdd) => {
    const t = TH();
    return M.mix(t.low, t.high, v / vdd);
  };
  M.rgba = (c, a) => K.rgba(c, a);

  /* ------------------------------------------------------------ canvas parts */
  /**
   * MOS transistor. The channel runs between ends a and b; the gate plate sits on one side.
   *   o: {x, y (centre), orient:'v'|'h', len (distance a–b), type:'n'|'p', on (0..1), gateSide:
   *       'left'|'right' (orient v) or 'top'|'bottom' (orient h), lead (gate lead length), name,
   *       nameSide, color (wire colour), gateColor, size (label size)}
   * Returns {a, b, gate} (end points: a = top/left, b = bottom/right, gate = end of the gate lead).
   */
  M.mos = function (g, o) {
    const t = TH();
    const v = o.orient !== 'h';
    const L = o.len || 56;
    const half = Math.min(14, L / 2 - 5);
    const on = Math.max(0, Math.min(1, o.on == null ? 0 : +o.on));
    const side = o.gateSide || (v ? 'left' : 'top');
    const sgn = side === 'left' || side === 'top' ? -1 : 1;
    const lead = o.lead == null ? 16 : o.lead;
    const col = o.color || t.wire;
    // local frame: u along the channel (a → b), w across (towards the gate is sgn)
    const P = (u, w) => (v ? [o.x + w, o.y + u] : [o.x + u, o.y + w]);
    const chW = 9 * sgn; // channel offset from the a–b axis
    D.wire(g, [P(-L / 2, 0), P(-half, 0), P(-half, chW)], { color: col, width: 2 });
    D.wire(g, [P(half, chW), P(half, 0), P(L / 2, 0)], { color: col, width: 2 });
    // channel
    g.save();
    if (on > 0.5) {
      g.shadowColor = t.good;
      g.shadowBlur = 8;
    }
    g.strokeStyle = on > 0.5 ? t.good : on > 0.05 ? M.mix(t.muted, t.good, on) : t.muted;
    g.lineWidth = on > 0.5 ? 4.2 : 2;
    if (on <= 0.05) g.setLineDash([3.5, 3]);
    g.beginPath();
    g.moveTo(...P(-half - 3, chW));
    g.lineTo(...P(half + 3, chW));
    g.stroke();
    g.restore();
    // gate plate
    const gw = chW + 6 * sgn;
    D.wire(g, [P(-half + 1, gw), P(half - 1, gw)], { color: o.gateColor || t.ink, width: 2.4 });
    let gEnd = gw;
    if (o.type === 'p') {
      const [bx, by] = P(0, gw + 4.5 * sgn);
      g.save();
      g.strokeStyle = o.gateColor || t.ink;
      g.lineWidth = 1.8;
      g.fillStyle = t.simBg;
      g.beginPath();
      g.arc(bx, by, 4, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
      gEnd = gw + 9 * sgn;
    }
    const gate = P(0, gEnd + lead * sgn);
    if (lead > 0) D.wire(g, [P(0, gEnd), gate], { color: o.gateColor || t.ink, width: 2 });
    if (o.name) {
      const ns = o.nameSide || -sgn; // opposite the gate by default
      const sz = o.size || 11;
      const [lx, ly] = P(0, ns * 14);
      D.label(g, o.name, lx + (v ? (ns > 0 ? 2 : -2) : 0), ly + (v ? 0 : ns * 2), {
        size: sz, bold: true, color: o.type === 'p' ? t.analog : t.digital,
        align: v ? (ns > 0 ? 'left' : 'right') : 'center',
      });
    }
    return { a: P(-L / 2, 0), b: P(L / 2, 0), gate };
  };

  /** A bus: thick line with a slash and the number of lines. o: {color, width, n, slashAt (0..1), label} */
  M.bus = function (g, pts, o = {}) {
    const t = TH();
    const col = o.color || t.digital;
    D.wire(g, pts, { color: col, width: o.width || 4 });
    if (o.n) {
      const L = D.pathLength(pts);
      const [x, y, ang] = D.pointAt(pts, L * (o.slashAt == null ? 0.5 : o.slashAt));
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      g.strokeStyle = col;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-5, 7);
      g.lineTo(5, -7);
      g.stroke();
      g.restore();
      const horiz = Math.abs(Math.cos(ang)) > 0.7;
      D.label(g, String(o.n), x + (horiz ? 0 : 8), y + (horiz ? -12 : -6), { size: o.size || 10.5, bold: true, mono: true, color: col, align: horiz ? 'center' : 'left' });
    }
  };

  /** Tri-state buffer pointing in direction dir ('down'|'up'|'right'|'left'); en = enabled. Returns pins. */
  M.tristate = function (g, x, y, s, en, dir = 'down', o = {}) {
    const t = TH();
    const ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[dir];
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(-s / 2, -s / 2);
    g.lineTo(s / 2, 0);
    g.lineTo(-s / 2, s / 2);
    g.closePath();
    g.fillStyle = en ? K.rgba(t.accent, t.dark ? 0.3 : 0.16) : t.panel;
    g.fill();
    g.strokeStyle = en ? t.accent : o.dim ? t.muted : t.ink;
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
    const R = (u, w) => [x + u * Math.cos(ang) - w * Math.sin(ang), y + u * Math.sin(ang) + w * Math.cos(ang)];
    return { in: R(-s / 2, 0), out: R(s / 2, 0), en: R(0, -s * 0.28 - 6) };
  };

  /** Hatched box (data not valid yet). */
  M.hatch = function (g, x, y, w, h, color, o = {}) {
    if (w <= 0) return;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.strokeStyle = K.rgba(color, o.alpha || 0.8);
    g.lineWidth = 1.1;
    g.beginPath();
    for (let xx = x - h; xx < x + w + h; xx += o.step || 6) {
      g.moveTo(xx, y + h);
      g.lineTo(xx + h, y);
    }
    g.stroke();
    g.restore();
  };

  /** Pad that shows 0, 1 or Z (high impedance). v: 0 | 1 | null(Z). */
  M.pad = function (g, x, y, label, v, o = {}) {
    if (v === 0 || v === 1) return K.pad(g, x, y, label, v, o);
    const t = TH();
    const s = o.size || 22;
    g.save();
    D.roundRect(g, x - s / 2, y - s / 2, s, s, 5);
    g.fillStyle = t.panel;
    g.fill();
    g.setLineDash([3, 2.5]);
    g.strokeStyle = t.muted;
    g.lineWidth = 1.3;
    g.stroke();
    g.restore();
    D.label(g, 'Z', x, y + 0.5, { align: 'center', size: o.fs || 13, bold: true, mono: true, color: t.muted });
    if (label) {
      const side = o.side || 'left';
      const fs = o.labelSize || 13;
      const lo = { size: fs, bold: true, color: o.labelColor || t.ink };
      if (side === 'left') K.lbl(g, label, x - s / 2 - 6, y, Object.assign(lo, { align: 'right' }));
      else if (side === 'right') K.lbl(g, label, x + s / 2 + 6, y, Object.assign(lo, { align: 'left' }));
      else if (side === 'above') K.lbl(g, label, x, y - s / 2 - 9, Object.assign(lo, { align: 'center' }));
      else K.lbl(g, label, x, y + s / 2 + 10, Object.assign(lo, { align: 'center' }));
    }
  };

  /** Bus segment of a timing diagram: a hexagon from xa to xb between top and bot, with a label. */
  M.busSeg = function (g, xa, xb, top, bot, txt, col, o = {}) {
    const t = TH();
    if (xb - xa < 1) return;
    const mid = (top + bot) / 2;
    const ch = Math.min(4, (xb - xa) / 3);
    g.save();
    g.beginPath();
    g.moveTo(xa, mid);
    g.lineTo(xa + ch, top);
    g.lineTo(o.open ? xb : xb - ch, top);
    if (!o.open) g.lineTo(xb, mid);
    g.lineTo(o.open ? xb : xb - ch, bot);
    g.lineTo(xa + ch, bot);
    g.closePath();
    if (o.fill) {
      g.fillStyle = o.fill;
      g.fill();
    }
    g.strokeStyle = col;
    g.lineWidth = o.lw || 1.6;
    if (o.dash) g.setLineDash(o.dash);
    g.stroke();
    g.restore();
    if (o.hatch) {
      g.save();
      g.beginPath();
      g.moveTo(xa, mid);
      g.lineTo(xa + ch, top);
      g.lineTo(xb - ch, top);
      g.lineTo(xb, mid);
      g.lineTo(xb - ch, bot);
      g.lineTo(xa + ch, bot);
      g.closePath();
      g.clip();
      M.hatch(g, xa, top, xb - xa, bot - top, o.hatch, { alpha: 0.75 });
      g.restore();
    }
    if (txt) {
      g.save();
      g.font = '600 ' + (o.size || 11) + 'px ' + t.mono;
      const tw = g.measureText(txt).width;
      g.restore();
      if (xb - xa > tw + 8) D.label(g, txt, (xa + xb) / 2, mid + 0.5, { align: 'center', size: o.size || 11, mono: true, bold: true, color: col, bg: o.hatch ? K.rgba(t.simBg, 0.9) : null, pad: 2 });
    }
  };

  /** Z line of a timing diagram (floating bus): a dashed line in the middle. */
  M.zLine = function (g, xa, xb, top, bot, col) {
    if (xb - xa < 1) return;
    const mid = (top + bot) / 2;
    g.save();
    g.strokeStyle = col;
    g.lineWidth = 1.4;
    g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(xa, mid);
    g.lineTo(xb, mid);
    g.stroke();
    g.restore();
  };

  /** Logic row of a timing diagram from a list of [t, level] changes (level 0/1), clipped to [t0, t1]. */
  M.logicRow = function (g, X, t0, t1, changes, top, bot, col, o = {}) {
    const t = TH();
    let v = changes.length ? changes[0][1] : 0;
    const segs = [];
    let ta = t0;
    changes.forEach(([tc, vc], i) => {
      if (i === 0 && tc <= t0) {
        v = vc;
        return;
      }
      if (tc <= t0) {
        v = vc;
        return;
      }
      if (tc >= t1) return;
      segs.push([ta, tc, v]);
      ta = tc;
      v = vc;
    });
    segs.push([ta, t1, v]);
    g.save();
    g.fillStyle = K.rgba(col, t.dark ? 0.16 : 0.1);
    segs.forEach(([a, b, vv]) => vv && g.fillRect(X(a), top, X(b) - X(a), bot - top));
    g.strokeStyle = col;
    g.lineWidth = o.lw || 2;
    g.lineJoin = 'round';
    g.beginPath();
    segs.forEach(([a, b, vv], i) => {
      const yy = vv ? top : bot;
      if (i === 0) g.moveTo(X(a), yy);
      else g.lineTo(X(a), yy);
      g.lineTo(X(b), yy);
    });
    g.stroke();
    g.restore();
  };

  /* ------------------------------------------------------------ SVG helpers for lesson figures */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const S = (M.svg = {});
  S.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">';
  S.close = () => '</svg>';
  S.text = (x, y, s, o = {}) =>
    '<text x="' + x + '" y="' + y + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    ' style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 500) + ' ' + (o.size || 12) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || 'var(--c-ink)') + '">' + s + '</text>';
  /** Text with an overbar (active-low signal names). */
  S.textBar = (x, y, s, o = {}) => {
    const size = o.size || 12;
    const w = String(s).replace(/<[^>]+>/g, '').length * size * (o.mono ? 0.62 : 0.6);
    const x0 = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
    return S.text(x, y, s, o) + S.line(x0, y - size * 0.92, x0 + w, y - size * 0.92, { color: o.color || 'var(--c-ink)', width: 1.2 });
  };
  S.line = (x1, y1, x2, y2, o = {}) =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linecap:round"/>';
  S.poly = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => p[0] + ',' + p[1]).join(' ') + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linejoin:round;stroke-linecap:round"/>';
  S.polygon = (pts, o = {}) =>
    '<polygon points="' + pts.map((p) => p[0] + ',' + p[1]).join(' ') + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + ';stroke-linejoin:round"/>';
  S.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.rx == null ? 6 : o.rx) + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.color || 'var(--c-line)') + ';stroke-width:' + (o.width || 1.4) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  S.circle = (x, y, r, o = {}) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + '"/>';
  S.dot = (x, y, o = {}) => S.circle(x, y, o.r || 3.2, { fill: o.color || 'var(--c-ink)', color: o.color || 'var(--c-ink)', width: 1 });
  S.arrow = (x1, y1, x2, y2, o = {}) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hd = o.head || 7;
    const col = o.color || 'var(--c-ink)';
    const tip = (x, y, ang) => '<polygon points="' + x + ',' + y + ' ' + (x - hd * Math.cos(ang - 0.4)) + ',' + (y - hd * Math.sin(ang - 0.4)) + ' ' + (x - hd * Math.cos(ang + 0.4)) + ',' + (y - hd * Math.sin(ang + 0.4)) + '" style="fill:' + col + '"/>';
    let s = S.line(x1, y1, x2, y2, o) + tip(x2, y2, a);
    if (o.both) s += tip(x1, y1, a + Math.PI);
    return s;
  };
  /** Bus line with a width slash. */
  S.bus = (pts, n, o = {}) => {
    const col = o.color || 'var(--c-digital)';
    let s = S.poly(pts, { color: col, width: o.width || 3.2 });
    if (n != null) {
      const i = o.seg || 0;
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const f = o.at == null ? 0.5 : o.at;
      const x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f;
      s += S.line(x - 5, y + 7, x + 5, y - 7, { color: col, width: 1.4 });
      const horiz = Math.abs(x2 - x1) > Math.abs(y2 - y1);
      s += S.text(horiz ? x : x + 8, horiz ? y - 10 : y - 4, String(n), { size: 10.5, weight: 700, mono: true, color: col, anchor: horiz ? 'middle' : 'start' });
    }
    return s;
  };
  /**
   * MOS transistor (SVG). Vertical channel when o.orient = 'v' (ends at top and bottom), horizontal
   * when 'h'. (x, y) = centre on the a–b axis; len = distance between the ends.
   * o: {type:'n'|'p', gateSide, len, color, lead, name}
   */
  S.mos = (x, y, o = {}) => {
    const v = o.orient !== 'h';
    const L = o.len || 50;
    const half = Math.min(13, L / 2 - 5);
    const side = o.gateSide || (v ? 'left' : 'top');
    const sg = side === 'left' || side === 'top' ? -1 : 1;
    const P = (u, w) => (v ? [x + w, y + u] : [x + u, y + w]);
    const col = o.color || 'var(--c-ink)';
    const ch = 8 * sg;
    let s = S.poly([P(-L / 2, 0), P(-half, 0), P(-half, ch)], { color: col, width: 1.8 });
    s += S.poly([P(half, ch), P(half, 0), P(L / 2, 0)], { color: col, width: 1.8 });
    s += S.line(...P(-half - 3, ch), ...P(half + 3, ch), { color: col, width: 3 });
    const gw = ch + 6 * sg;
    s += S.line(...P(-half + 1, gw), ...P(half - 1, gw), { color: col, width: 2.2 });
    let gEnd = gw;
    if (o.type === 'p') {
      const [bx, by] = P(0, gw + 4.5 * sg);
      s += S.circle(bx, by, 4, { color: col, fill: 'var(--c-panel)', width: 1.6 });
      gEnd = gw + 9 * sg;
    }
    const lead = o.lead == null ? 12 : o.lead;
    const gate = P(0, gEnd + lead * sg);
    if (lead > 0) s += S.line(...P(0, gEnd), ...gate, { color: col, width: 1.8 });
    if (o.name) {
      const ns = -sg;
      const [lx, ly] = P(0, ns * 13);
      s += S.text(lx, ly + (v ? 4 : ns > 0 ? 10 : -2), o.name, { size: 11, weight: 700, color: o.type === 'p' ? 'var(--c-analog)' : 'var(--c-digital)', anchor: v ? (ns > 0 ? 'start' : 'end') : 'middle' });
    }
    return { svg: s, a: P(-L / 2, 0), b: P(L / 2, 0), gate };
  };
  /** Capacitor (SVG) between (x, y1) and (x, y2), vertical. */
  S.cap = (x, y1, y2, o = {}) => {
    const m = (y1 + y2) / 2;
    const gap = o.gap || 7;
    const pw = o.plate || 13;
    const col = o.color || 'var(--c-ink)';
    return S.line(x, y1, x, m - gap / 2, { color: col, width: 1.8 }) + S.line(x, m + gap / 2, x, y2, { color: col, width: 1.8 }) +
      S.line(x - pw, m - gap / 2, x + pw, m - gap / 2, { color: col, width: 2.6 }) + S.line(x - pw, m + gap / 2, x + pw, m + gap / 2, { color: col, width: 2.6 });
  };
  /** Ground symbol (SVG) with its top at (x, y). */
  S.ground = (x, y, o = {}) => {
    const col = o.color || 'var(--c-ink)';
    return S.line(x, y, x, y + 6, { color: col, width: 1.8 }) + S.line(x - 10, y + 6, x + 10, y + 6, { color: col, width: 1.8 }) +
      S.line(x - 6, y + 10, x + 6, y + 10, { color: col, width: 1.8 }) + S.line(x - 2, y + 14, x + 2, y + 14, { color: col, width: 1.8 });
  };
  /** Inverter triangle (SVG) pointing right (dir 1) or left (dir −1), input at (x, y). Returns {svg, out}. */
  S.inv = (x, y, dir = 1, o = {}) => {
    const w = o.w || 30, hh = o.h || 15;
    const col = o.color || 'var(--c-ink)';
    const tipX = x + dir * w;
    let s = S.polygon([[x, y - hh], [x, y + hh], [tipX, y]], { color: col, fill: 'var(--c-panel)', width: 1.7 });
    s += S.circle(tipX + dir * 4, y, 4, { color: col, fill: 'var(--c-panel)', width: 1.6 });
    return { svg: s, out: [tipX + dir * 8, y] };
  };
})();
