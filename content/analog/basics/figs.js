/* Electricity Fundamentals — builder for theme-aware inline SVG figures (schematics, parts and plots) in the lessons.
 * Exposed as EL.basicsFigs.start(width, height, ariaLabel) -> builder. This is the first pack of the course, so it
 * cannot use the builder of a later folder; it draws the same way as EL.dcFigs (content/analog/dc/figs.js), so the
 * figures of the two folders look alike: ink for the circuit, accent blue for the thing being explained, analog
 * orange for currents and drops, muted gray for secondary text. Every line and text color is a CSS variable, so the
 * figures follow the light, dark and sepia themes; only the paint of a real part (a resistor body, its color bands)
 * is a fixed color. One unit is one pixel at the natural width.
 *   b.wire(points, o)            polyline; o: {c, w, dash, op}
 *   b.line(x1, y1, x2, y2, o)    one segment
 *   b.res(x1, y1, x2, y2, o)     zig-zag resistor centered between the two points, with leads; o: {c, len, w}
 *   b.bat(x1, y1, x2, y2, o)     cell; the long (+) plate faces (x1, y1); o: {c, plus: false hides the +, plusSide}
 *   b.acsrc(x, y, o)             round source with a sine inside (the wall outlet)
 *   b.meter(x, y, letter, o)     round meter symbol
 *   b.lamp(x, y, o)              lamp symbol (a circle with a cross); o: {r, on: true fills it with a glow and rays}
 *   b.sw(x1, y1, x2, y2, o)      switch between two points; o.open lifts the lever
 *   b.dot(x, y, o), b.term(x, y, o)   junction dot, open terminal
 *   b.charge(x, y, sign, o)      a charge: a disc with + or − in it; o: {r, c}
 *   b.rbody(cx, cy, len, dia, bands, o)   a leaded resistor as it looks, with its color bands; o: {body, lead};
 *                                returns {x0, x1, xs: band centers, bw}
 *   b.text(x, y, s, o)           text; "_{..}" or "_x" makes a subscript, "^{..}" or "^x" a superscript;
 *                                o: {a: 'l'|'r', b, sz, c, mono, it}
 *   b.arrow(x1, y1, x2, y2, o)   arrow with a filled head at (x2, y2); o: {c, w, head, dash, both}
 *   b.flow(x, y, dx, dy, c)      current marker: an arrowhead on a wire at (x, y) pointing along (dx, dy)
 *   b.box(x, y, w, h, o)         rounded rectangle; o: {c, fill, dash, r, w, op}
 *   b.disc(x, y, r, o)           circle; o: {c, fill, w, dash, op}
 *   b.path(d, o)                 free path; o: {c, fill, w, dash, op}
 *   b.panel(x, y, w, h, title)   quiet frame with a title, for figures made of several drawings
 *   b.plot(g)                    plot area; g: {x, y, w, h, x0, x1, y0, y1, log} -> {X, Y, axes, xticks, yticks, curve, path}
 *   b.raw(s)                     raw SVG
 *   b.svg(width)                 the finished <svg> string (natural width: the viewBox width unless given)
 * EL.basicsFigs.oneR(b, x, y, o) draws the one-loop circuit of a battery and a resistor with its labels.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const C = {
    ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', analog: 'var(--c-analog)',
    accent: 'var(--c-accent)', field: 'var(--c-field)', good: 'var(--c-good)', bad: 'var(--c-bad)',
    warn: 'var(--c-warn)', grid: 'var(--c-grid)', line: 'var(--c-line)', bg: 'var(--c-sim-bg)', panel: 'var(--c-panel)',
    pos: 'var(--c-pos)', neg: 'var(--c-neg)', electron: 'var(--c-electron)', copper: 'var(--c-copper)',
    metal: 'var(--c-metal)', glow: 'var(--c-glow)',
  };
  const f = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* the paint of the color-code bands and of resistor bodies (real objects: the same in every theme) */
  const PAINT = {
    black: '#1d1d20', brown: '#7b4421', red: '#d3262b', orange: '#f17b10', yellow: '#f5c814', green: '#25984a',
    blue: '#2160d2', violet: '#8a3cc6', gray: '#8c9199', white: '#f5f5f2', gold: '#c9a23c', silver: '#b8bfc8',
    tan: '#e3cc9c', sky: '#8fc0e0',
  };

  function start(W, H, aria) {
    const o = [];
    const b = { C, W, H, PAINT };
    b.raw = (s) => o.push(s);
    b.wire = (pts, q) => {
      q = q || {};
      o.push('<polyline points="' + pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' ') + '" style="fill:none;stroke:' + (q.c || C.ink) + ';stroke-width:' + (q.w || 2) + ';stroke-linejoin:round;stroke-linecap:round' + (q.dash ? ';stroke-dasharray:' + q.dash : '') + (q.op ? ';opacity:' + q.op : '') + '"/>');
    };
    b.line = (x1, y1, x2, y2, q) => b.wire([[x1, y1], [x2, y2]], q);
    b.res = (x1, y1, x2, y2, q) => {
      q = q || {};
      const L = Math.hypot(x2 - x1, y2 - y1);
      const len = Math.min(q.len || 48, L);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const nx = -uy;
      const ny = ux;
      const s = (L - len) / 2;
      const pts = [[x1, y1], [x1 + ux * s, y1 + uy * s]];
      const n = 6;
      for (let k = 0; k < n; k++) {
        const t = s + (len * (k + 0.5)) / n;
        const a = k % 2 ? 7 : -7;
        pts.push([x1 + ux * t + nx * a, y1 + uy * t + ny * a]);
      }
      pts.push([x2 - ux * s, y2 - uy * s], [x2, y2]);
      b.wire(pts, { c: q.c || C.ink, w: q.w || 2, dash: q.dash });
    };
    b.bat = (x1, y1, x2, y2, q) => {
      q = q || {};
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const nx = -uy;
      const ny = ux;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const pA = [mx - ux * 5, my - uy * 5];
      const pB = [mx + ux * 5, my + uy * 5];
      b.line(x1, y1, pA[0], pA[1], { c: q.c });
      b.line(pB[0], pB[1], x2, y2, { c: q.c });
      b.line(pA[0] - nx * 15, pA[1] - ny * 15, pA[0] + nx * 15, pA[1] + ny * 15, { c: q.c || C.ink, w: 2.4 });
      b.line(pB[0] - nx * 8, pB[1] - ny * 8, pB[0] + nx * 8, pB[1] + ny * 8, { c: q.c || C.ink, w: 4.5 });
      if (q.plus !== false) {
        const side = q.plusSide || -1; // -1: right of a downward cell (inside a loop drawn on its left)
        b.text(pA[0] - ux * 9 + nx * 16 * side, pA[1] - uy * 9 + ny * 16 * side + 4, '+', { sz: 14, b: 1, c: C.pos });
        if (q.minus) b.text(pB[0] + ux * 9 + nx * 16 * side, pB[1] + uy * 9 + ny * 16 * side + 5, '−', { sz: 15, b: 1, c: C.neg });
      }
    };
    b.acsrc = (x, y, q) => {
      q = q || {};
      const r = q.r || 14;
      const c = q.c || C.ink;
      o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" style="fill:' + C.bg + ';stroke:' + c + ';stroke-width:2"/>');
      o.push('<path d="M' + f(x - 8) + ',' + f(y) + ' q4,-9 8,0 q4,9 8,0" style="fill:none;stroke:' + c + ';stroke-width:1.8;stroke-linecap:round"/>');
    };
    b.meter = (x, y, letter, q) => {
      q = q || {};
      const r = q.r || 14;
      o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" style="fill:' + C.bg + ';stroke:' + (q.c || C.accent) + ';stroke-width:2"/>');
      b.text(x, y + 4.5, letter, { sz: q.sz || 13, b: 1, c: q.c || C.accent });
    };
    b.disc = (x, y, r, q) => {
      q = q || {};
      o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" style="fill:' + (q.fill || 'none') + ';stroke:' + (q.c || 'none') + ';stroke-width:' + (q.w == null ? 2 : q.w) + (q.dash ? ';stroke-dasharray:' + q.dash : '') + (q.op ? ';fill-opacity:' + q.op : '') + '"/>');
    };
    b.path = (d, q) => {
      q = q || {};
      o.push('<path d="' + d + '" style="fill:' + (q.fill || 'none') + ';stroke:' + (q.c || (q.fill ? 'none' : C.ink)) + ';stroke-width:' + (q.w == null ? 2 : q.w) + ';stroke-linejoin:round;stroke-linecap:round' + (q.dash ? ';stroke-dasharray:' + q.dash : '') + (q.op ? ';opacity:' + q.op : '') + '"/>');
    };
    b.lamp = (x, y, q) => {
      q = q || {};
      const r = q.r || 14;
      const c = q.c || C.ink;
      if (q.on) {
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 + Math.PI / 8;
          b.line(x + (r + 5) * Math.cos(a), y + (r + 5) * Math.sin(a), x + (r + 12) * Math.cos(a), y + (r + 12) * Math.sin(a), { c: C.warn, w: 2 });
        }
      }
      b.disc(x, y, r, { fill: q.on ? C.glow : C.bg, c, w: 2 });
      const d = r * 0.7071;
      b.line(x - d, y - d, x + d, y + d, { c, w: 1.8 });
      b.line(x - d, y + d, x + d, y - d, { c, w: 1.8 });
    };
    b.sw = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const hl = q.len || 17;
      const pA = [mx - ux * hl, my - uy * hl];
      const pB = [mx + ux * hl, my + uy * hl];
      b.line(x1, y1, pA[0], pA[1], { c: q.wire });
      b.line(pB[0], pB[1], x2, y2, { c: q.wire });
      if (q.open) {
        // the lever is hinged at the first contact and lifted 32° to the left of the direction of travel
        const a = (-32 * Math.PI) / 180;
        const lx = ux * Math.cos(a) - uy * Math.sin(a);
        const ly = ux * Math.sin(a) + uy * Math.cos(a);
        b.line(pA[0], pA[1], pA[0] + lx * hl * 2, pA[1] + ly * hl * 2, { c, w: 2.4 });
      } else b.line(pA[0], pA[1], pB[0], pB[1], { c, w: 2.4 });
      b.term(pA[0], pA[1], { c, r: 3.6 });
      b.term(pB[0], pB[1], { c, r: 3.6 });
    };
    b.dot = (x, y, q) => o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + ((q && q.r) || 4) + '" style="fill:' + ((q && q.c) || C.ink) + '"/>');
    b.term = (x, y, q) => o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + ((q && q.r) || 4.5) + '" style="fill:' + C.bg + ';stroke:' + ((q && q.c) || C.ink) + ';stroke-width:2"/>');
    b.charge = (x, y, sign, q) => {
      q = q || {};
      const r = q.r || 11;
      const c = q.c || (sign === '+' ? C.pos : C.electron);
      b.disc(x, y, r, { fill: c });
      // the sign is drawn, not typed, so that it stays centered at every size
      const k = r * 0.48;
      b.line(x - k, y, x + k, y, { c: C.bg, w: Math.max(1.8, r * 0.22) });
      if (sign === '+') b.line(x, y - k, x, y + k, { c: C.bg, w: Math.max(1.8, r * 0.22) });
    };
    b.rbody = (cx, cy, len, dia, bands, q) => {
      q = q || {};
      const x0 = cx - len / 2;
      const x1 = cx + len / 2;
      const lead = q.lead == null ? len * 0.3 : q.lead;
      const capW = len * 0.23;
      const midH = dia * 0.76;
      const rc = Math.min(dia * 0.42, capW * 0.48);
      const body = q.body || PAINT.tan;
      const edge = 'stroke:' + C.ink + ';stroke-opacity:.55';
      if (lead) b.line(x0 - lead, cy, x1 + lead, cy, { c: C.metal, w: Math.max(2.2, dia * 0.1) });
      const shapes = '<rect x="' + f(x0) + '" y="' + f(cy - dia / 2) + '" width="' + f(capW) + '" height="' + f(dia) + '" rx="' + f(rc) + '"/>' +
        '<rect x="' + f(x1 - capW) + '" y="' + f(cy - dia / 2) + '" width="' + f(capW) + '" height="' + f(dia) + '" rx="' + f(rc) + '"/>' +
        '<rect x="' + f(x0 + capW * 0.6) + '" y="' + f(cy - midH / 2) + '" width="' + f(len - capW * 1.2) + '" height="' + f(midH) + '"/>';
      // outline of the three pieces first, then the fill over it: only the outline of the whole body stays
      o.push('<g style="fill:none;' + edge + ';stroke-width:3.2">' + shapes + '</g><g style="fill:' + body + '">' + shapes + '</g>');
      const n = bands.length;
      const pos = n === 5 ? [0.115, 0.31, 0.43, 0.55, 0.885] : n === 4 ? [0.115, 0.33, 0.47, 0.885] : bands.map((_, i) => (i + 1) / (n + 1));
      const bw = Math.max(3, len * (n === 5 ? 0.062 : 0.07));
      const xs = pos.map((p) => x0 + len * p);
      bands.forEach((name, i) => {
        if (!PAINT[name]) return;
        const hh = pos[i] < 0.23 || pos[i] > 0.77 ? dia : midH;
        o.push('<rect x="' + f(xs[i] - bw / 2) + '" y="' + f(cy - hh / 2) + '" width="' + f(bw) + '" height="' + f(hh) + '" style="fill:' + PAINT[name] + ';stroke:' + C.ink + ';stroke-opacity:.35;stroke-width:.8"/>');
      });
      // a soft highlight so that the body looks round
      o.push('<rect x="' + f(x0 + capW * 0.7) + '" y="' + f(cy - midH / 2 + midH * 0.12) + '" width="' + f(len - capW * 1.4) + '" height="' + f(Math.max(2, midH * 0.13)) + '" rx="2" style="fill:#fff;opacity:.3"/>');
      return { x0, x1, xs, bw, midH };
    };
    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 14;
      const ssz = Math.max(sz * 0.78, Math.min(sz, 11.5));
      let body = '';
      let shift = 0; // where the baseline is now, in px below the line
      String(s).replace(/([^_^]+)|([_^])\{([^}]*)\}|([_^])(.)/g, (m, a, k1, t1, k2, t2) => {
        if (a) {
          body += shift ? '<tspan dy="' + f(-shift) + '">' + esc(a) + '</tspan>' : esc(a);
          shift = 0;
        } else {
          const want = (k1 || k2) === '_' ? sz * 0.28 : -sz * 0.36;
          body += '<tspan dy="' + f(want - shift) + '" style="font-size:' + f(ssz) + 'px">' + esc(t1 == null ? t2 : t1) + '</tspan>';
          shift = want;
        }
        return m;
      });
      const font = (q.it ? 'italic ' : '') + (q.b ? '600 ' : '') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      o.push('<text x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + ({ l: 'start', r: 'end', start: 'start', end: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || C.ink) + '">' + body + '</text>');
    };
    const head = (x2, y2, ux, uy, hd, c) => {
      const p = [[x2, y2], [x2 - ux * hd - uy * hd * 0.55, y2 - uy * hd + ux * hd * 0.55], [x2 - ux * hd + uy * hd * 0.55, y2 - uy * hd - ux * hd * 0.55]];
      o.push('<polygon points="' + p.map((q2) => f(q2[0]) + ',' + f(q2[1])).join(' ') + '" style="fill:' + c + '"/>');
    };
    b.head = head;
    b.arrow = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const hd = q.head || 8;
      const k = q.both ? hd * 0.8 : 0;
      b.line(x1 + ux * k, y1 + uy * k, x2 - ux * hd * 0.8, y2 - uy * hd * 0.8, { c, w: q.w || 2, dash: q.dash });
      head(x2, y2, ux, uy, hd, c);
      if (q.both) head(x1, y1, -ux, -uy, hd, c);
    };
    /* an arrowhead sitting on a wire at (x, y), pointing along the unit direction (dx, dy): a current marker */
    b.flow = (x, y, dx, dy, c) => b.arrow(x - dx * 9, y - dy * 9, x + dx * 8, y + dy * 8, { c: c || C.analog, head: 9 });
    b.box = (x, y, w, h, q) => {
      q = q || {};
      o.push('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + (q.r == null ? 10 : q.r) + '" style="fill:' + (q.fill || 'none') + ';stroke:' + (q.c || C.muted) + ';stroke-width:' + (q.w == null ? 1.5 : q.w) + (q.dash ? ';stroke-dasharray:' + q.dash : '') + (q.op ? ';fill-opacity:' + q.op : '') + '"/>');
    };
    b.panel = (x, y, w, h, title, q) => {
      b.box(x, y, w, h, { c: C.line, w: 1.2, r: 10 });
      if (title) b.text(x + 14, y + 23, title, { a: 'l', b: 1, sz: 13.5, c: (q && q.c) || C.ink });
    };
    b.plot = (g) => {
      const lg = (v) => Math.log(v) / Math.LN10;
      const X = (v) => g.x + (g.log ? (lg(v) - lg(g.x0)) / (lg(g.x1) - lg(g.x0)) : (v - g.x0) / (g.x1 - g.x0)) * g.w;
      const Y = (v) => g.y + g.h - ((v - g.y0) / (g.y1 - g.y0)) * g.h;
      const P = { X, Y };
      /* frame: left and bottom axes; q.zero draws the x axis at y = 0 instead of the bottom edge */
      P.axes = (q) => {
        q = q || {};
        const ya = q.zero ? Y(0) : g.y + g.h;
        b.line(g.x, ya, g.x + g.w, ya, { c: C.ink, w: 1.6 });
        if (q.y !== false) b.line(g.x, g.y, g.x, g.y + g.h, { c: C.ink, w: 1.6 });
      };
      P.xticks = (vals, fmt, q) => {
        q = q || {};
        const ya = q.zero ? Y(0) : g.y + g.h;
        vals.forEach((v) => {
          if (q.grid !== false) b.line(X(v), g.y, X(v), g.y + g.h, { c: C.grid, w: 1 });
          b.line(X(v), ya, X(v), ya + 5, { c: C.ink, w: 1.4 });
          const s = fmt ? fmt(v) : String(v);
          if (s !== '') b.text(X(v), (q.labelY || g.y + g.h) + 19, s, { sz: 12, c: C.muted });
        });
      };
      P.yticks = (vals, fmt, q) => {
        q = q || {};
        vals.forEach((v) => {
          if (q.grid !== false) b.line(g.x, Y(v), g.x + g.w, Y(v), { c: C.grid, w: 1 });
          b.line(g.x - 5, Y(v), g.x, Y(v), { c: C.ink, w: 1.4 });
          b.text(g.x - 9, Y(v) + 4, fmt ? fmt(v) : String(v), { sz: 12, c: C.muted, a: 'r' });
        });
      };
      P.path = (pts, q) => b.wire(pts.map((p) => [X(p[0]), Y(p[1])]), Object.assign({ c: C.accent, w: 2.4 }, q || {}));
      /* curve of fn over [xa, xb], computed point by point (log-spaced on a log axis) */
      P.curve = (fn, xa, xb, q) => {
        const n = (q && q.n) || 160;
        const pts = [];
        for (let k = 0; k <= n; k++) {
          const x = g.log ? xa * Math.pow(xb / xa, k / n) : xa + ((xb - xa) * k) / n;
          pts.push([x, fn(x)]);
        }
        P.path(pts, q);
      };
      /* a filled rectangle between two points of the plot (an area, a bar) */
      P.area = (xa, ya, xb, yb, q) => {
        q = q || {};
        const x = Math.min(X(xa), X(xb));
        const y = Math.min(Y(ya), Y(yb));
        o.push('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(Math.abs(X(xb) - X(xa))) + '" height="' + f(Math.abs(Y(yb) - Y(ya))) + '" style="fill:' + (q.fill || C.accent) + ';fill-opacity:' + (q.op == null ? 0.16 : q.op) + ';stroke:' + (q.c || 'none') + ';stroke-width:' + (q.w || 2) + '"/>');
      };
      return P;
    };
    b.svg = (width) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + (width || W) + '" role="img" aria-label="' + esc(aria || 'figure') + '">' + o.join('') + '</svg>';
    return b;
  }

  /* A battery across one resistor, the circuit of the Ohm’s law and power lessons, drawn with builder b.
   * o: {v, r, i: label texts; vc, rc, ic: their colors; w, h: size of the loop; dim: draw the resistor in gray} */
  function oneR(b, x0, y0, o) {
    o = o || {};
    const xL = x0, xR = x0 + (o.w || 104), yT = y0, yB = y0 + (o.h || 100), ym = (yT + yB) / 2;
    b.wire([[xL, ym - 22], [xL, yT], [xR, yT]]);
    b.wire([[xR, yB], [xL, yB], [xL, ym + 22]]);
    b.res(xR, yT, xR, yB, { len: 48, c: o.dim ? C.muted : C.ink });
    b.bat(xL, ym - 22, xL, ym + 22);
    if (o.v) b.text(xL - 22, ym + 5, o.v, { a: 'r', b: 1, sz: 14.5, c: o.vc });
    if (o.r) b.text(xR + 16, ym + 5, o.r, { a: 'l', b: 1, sz: 14.5, c: o.rc });
    if (o.i) {
      b.flow((xL + xR) / 2, yT, 1, 0);
      b.text((xL + xR) / 2, yT - 13, o.i, { b: 1, sz: 14.5, c: o.ic || C.analog });
    }
    return { xL, xR, yT, yB, ym };
  }

  EL.basicsFigs = { start, C, PAINT, oneR };
})();
