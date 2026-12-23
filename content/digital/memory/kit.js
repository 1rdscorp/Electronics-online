/* Digital → Memory (Stage 4). Shared helpers for the memory sims and lesson figures (EL.memKit).
 *   - number formatting: hex, binary, word counts (1K, 64K, 2M)
 *   - canvas helpers: MOS transistors in any orientation, analog-level colors, buses with a width
 *     slash, tri-state buffers, hatched "invalid data" boxes, high-impedance pads
 *   - M.fig: the builder of the lesson figures (theme-aware: CSS variables only), on EL.semiKit.fig and EL.dlogic.svg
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

  /* ------------------------------------------------------------ colors */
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
  /** Mix two colors: f = 0 → a, f = 1 → b. */
  M.mix = (a, b, f) => {
    const A = rgb(a), B = rgb(b);
    const k = Math.max(0, Math.min(1, f));
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',') + ')';
  };
  /** Color of an analog node voltage between 0 (low color) and vdd (high color). */
  M.vcol = (v, vdd) => {
    const t = TH();
    return M.mix(t.low, t.high, v / vdd);
  };
  M.rgba = (c, a) => K.rgba(c, a);

  /* ------------------------------------------------------------ canvas parts */
  /**
   * MOS transistor. The channel runs between ends a and b; the gate plate sits on one side.
   *   o: {x, y (center), orient:'v'|'h', len (distance a–b), type:'n'|'p', on (0..1), gateSide:
   *       'left'|'right' (orient v) or 'top'|'bottom' (orient h), lead (gate lead length), name,
   *       nameSide, color (wire color), gateColor, size (label size)}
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
    // local frame: u along the channel (a → b), w across (toward the gate is sgn)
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

  /* ------------------------------------------------------------ lesson figures
   * M.fig(width, height, ariaLabel) -> builder. It is the inline-SVG builder of the semiconductor lessons
   * (EL.semiKit.fig: wire, line, path, rect, circle, poly, text with _{sub} and ^{sup}, arrow, dot, term, gnd,
   * cap, axes, curve, raw, svg …) with the parts that the memory figures share, so that they have one look.
   * Every color is a CSS variable (b.C), so the figures follow the theme.
   *   b.panel(x, y, w, h, title, o)        quiet frame with a title; o: {sub (second line), c}
   *   b.block(x, y, w, h, title, sub, o)   named block (a chip, a decoder); o: {c, fill, sz, mono, tc, dash}
   *   b.bar(x, y, s, o)                    signal name in the mono font with an overbar (active low); o as b.text
   *   b.busline(pts, o)                    thick bus through the points; o: {c, w, n (width label at a slash),
   *                                        seg, at (where the slash sits), head: 'end' | 'start' | 'both'}
   *   b.mos(type, x, y, o) -> {a, b, g}    MOS transistor drawn as a switch, in the look of the logic lessons;
   *                                        (x, y) = middle of the source-drain line; o: {orient: 'v' | 'h',
   *                                        gateSide: 'left' | 'right' | 'top' | 'bottom', len, lead, on}
   *   b.inv(x, y, o) -> {in, out}          inverter, input at (x, y); o: {left (points left), w, h, c}
   *   b.tri(x, y, dir, o) -> {in, out, en} tri-state buffer, input at (x, y), pointing 'up' | 'down' | 'left' | 'right'
   *   b.gate(type, x, y, o)                gate symbol of the logic lessons (EL.dlogic.svg.gate)
   *   b.cells(x, y, vals, o)               row of bit cells (EL.dlogic.svg.cells) -> its geometry
   *   b.steps(X, y0, y1, pts, tEnd, o)     logic waveform from [[time, level]…] through the time scale X; o: {c, w, sl (edge px)}
   *   b.busv(x1, x2, y, text, o)           bus value of a timing diagram: a long hexagon with text in it
   *   b.hatch(x1, x2, y, h, o)             hatched band of a timing diagram (data not valid)
   *   b.zline(x1, x2, y, o)                dashed mid-level line (floating bus, Z)
   *   b.dim(x1, x2, y, text, o)            dimension line with a head at both ends and a label; o: {c, below, sz, b}
   *   b.flow(x, y, dx, dy, o)              arrowhead on a wire at (x, y) pointing along (dx, dy): a current marker
   *   b.num(x, y, n, o)                    numbered marker (a small filled circle with a digit)
   */
  M.fig = function (W, H, aria) {
    const b = EL.semiKit.fig(W, H, aria);
    const C = (b.C = Object.assign({ digital: 'var(--c-digital)', page: 'var(--c-bg)', high: 'var(--c-high)', low: 'var(--c-low)' }, b.C));
    const DS = EL.dlogic.svg;
    b.panel = (x, y, w, h, title, q) => {
      q = q || {};
      b.rect(x, y, w, h, { c: C.line, w: 1.2, r: 10 });
      if (title) b.text(x + 14, y + 23, title, { a: 'l', sz: 13.5, c: q.c });
      if (q.sub) b.text(x + 14, y + 41, q.sub, { a: 'l', sz: 12, b: 0, c: C.muted });
    };
    b.block = (x, y, w, h, title, sub, q) => {
      q = q || {};
      b.rect(x, y, w, h, { fill: q.fill || C.panel, c: q.c || C.ink, w: q.w || 1.8, r: q.r == null ? 6 : q.r, dash: q.dash });
      const cy = y + h / 2;
      if (title) b.text(x + w / 2, cy + (sub ? -3 : 4.5), title, { sz: q.sz || 13, b: 2, c: q.tc || q.c || C.ink, mono: q.mono });
      if (sub) b.text(x + w / 2, cy + 14, sub, { sz: 11.5, b: 0, c: C.muted, mono: q.submono });
    };
    b.bar = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 13;
      const w = String(s).length * sz * 0.6;
      const x0 = q.a === 'l' ? x : q.a === 'r' ? x - w : x - w / 2;
      b.text(x, y, s, Object.assign({ mono: 1 }, q, { sz }));
      b.line(x0, y - sz * 0.98, x0 + w, y - sz * 0.98, { c: q.c || C.ink, w: 1.3, cap: 'butt' });
    };
    b.busline = (pts, q) => {
      q = q || {};
      const c = q.c || C.digital;
      const w = q.w || 3.4;
      const hd = q.hd || 11;
      const p = pts.map((v) => v.slice());
      const cut = (i, j) => {
        // shorten the end i (toward j) and put an arrowhead there
        const L = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) || 1;
        const ux = (p[j][0] - p[i][0]) / L, uy = (p[j][1] - p[i][1]) / L;
        const tip = p[i].slice();
        p[i] = [tip[0] + ux * hd, tip[1] + uy * hd];
        b.arrow(p[i][0] + ux, p[i][1] + uy, tip[0], tip[1], { c, w, head: hd });
      };
      if (q.head === 'end' || q.head === 'both') cut(p.length - 1, p.length - 2);
      if (q.head === 'start' || q.head === 'both') cut(0, 1);
      b.wire(p, { c, w, cap: 'butt' });
      if (q.n != null) {
        const i = q.seg || 0;
        const f = q.at == null ? 0.5 : q.at;
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
        const horiz = Math.abs(pts[i + 1][0] - pts[i][0]) > Math.abs(pts[i + 1][1] - pts[i][1]);
        if (horiz) b.line(x - 5, y + 8, x + 5, y - 8, { c, w: 1.6 });
        else b.line(x - 8, y + 5, x + 8, y - 5, { c, w: 1.6 });
        b.text(horiz ? x : x + 12, horiz ? y - 12 : y + 4, String(q.n), { sz: 12.5, b: 2, mono: 1, c, a: horiz ? undefined : 'l' });
      }
    };
    b.mos = (type, x, y, q) => {
      q = q || {};
      const p = String(type).toLowerCase()[0] === 'p';
      const v = q.orient !== 'h';
      const side = q.gateSide || (v ? 'left' : 'top');
      const sg = side === 'left' || side === 'top' ? -1 : 1;
      const L = q.len || 52;
      const P = (u, w) => (v ? [x + w * sg, y + u] : [x + u, y + w * sg]);
      const c = q.c || C.wire;
      b.wire([P(-L / 2, 0), P(-13, 0), P(-13, 14)], { c });
      b.wire([P(13, 14), P(13, 0), P(L / 2, 0)], { c });
      const A = P(-16, 14), B = P(16, 14);
      if (q.on === true) b.line(A[0], A[1], B[0], B[1], { c: C.good, w: 4.5 });
      else if (q.on === false) b.line(A[0], A[1], B[0], B[1], { c: C.muted, w: 2.2, dash: '4 4', cap: 'butt' });
      else b.line(A[0], A[1], B[0], B[1], { c: C.ink, w: 2.6 });
      const G1 = P(-11, 22), G2 = P(11, 22);
      b.line(G1[0], G1[1], G2[0], G2[1], { c: C.ink, w: 2.6 });
      let ge = 22;
      if (p) {
        const o = P(0, 27);
        b.circle(o[0], o[1], 4.2, { fill: C.bg, c: C.ink, w: 2 });
        ge = 31.2;
      }
      const lead = q.lead == null ? 22 : q.lead;
      const g = P(0, ge + lead);
      if (lead > 0) {
        const s = P(0, ge);
        b.line(s[0], s[1], g[0], g[1], { c: q.gc || c });
      }
      return { a: P(-L / 2, 0), b: P(L / 2, 0), g };
    };
    b.inv = (x, y, q) => {
      q = q || {};
      const d = q.left ? -1 : 1;
      const w = q.w || 30, h = q.h || 16;
      b.poly([[x, y - h], [x, y + h], [x + d * w, y]], { fill: C.panel, c: q.c || C.ink, w: 2.2 });
      b.circle(x + d * (w + 4.5), y, 4.5, { fill: C.panel, c: q.c || C.ink, w: 2 });
      return { in: [x, y], out: [x + d * (w + 9), y] };
    };
    b.tri = (x, y, dir, q) => {
      q = q || {};
      const len = q.len || 28, hw = q.hw || 15;
      const [ux, uy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir || 'right'];
      const nx = -uy, ny = ux;
      b.poly([[x + nx * hw, y + ny * hw], [x - nx * hw, y - ny * hw], [x + ux * len, y + uy * len]], { fill: q.fill || C.panel, c: q.c || C.ink, w: 2.2 });
      return { in: [x, y], out: [x + ux * len, y + uy * len], en: [x + (ux * len) / 2 + (nx * hw) / 2, y + (uy * len) / 2 + (ny * hw) / 2], en2: [x + (ux * len) / 2 - (nx * hw) / 2, y + (uy * len) / 2 - (ny * hw) / 2] };
    };
    b.gate = (type, x, y, q) => {
      const g = DS.gate(type, x, y, q || {});
      b.raw(g.svg);
      return g;
    };
    b.cells = (x, y, vals, q) => {
      const r = DS.cells(x, y, vals, q || {});
      b.raw(r.svg);
      return r;
    };
    b.steps = (X, y0, y1, pts, tEnd, q) => {
      q = q || {};
      const r = (v) => Math.round(v * 10) / 10;
      const sl = q.sl || 0;
      let d = 'M' + r(X(pts[0][0])) + ',' + (pts[0][1] ? y1 : y0);
      for (let i = 1; i < pts.length; i++) d += 'H' + r(X(pts[i][0]) - sl / 2) + 'L' + r(X(pts[i][0]) + sl / 2) + ',' + (pts[i][1] ? y1 : y0);
      d += 'H' + r(X(tEnd));
      b.path(d, { c: q.c || C.ink, w: q.w || 2.2, dash: q.dash });
    };
    b.busv = (x1, x2, y, text, q) => {
      q = q || {};
      const h = (q.h || 24) / 2, e = Math.min(6, (x2 - x1) / 2);
      const pts = [[x1, y], [x1 + e, y - h], [x2 - (q.open ? 0 : e), y - h]];
      if (!q.open) pts.push([x2, y]);
      pts.push([x2 - (q.open ? 0 : e), y + h], [x1 + e, y + h]);
      if (q.open) {
        if (q.fill) b.poly(pts, { c: 'none', w: 0, fill: q.fill, fop: q.fop });
        b.wire([pts[2], pts[1], pts[0], pts[4], pts[3]], { c: q.c || C.ink, w: q.w || 2 });
      } else b.poly(pts, { c: q.c || C.ink, w: q.w || 2, fill: q.fill || 'none', fop: q.fop, dash: q.dash });
      if (text) b.text((x1 + x2) / 2, y + 4.3, text, { sz: q.sz || 12.5, c: q.tc || q.c || C.ink, mono: q.mono, b: q.b });
    };
    b.hatch = (x1, x2, y, h, q) => {
      q = q || {};
      const c = q.c || C.muted;
      const top = y - h / 2, bot = y + h / 2;
      let d = '';
      for (let k = x1 - h; k < x2; k += q.step || 7) {
        const xs = Math.max(k, x1), xe = Math.min(k + h, x2);
        if (xe - xs < 1) continue;
        d += 'M' + xs.toFixed(1) + ',' + (bot - (xs - k)).toFixed(1) + 'L' + xe.toFixed(1) + ',' + (bot - (xe - k)).toFixed(1);
      }
      b.path(d, { c, w: 1.2, cap: 'butt' });
      b.line(x1, top, x2, top, { c, w: 1.6 });
      b.line(x1, bot, x2, bot, { c, w: 1.6 });
    };
    b.zline = (x1, x2, y, q) => {
      q = q || {};
      b.line(x1, y, x2, y, { c: q.c || C.muted, w: 1.8, dash: '5 4', cap: 'butt' });
    };
    b.dim = (x1, x2, y, text, q) => {
      q = q || {};
      const c = q.c || C.muted;
      b.arrow(x1, y, x2, y, { c, w: 1.5, head: 7, both: true });
      if (text) b.text(q.tx == null ? (x1 + x2) / 2 : q.tx, y + (q.below ? 16 : -6), text, { sz: q.sz || 12, c, b: q.b == null ? 0 : q.b, a: q.a });
    };
    b.flow = (x, y, dx, dy, q) => {
      q = q || {};
      b.arrow(x - dx * 8, y - dy * 8, x + dx * 8, y + dy * 8, { c: q.c || C.analog, w: q.w || 2.2, head: q.head || 9 });
    };
    b.num = (x, y, n, q) => {
      q = q || {};
      b.circle(x, y, 10, { fill: q.c || C.accent, c: 'none', w: 0 });
      b.text(x, y + 4.5, String(n), { sz: 12.5, b: 2, c: C.page });
    };
    return b;
  };
})();
