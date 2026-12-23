/* More semiconductor devices (Stage 2) — shared helpers for this folder, under EL.dev2Kit.
 *   svg.*      a small schematic kit that writes theme-aware SVG strings for lesson figures
 *   fig(w, h, ariaLabel)   figure builder in the look of the semiconductor lessons (EL.semiKit.fig) with this
 *              folder's parts: all kinds of diode, SCR, triac, diac, JFET, lamp, AC source, plot marks
 *   canvas helpers: meter boxes, SCR / triac / diac symbols, relay, strip charts, wavelength color
 *   models: Zener diode, LED colors
 * EL.semiKit (content/analog/semiconductors/kit.js) is used read-only for the diode and BJT models and its figure builder.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const SK = EL.semiKit;
  const K = (EL.dev2Kit = {});
  const TAU = Math.PI * 2;

  /* ================================================================== SVG */
  const S = (K.svg = {});
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const INK = 'var(--c-ink)';
  const WIRE = 'var(--c-wire)';

  /** Text with V_{CE}-style subscripts. o: {size, color, anchor, weight, italic, mono} */
  S.t = (x, y, s, o = {}) => {
    const size = o.size || 13;
    const col = o.color || INK;
    const fam = o.mono ? 'var(--font-mono)' : 'var(--font-body)';
    let body = '';
    const parts = String(s).split(/(_\{[^}]*\})/);
    let down = false;
    parts.forEach((p) => {
      if (!p) return;
      const m = p.match(/^_\{([^}]*)\}$/);
      if (m) {
        body += '<tspan dy="' + (down ? 0 : 3.5) + '" style="font-size:' + f1(size * 0.74) + 'px">' + m[1] + '</tspan>';
        down = true;
      } else {
        body += '<tspan dy="' + (down ? -3.5 : 0) + '">' + p + '</tspan>';
        down = false;
      }
    });
    return '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (o.anchor || 'middle') + '" style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + size + 'px ' + fam + ';fill:' + col + '">' + body + '</text>';
  };
  S.L = (x1, y1, x2, y2, o = {}) =>
    '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" style="stroke:' + (o.color || WIRE) + ';stroke-width:' + (o.w || 2) + ';stroke-linecap:round' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  /** Polyline wire. */
  S.W = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => f1(p[0]) + ',' + f1(p[1])).join(' ') + '" style="fill:none;stroke:' + (o.color || WIRE) + ';stroke-width:' + (o.w || 2) + ';stroke-linejoin:round;stroke-linecap:round' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  S.dot = (x, y, r = 3.2, col) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" style="fill:' + (col || WIRE) + '"/>';
  S.path = (d, o = {}) => '<path d="' + d + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.color || WIRE) + ';stroke-width:' + (o.w == null ? 2 : o.w) + ';stroke-linejoin:round;stroke-linecap:round' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.opacity != null ? ';opacity:' + o.opacity : '') + '"/>';
  S.rect = (x, y, w, h, o = {}) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + (o.r || 0) + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.color || 'none') + ';stroke-width:' + (o.w || 1.5) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.opacity != null ? ';opacity:' + o.opacity : '') + '"/>';
  S.circ = (x, y, r, o = {}) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.color || WIRE) + ';stroke-width:' + (o.w || 2) + '"/>';
  S.poly = (pts, o = {}) => '<polygon points="' + pts.map((p) => f1(p[0]) + ',' + f1(p[1])).join(' ') + '" style="fill:' + (o.fill || WIRE) + ';stroke:' + (o.color || 'none') + ';stroke-width:' + (o.w || 1.5) + ';stroke-linejoin:round"/>';
  /** Arrow head at (x,y) pointing along angle a. */
  S.head = (x, y, a, col, s = 8) => S.poly([[x, y], [x - s * Math.cos(a - 0.42), y - s * Math.sin(a - 0.42)], [x - s * Math.cos(a + 0.42), y - s * Math.sin(a + 0.42)]], { fill: col || INK });
  S.arrow = (x1, y1, x2, y2, o = {}) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const s = o.head || 8;
    return S.L(x1, y1, x2 - Math.cos(a) * s * 0.7, y2 - Math.sin(a) * s * 0.7, o) + S.head(x2, y2, a, o.color || INK, s);
  };

  /** Two-terminal part between (x1,y1) and (x2,y2): leads plus a body drawn by fn(len) along +x. */
  function part(x1, y1, x2, y2, len, body, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const b = Math.min(len, L);
    const lead = (L - b) / 2;
    return '<g transform="translate(' + f1(x1) + ' ' + f1(y1) + ') rotate(' + f1(ang) + ')">' +
      S.L(0, 0, lead, 0, o) + S.L(lead + b, 0, L, 0, o) +
      '<g transform="translate(' + f1(lead) + ' 0)">' + body(b) + '</g></g>';
  }
  S.res = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, o.len || 38, (b) => {
      let d = 'M0 0';
      const n = 6;
      for (let i = 0; i < n; i++) d += ' L' + f1(((i + 0.25) * b) / n) + ' ' + (i % 2 ? 6 : -6) + ' L' + f1(((i + 0.75) * b) / n) + ' ' + (i % 2 ? -6 : 6);
      d += ' L' + f1(b) + ' 0';
      return S.path(d, { color: o.color || WIRE, w: 2 });
    }, o);
  S.cap = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, 8, (b) => S.L(0, -11, 0, 11, { w: 2.6, color: o.color }) + (o.polar ? S.path('M' + (b + 5) + ' -12 Q' + (b - 1) + ' 0 ' + (b + 5) + ' 12', { w: 2.6, color: o.color }) : S.L(b, -11, b, 11, { w: 2.6, color: o.color })), o);
  /** Diode from anode (x1,y1) to cathode (x2,y2). o.kind: zener | schottky | led | photo | varactor | tvs; o.fill */
  S.diode = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, o.len || 22, (b) => {
      const s = 9;
      const c = o.color || WIRE;
      const k = o.kind || '';
      const tip = k === 'varactor' ? b - 6 : b;
      let out = S.poly([[0, -s], [0, s], [tip, 0]], { fill: o.fill || 'var(--c-sim-bg)', color: c, w: 2 });
      if (k === 'tvs') {
        // bidirectional: a second triangle pointing back, sharing the middle bar
        out = S.poly([[0, -s], [0, s], [b / 2, 0]], { fill: o.fill || 'var(--c-sim-bg)', color: c, w: 2 }) + S.poly([[b, -s], [b, s], [b / 2, 0]], { fill: o.fill || 'var(--c-sim-bg)', color: c, w: 2 });
        out += S.path('M' + (b / 2 - 4) + ' ' + (-s - 3) + ' L' + b / 2 + ' ' + -s + ' L' + b / 2 + ' ' + s + ' L' + (b / 2 + 4) + ' ' + (s + 3), { color: c, w: 2.2 });
        return out;
      }
      if (k === 'zener') out += S.path('M' + (tip - 4) + ' ' + (-s - 3) + ' L' + tip + ' ' + -s + ' L' + tip + ' ' + s + ' L' + (tip + 4) + ' ' + (s + 3), { color: c, w: 2.2 });
      else if (k === 'schottky') out += S.path('M' + (tip - 4) + ' ' + (-s + 3) + ' L' + (tip - 4) + ' ' + -s + ' L' + tip + ' ' + -s + ' L' + tip + ' ' + s + ' L' + (tip + 4) + ' ' + s + ' L' + (tip + 4) + ' ' + (s - 3), { color: c, w: 2.2 });
      else if (k === 'varactor') out += S.L(tip, -s, tip, s, { color: c, w: 2.2 }) + S.L(b, -s, b, s, { color: c, w: 2.2 }) + S.L(tip, 0, b, 0, { color: c, w: 2 });
      else out += S.L(tip, -s, tip, s, { color: c, w: 2.2 });
      if (k === 'led' || k === 'photo') {
        const ac = o.arrowColor || 'var(--c-warn)';
        [0, 7].forEach((dx) => {
          if (k === 'led') out += S.arrow(dx + 2, -12, dx + 10, -21, { color: ac, w: 1.6, head: 6 });
          else out += S.arrow(dx + 11, -22, dx + 3, -13, { color: ac, w: 1.6, head: 6 });
        });
      }
      return out;
    }, o);
  /** SCR: a diode (anode → cathode) with the gate lead leaving the cathode end. Returns {svg, gate:[x,y]} for vertical (down) parts. */
  S.scr = (xa, ya, xk, yk, o = {}) => {
    const svg = S.diode(xa, ya, xk, yk, o);
    // gate: from the cathode bar, angled away to the left (for a downward part)
    const mx = (xa + xk) / 2, my = (ya + yk) / 2;
    const gx = mx - 22, gy = my + 18;
    return { svg: svg + S.W([[mx - 2, my + 11], [gx + 4, gy], [gx - 6, gy]], { color: o.color }), gate: [gx - 6, gy] };
  };
  /** Triac (MT2 at top, MT1 at bottom, vertical) or diac (no gate). Returns {svg, gate}. */
  S.triac = (x, yTop, yBot, o = {}) => {
    const c = o.color || WIRE;
    const my = (yTop + yBot) / 2;
    const s = 10, w = 13;
    let out = S.L(x, yTop, x, my - s, { color: c }) + S.L(x, my + s, x, yBot, { color: c });
    out += S.L(x - w - 4, my - s, x + w + 4, my - s, { color: c, w: 2.2 }) + S.L(x - w - 4, my + s, x + w + 4, my + s, { color: c, w: 2.2 });
    const fill = o.fill || 'var(--c-sim-bg)';
    // left triangle points down, right triangle points up
    out += S.poly([[x - w - 2, my - s], [x - 1, my - s], [x - w / 2 - 1.5, my + s]], { fill, color: c, w: 1.8 });
    out += S.poly([[x + 1, my + s], [x + w + 2, my + s], [x + w / 2 + 1.5, my - s]], { fill, color: c, w: 1.8 });
    let gate = null;
    if (!o.diac) {
      gate = [x - 26, my + s + 14];
      out += S.W([[x - 8, my + s], [x - 16, my + s + 14], gate], { color: c });
    }
    return { svg: out, gate };
  };
  /** NPN symbol, circle center (x,y), radius r. Returns {svg, b, c, e}. */
  S.npn = (x, y, r = 22, o = {}) => {
    const c = o.color || WIRE;
    const bx = x - r * 0.3, cx = x + r * 0.42;
    let out = S.circ(x, y, r, { color: 'var(--c-line)', w: 1.5 });
    out += S.L(x - r - 8, y, bx, y, { color: c }) + S.L(bx, y - r * 0.5, bx, y + r * 0.5, { color: INK, w: 3.5 });
    out += S.W([[bx, y - r * 0.22], [cx, y - r * 0.62], [cx, y - r - 8]], { color: c });
    out += S.W([[bx, y + r * 0.22], [cx, y + r * 0.62], [cx, y + r + 8]], { color: c });
    const a = Math.atan2(r * 0.4, cx - bx);
    out += S.head(bx + (cx - bx) * 0.82, y + r * 0.22 + r * 0.4 * 0.82, a, c, 8);
    return { svg: out, b: [x - r - 8, y], c: [cx, y - r - 8], e: [cx, y + r + 8] };
  };
  /** PNP symbol (emitter at the top). Returns {svg, b, c, e}. */
  S.pnp = (x, y, r = 22, o = {}) => {
    const c = o.color || WIRE;
    const bx = x - r * 0.3, cx = x + r * 0.42;
    let out = S.circ(x, y, r, { color: 'var(--c-line)', w: 1.5 });
    out += S.L(x - r - 8, y, bx, y, { color: c }) + S.L(bx, y - r * 0.5, bx, y + r * 0.5, { color: INK, w: 3.5 });
    out += S.W([[bx, y - r * 0.22], [cx, y - r * 0.62], [cx, y - r - 8]], { color: c });
    out += S.W([[bx, y + r * 0.22], [cx, y + r * 0.62], [cx, y + r + 8]], { color: c });
    const a = Math.atan2(r * 0.4, bx - cx);
    out += S.head(bx + (cx - bx) * 0.22, y - r * 0.22 - r * 0.4 * 0.22, a, c, 8);
    return { svg: out, b: [x - r - 8, y], e: [cx, y - r - 8], c: [cx, y + r + 8] };
  };
  /** N- or P-channel JFET symbol, center (x,y). Gate on the left. Returns {svg, d, s, g}. */
  S.jfet = (x, y, r = 22, o = {}) => {
    const c = o.color || WIRE;
    const bx = x - r * 0.12;
    let out = S.circ(x, y, r, { color: 'var(--c-line)', w: 1.5 });
    out += S.L(bx, y - r * 0.6, bx, y + r * 0.6, { color: INK, w: 3.2 });
    out += S.W([[bx, y - r * 0.38], [x + r * 0.45, y - r * 0.38], [x + r * 0.45, y - r - 8]], { color: c });
    out += S.W([[bx, y + r * 0.38], [x + r * 0.45, y + r * 0.38], [x + r * 0.45, y + r + 8]], { color: c });
    out += S.L(x - r - 8, y + r * 0.38, bx, y + r * 0.38, { color: c });
    if (o.p) out += S.head(x - r - 2, y + r * 0.38, Math.PI, c, 8);
    else out += S.head(bx - 1, y + r * 0.38, 0, c, 8);
    return { svg: out, d: [x + r * 0.45, y - r - 8], s: [x + r * 0.45, y + r + 8], g: [x - r - 8, y + r * 0.38] };
  };
  S.gnd = (x, y, o = {}) => S.L(x, y - 7, x, y, o) + S.L(x - 11, y, x + 11, y, o) + S.L(x - 6.5, y + 4.5, x + 6.5, y + 4.5, o) + S.L(x - 2.5, y + 9, x + 2.5, y + 9, o);
  /** Supply rail tag: a short bar with the label above it. */
  S.rail = (x, y, label, o = {}) => S.L(x - 12, y, x + 12, y, { w: 2.4, color: o.color }) + S.t(x, y - 8, label, { size: o.size || 12.5, color: o.labelColor });
  S.lamp = (x, y, r = 12, o = {}) =>
    (o.glow ? S.circ(x, y, r + 7, { color: 'none', w: 0 }).replace('fill:none', 'fill:var(--c-glow);opacity:0.35') : '') +
    S.circ(x, y, r, { color: o.color, fill: o.glow ? 'var(--c-glow)' : 'var(--c-sim-bg)' }) +
    S.L(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, { w: 1.6 }) + S.L(x + r * 0.7, y - r * 0.7, x - r * 0.7, y + r * 0.7, { w: 1.6 });
  /** Simple switch between two points (horizontal or vertical). */
  S.sw = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, 30, (b) => S.circ(2, 0, 2.6, { w: 1.6, fill: 'var(--c-sim-bg)' }) + S.circ(b - 2, 0, 2.6, { w: 1.6, fill: 'var(--c-sim-bg)' }) + (o.closed ? S.L(4, 0, b - 4, 0) : S.L(4, 0, b - 4, -12)) + (o.push ? S.L(b / 2, -6, b / 2, -16, { w: 1.6 }) + S.L(b / 2 - 6, -16, b / 2 + 6, -16, { w: 2 }) : ''), o);
  /** Pushbutton (normally open). */
  S.push = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, 30, (b) => S.circ(2, 0, 2.6, { w: 1.6, fill: 'var(--c-sim-bg)' }) + S.circ(b - 2, 0, 2.6, { w: 1.6, fill: 'var(--c-sim-bg)' }) + (o.nc ? S.L(0, 4, b, 4, { w: 2.2 }) + S.L(b / 2, 4, b / 2, 14, { w: 1.6 }) + S.L(b / 2 - 6, 14, b / 2 + 6, 14, { w: 2 }) : S.L(0, -7, b, -7, { w: 2.2 }) + S.L(b / 2, -7, b / 2, -16, { w: 1.6 }) + S.L(b / 2 - 6, -16, b / 2 + 6, -16, { w: 2 })), o);
  /** Coil (relay) as a box between two points. */
  S.coil = (x1, y1, x2, y2, o = {}) => part(x1, y1, x2, y2, o.len || 30, (b) => S.rect(0, -9, b, 18, { color: o.color || WIRE, w: 2, fill: 'var(--c-sim-bg)' }) + S.L(4, 7, b - 4, -7, { w: 1.4, color: o.color || WIRE }), o);
  /** AC source circle. */
  S.ac = (x, y, r = 14, o = {}) => {
    let d = '';
    for (let k = 0; k <= 20; k++) {
      const xx = x - r * 0.6 + (k / 20) * r * 1.2;
      const yy = y - Math.sin((k / 20) * TAU) * r * 0.35;
      d += (k ? 'L' : 'M') + f1(xx) + ' ' + f1(yy);
    }
    return S.circ(x, y, r, { color: o.color, fill: 'var(--c-sim-bg)' }) + S.path(d, { color: o.color, w: 1.8 });
  };
  /** Wrap figure markup. */
  S.svg = (w, h, body, label, width) => '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + (width || w) + '" role="img" aria-label="' + label + '">' + body + '</svg>';

  /* ====================================================== lesson figures (builder)
   * K.fig(width, height, ariaLabel) -> builder b. It is EL.semiKit.fig, so the figures of this folder look like
   * those of the semiconductor lessons (b.wire, line, path, rect, circle, poly, text, arrow, dot, term, gnd, res,
   * bat, cap, coil, sw, bjt, nmos, meter, axes, curve, raw, svg: see content/analog/semiconductors/kit.js), plus
   * the parts and plot marks this folder needs:
   *   b.panel(x, y, w, h, title, o)      quiet frame with a title, for side-by-side drawings; o.c title color
   *   b.dio(x1, y1, x2, y2, o)           diode, anode at (x1,y1); o: {kind: zener|schottky|led|photo|varactor|tvs,
   *                                      fill, c, lead, s, side (1 or −1: which side the light arrows go), glow}
   *   b.scr(x1, y1, x2, y2, o) -> {g}    SCR, anode at (x1,y1); the gate leaves the cathode end on side o.side
   *   b.triac(x1, y1, x2, y2, o) -> {g}  triac, MT2 at (x1,y1) and MT1 at (x2,y2); o.diac: a diac (no gate)
   *   b.jfet(x, y, o) -> {g, d, s}       n-channel JFET (o.p: p-channel); gate lead to the left, at source height
   *   b.lamp(x, y, o), b.ac(x, y, o)     lamp and AC source; o: {r, c, glow}
   *   b.rail(x, y, label, o)             supply terminal with its label above (o.below: under it); o.c
   *   b.cur(x1, y1, x2, y2, o)           current arrow, analog color
   *   b.mark(x, y, o), b.ring(x, y, o)   filled / open point on a plot; o: {c, r}
   *   b.area(points, o)                  filled region; o: {c, op}
   *   b.lines(x, y, [text, …], o)        several lines of text; o as for b.text plus lh (line height)
   * "Side" is measured along the normal of the part: for a part drawn left to right it is +1 below, −1 above;
   * for a part drawn top to bottom it is +1 on the left, −1 on the right.
   */
  K.fig = (W, H, aria) => {
    const b = SK.fig(W, H, aria);
    const C = b.C;
    const geo = (x1, y1, x2, y2) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      return { L, ux, uy, nx: -uy, ny: ux };
    };
    // point at distance t along the part and a to its side
    const at = (g, x1, y1) => (t, a) => [x1 + g.ux * t + g.nx * a, y1 + g.uy * t + g.ny * a];
    b.panel = (x, y, w, h, title, q) => {
      b.rect(x, y, w, h, { c: C.line, w: 1.2, r: 10 });
      if (title) b.text(x + 14, y + 23, title, { a: 'l', sz: 13.5, c: (q && q.c) || C.ink });
    };
    b.dio = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 10, c = q.c || C.ink, k = q.kind || '';
      const g = geo(x1, y1, x2, y2);
      const P = at(g, x1, y1);
      const fill = q.fill || C.bg;
      const body = k === 'tvs' ? s * 3.2 : k === 'varactor' ? s * 1.8 + 7 : s * 1.8;
      const t0 = Math.max(0, (g.L - body) / 2);
      const e = t0 + (k === 'tvs' ? body / 2 : s * 1.8); // where the cathode bar is
      b.line(x1, y1, P(t0, 0)[0], P(t0, 0)[1], { c: q.lead });
      b.line(P(t0 + body, 0)[0], P(t0 + body, 0)[1], x2, y2, { c: q.lead });
      if (k === 'tvs') {
        // two junctions back to back: it breaks down in both directions
        b.poly([P(t0, s), P(t0, -s), P(e, 0)], { fill, c, w: 2 });
        b.poly([P(t0 + body, s), P(t0 + body, -s), P(e, 0)], { fill, c, w: 2 });
        b.wire([P(e - 5, s + 3), P(e, s), P(e, -s), P(e + 5, -s - 3)], { c, w: 2.6 });
        return;
      }
      b.poly([P(t0, s), P(t0, -s), P(e, 0)], { fill, c, w: 2 });
      if (k === 'zener') b.wire([P(e - 5, s), P(e, s), P(e, -s), P(e + 5, -s)], { c, w: 2.6 });
      else if (k === 'schottky') b.wire([P(e - 5, s - 4), P(e - 5, s), P(e, s), P(e, -s), P(e + 5, -s), P(e + 5, -s + 4)], { c, w: 2.4 });
      else b.wire([P(e, s), P(e, -s)], { c, w: 2.8 });
      if (k === 'varactor') b.wire([P(e + 7, s), P(e + 7, -s)], { c, w: 2.8 }); // the second plate: a capacitor
      if (k === 'led' || k === 'photo') {
        const sd = q.side || -1;
        const col = q.glow || C.warn;
        [-7, 4].forEach((dt) => {
          const near = P(t0 + s * 0.9 + dt, sd * (s + 4));
          const far = [near[0] + (g.nx * sd * 0.8 + g.ux * 0.6) * 15, near[1] + (g.ny * sd * 0.8 + g.uy * 0.6) * 15];
          if (k === 'led') b.arrow(near[0], near[1], far[0], far[1], { c: col, w: 1.8, head: 6.5 });
          else b.arrow(far[0], far[1], near[0], near[1], { c: col, w: 1.8, head: 6.5 });
        });
      }
    };
    b.scr = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 10, sd = q.side || 1;
      const g = geo(x1, y1, x2, y2);
      const P = at(g, x1, y1);
      b.dio(x1, y1, x2, y2, q);
      const e = Math.max(0, (g.L - s * 1.8) / 2) + s * 1.8;
      const gp = P(e + 12, sd * (s + 8 + (q.glen == null ? 12 : q.glen)));
      b.wire([P(e, sd * 5), P(e + 12, sd * (s + 8)), gp], { c: q.c || C.ink });
      return { g: gp };
    };
    b.triac = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink, fill = q.fill || C.bg;
      const w = 14, h = 20, sd = q.side || 1;
      const g = geo(x1, y1, x2, y2);
      const P = at(g, x1, y1);
      const t0 = Math.max(0, (g.L - h) / 2);
      b.line(x1, y1, P(t0, 0)[0], P(t0, 0)[1], { c: q.lead });
      b.line(P(t0 + h, 0)[0], P(t0 + h, 0)[1], x2, y2, { c: q.lead });
      b.poly([P(t0, -w - 1), P(t0, -1), P(t0 + h, -w / 2 - 1)], { fill, c, w: 2 });
      b.poly([P(t0 + h, 1), P(t0 + h, w + 1), P(t0, w / 2 + 1)], { fill, c, w: 2 });
      b.wire([P(t0, -w - 4), P(t0, w + 4)], { c, w: 2.6 });
      b.wire([P(t0 + h, -w - 4), P(t0 + h, w + 4)], { c, w: 2.6 });
      if (q.diac) return { g: null };
      const gp = P(t0 + h + 13, sd * (w + 6 + (q.glen == null ? 10 : q.glen)));
      b.wire([P(t0 + h, sd * w * 0.55), P(t0 + h + 13, sd * (w + 6)), gp], { c });
      return { g: gp };
    };
    b.jfet = (x, y, q) => {
      q = q || {};
      const s = q.s || 22, c = q.c || C.ink, ld = q.lead == null ? 12 : q.lead;
      const bx = x - s * 0.15, cx = x + s * 0.45, dy = s * 0.4;
      b.circle(x, y, s, { fill: C.bg, c: C.line, w: 1.5 });
      b.line(bx, y - s * 0.62, bx, y + s * 0.62, { c, w: 4, cap: 'butt' });
      b.wire([[bx, y - dy], [cx, y - dy], [cx, y - s - ld]], { c });
      b.wire([[bx, y + dy], [cx, y + dy], [cx, y + s + ld]], { c });
      const gx = x - s - ld;
      if (q.p) {
        // arrow pointing away from the channel
        b.line(bx, y + dy, gx, y + dy, { c });
        b.arrow(bx - 2, y + dy, bx - 15, y + dy, { c, w: 2.2, head: 9 });
      } else {
        b.line(gx, y + dy, bx - 8, y + dy, { c });
        b.arrow(bx - 16, y + dy, bx - 1, y + dy, { c, w: 2.2, head: 9 });
      }
      return { g: [gx, y + dy], d: [cx, y - s - ld], s: [cx, y + s + ld] };
    };
    b.lamp = (x, y, q) => {
      q = q || {};
      const r = q.r || 13, c = q.c || C.ink;
      if (q.glow) b.circle(x, y, r + 7, { fill: 'var(--c-glow)', c: 'none', w: 0, fop: 0.35 });
      b.circle(x, y, r, { fill: q.glow ? 'var(--c-glow)' : C.bg, c, w: 2 });
      b.line(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, { c, w: 1.6 });
      b.line(x + r * 0.7, y - r * 0.7, x - r * 0.7, y + r * 0.7, { c, w: 1.6 });
    };
    b.ac = (x, y, q) => {
      q = q || {};
      const r = q.r || 15, c = q.c || C.ink;
      b.circle(x, y, r, { fill: C.bg, c, w: 2 });
      b.path('M' + f1(x - r * 0.55) + ',' + f1(y) + ' q' + f1(r * 0.275) + ',' + f1(-r * 0.6) + ' ' + f1(r * 0.55) + ',0 q' + f1(r * 0.275) + ',' + f1(r * 0.6) + ' ' + f1(r * 0.55) + ',0', { c, w: 1.8 });
    };
    b.rail = (x, y, label, q) => {
      q = q || {};
      b.term(x, y);
      if (label) b.text(x + (q.dx || 0), q.below ? y + 21 : y - 11, label, { sz: q.sz || 13, c: q.c || C.pos, a: q.a });
    };
    b.cur = (x1, y1, x2, y2, q) => b.arrow(x1, y1, x2, y2, Object.assign({ c: C.analog, w: 2, head: 8 }, q || {}));
    b.mark = (x, y, q) => b.circle(x, y, (q && q.r) || 5, { fill: (q && q.c) || C.analog, c: C.bg, w: 1.5 });
    b.ring = (x, y, q) => b.circle(x, y, (q && q.r) || 4, { fill: C.bg, c: (q && q.c) || C.analog, w: 2 });
    b.area = (pts, q) => b.poly(pts, { fill: (q && q.c) || C.accent, c: 'none', w: 0, fop: q && q.op != null ? q.op : 0.1 });
    b.lines = (x, y, list, q) => {
      const lh = (q && q.lh) || 16;
      list.forEach((s, i) => b.text(x, y + i * lh, s, q));
    };
    return b;
  };

  /* =============================================================== canvas */
  /** Instrument box with an LCD reading. */
  K.meterBox = (g, x, y, w, h, title, text, col, T) => {
    g.save();
    D.roundRect(g, x, y, w, h, 8);
    g.fillStyle = T.panel;
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
    D.label(g, title, x + 7, y + 10, { size: 9.5, bold: true, color: col });
    D.lcd(g, x + 5, y + 18, w - 10, h - 23, text, { size: Math.min(14, h * 0.4) });
  };

  /** Text fitted into a width: shrinks the font down to minSize, then truncates nothing (caller keeps it short). */
  K.fitLabel = (g, text, x, y, maxW, o, T) => {
    let size = o.size || 12;
    while (size > (o.minSize || 9) && SK.textW(g, text, size, T, o.bold) > maxW) size -= 0.5;
    return D.label(g, text, x, y, Object.assign({}, o, { size }));
  };

  /** SCR symbol on canvas between anode (top) and cathode (bottom). Returns the gate pin.
   *  o.v / o.i / o.vac / o.iac: anode-to-cathode volts and anode current, for the multimeter. */
  K.scrSymbol = (g, x, ya, yk, T, o = {}) => {
    D.diode(g, x, ya, x, yk, { len: 26, color: o.color, on: o.on, onColor: o.onColor, v: o.v, i: o.i, vac: o.vac, iac: o.iac });
    const my = (ya + yk) / 2;
    const gx = x - 26, gy = my + 22;
    D.wire(g, [[x - 2, my + 10], [gx + 6, gy], [gx - 4, gy]], { color: o.color });
    return [gx - 4, gy];
  };
  /** Triac (MT2 top, MT1 bottom) or diac on canvas. Returns the gate pin or null. */
  K.triacSymbol = (g, x, yTop, yBot, T, o = {}) => {
    const col = o.color || T.wire;
    const my = (yTop + yBot) / 2;
    const s = 10, w = 12;
    D.wire(g, [[x, yTop], [x, my - s]], { color: col });
    D.wire(g, [[x, my + s], [x, yBot]], { color: col });
    g.save();
    g.strokeStyle = col;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x - w - 5, my - s); g.lineTo(x + w + 5, my - s);
    g.moveTo(x - w - 5, my + s); g.lineTo(x + w + 5, my + s);
    g.stroke();
    g.fillStyle = o.on ? (o.onColor || T.good) : T.simBg;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(x - w - 3, my - s); g.lineTo(x - 1, my - s); g.lineTo(x - w / 2 - 2, my + s); g.closePath();
    g.fill(); g.stroke();
    g.beginPath();
    g.moveTo(x + 1, my + s); g.lineTo(x + w + 3, my + s); g.lineTo(x + w / 2 + 2, my - s); g.closePath();
    g.fill(); g.stroke();
    g.restore();
    if (o.diac) return null;
    const gp = [x - 28, my + s + 14];
    D.wire(g, [[x - 8, my + s], [x - 16, my + s + 14], gp], { color: col });
    return gp;
  };

  /** Rolling strip chart. ch: [{data:[[t,v]], color, label, max}] drawn in r with a shared time window. */
  K.strip = (g, r, ch, tNow, span, T, o = {}) => {
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 6);
    g.fillStyle = T.scopeBg;
    g.fill();
    g.clip();
    g.strokeStyle = T.scopeGrid;
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 1; i < 10; i++) { const xx = Math.round(r.x + (i * r.w) / 10) + 0.5; g.moveTo(xx, r.y); g.lineTo(xx, r.y + r.h); }
    for (let j = 1; j < 4; j++) { const yy = Math.round(r.y + (j * r.h) / 4) + 0.5; g.moveTo(r.x, yy); g.lineTo(r.x + r.w, yy); }
    g.stroke();
    const n = ch.length;
    ch.forEach((c, k) => {
      const top = r.y + (k * r.h) / n + 6, bot = r.y + ((k + 1) * r.h) / n - 6;
      const X = (t) => r.x + r.w - ((tNow - t) / span) * r.w;
      const Y = (v) => bot - (Math.max(0, Math.min(c.max, v)) / c.max) * (bot - top);
      g.strokeStyle = c.color;
      g.lineWidth = 2;
      g.shadowColor = c.color;
      g.shadowBlur = T.dark ? 5 : 2;
      g.beginPath();
      let started = false;
      c.data.forEach(([t, v]) => {
        if (tNow - t > span) return;
        const xx = X(t), yy = Y(v);
        if (!started) { g.moveTo(xx, yy); started = true; } else g.lineTo(xx, yy);
      });
      g.stroke();
      g.shadowBlur = 0;
      D.label(g, c.label, r.x + 8, top + 7, { size: 10.5, bold: true, mono: true, color: c.color, bg: SK.rgba(T.scopeBg, 0.8), pad: 2 });
    });
    g.restore();
    if (o.footer) D.label(g, o.footer, r.x + r.w - 8, r.y + 11, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: SK.rgba(T.scopeBg, 0.8), pad: 2 });
  };

  /** Approximate sRGB color of light of wavelength nm (380–780). Infrared returns a dim red. */
  K.waveColor = (nm, alpha = 1) => {
    let r = 0, gg = 0, b = 0;
    if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { gg = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { gg = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; gg = 1; }
    else if (nm < 645) { r = 1; gg = -(nm - 645) / 65; }
    else if (nm <= 780) { r = 1; }
    else return 'rgba(150,40,40,' + alpha * 0.8 + ')';
    let f = 1;
    if (nm > 700) f = 0.3 + (0.7 * (780 - nm)) / 80;
    else if (nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40;
    const c = (v) => Math.round(255 * Math.pow(v * f, 0.8));
    return 'rgba(' + c(r) + ',' + c(gg) + ',' + c(b) + ',' + alpha + ')';
  };

  /* =============================================================== models */
  /**
   * Zener diode in reverse breakdown. Smooth knee (softplus) with a dynamic resistance rz above it,
   * so that at the test current Izt the voltage is Vz. Returns reverse current (A) for reverse voltage v (V).
   */
  K.zener = (Vz, o = {}) => {
    const rz = o.rz || 7;
    const Izt = o.Izt || 0.02;
    const a = o.a || 0.035;
    const V0 = Vz - Izt * rz;
    return {
      Vz, rz, Izt, a, V0, Pmax: o.Pmax || 0.5, Izk: o.Izk || 0.001,
      I(v) {
        const x = (v - V0) / a;
        const sp = x > 35 ? x : Math.log1p(Math.exp(x));
        return (a / rz) * sp + Math.max(0, v) * 2e-9;
      },
    };
  };
  /** Zener types offered by the bench (0.5 W, test current 20 mA). */
  K.ZENERS = [
    { v: 3.3, rz: 10 },
    { v: 4.7, rz: 8 },
    { v: 5.1, rz: 7 },
    { v: 6.2, rz: 4 },
    { v: 9.1, rz: 6 },
    { v: 12, rz: 9 },
  ];

  /** LED materials: band gap (eV), wavelength (nm), forward voltage at 20 mA, ideality, series resistance. */
  K.LEDS = {
    si: { id: 'si', name: 'Silicon diode', mat: 'Si (indirect gap)', Eg: 1.12, nm: 1107, VF: 0.75, n: 1.6, rs: 1, light: false },
    ir: { id: 'ir', name: 'Infrared', mat: 'GaAs', Eg: 1.42, nm: 873, VF: 1.3, n: 1.8, rs: 3, light: true },
    red: { id: 'red', name: 'Red', mat: 'AlGaInP', Eg: 1.91, nm: 649, VF: 2.0, n: 2, rs: 6, light: true },
    amber: { id: 'amber', name: 'Amber', mat: 'AlGaInP', Eg: 2.1, nm: 590, VF: 2.1, n: 2, rs: 6, light: true },
    green: { id: 'green', name: 'Green', mat: 'InGaN', Eg: 2.4, nm: 517, VF: 3.0, n: 2.6, rs: 10, light: true },
    blue: { id: 'blue', name: 'Blue', mat: 'InGaN', Eg: 2.7, nm: 459, VF: 3.2, n: 2.6, rs: 10, light: true },
  };
  /** Diode model (for EL.semiKit.solveSeries) that gives forward voltage VF at 20 mA. */
  K.ledModel = (m) => {
    if (m._model) return m._model;
    const vj = m.VF - 0.02 * m.rs;
    const Is = 0.02 / (Math.exp(vj / (m.n * SK.VT)) - 1);
    return (m._model = { Is, n: m.n, rB: m.rs });
  };
})();
