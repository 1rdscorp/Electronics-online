/* DC circuits and op-amps — builder for theme-aware inline SVG figures (schematics and plots) in the lessons.
 * Exposed as EL.dcFigs.start(width, height, ariaLabel) -> builder. It draws the same way as the network-analysis
 * builder (content/analog/networks/svg.js), so the two folders look alike. Every color is a CSS variable, so
 * the figures follow the light, dark and sepia themes. One unit is one pixel at the natural width.
 *   b.wire(points, o)            polyline; o: {c, w, dash}
 *   b.line(x1, y1, x2, y2, o)    one segment
 *   b.res(x1, y1, x2, y2, o)     zig-zag resistor centered between the two points, with leads; o: {c, len, w}
 *   b.bat(x1, y1, x2, y2, o)     cell; the long (+) plate faces (x1, y1); o: {c, plus: false hides the +, plusSide}
 *   b.isrc(x1, y1, x2, y2, o)    current source; the arrow points from (x1, y1) toward (x2, y2)
 *   b.acsrc(x, y, o)             round signal source with a sine inside
 *   b.meter(x, y, letter, o)     round meter symbol
 *   b.fuse(x1, y1, x2, y2, o)    fuse; o.blown draws it open
 *   b.dot(x, y, o), b.term(x, y, o)   junction dot, open terminal
 *   b.gnd(x, y, o)               ground symbol hanging below (x, y)
 *   b.opamp(x, y, o)             op-amp triangle with its left edge centered at (x, y); o: {h, plusTop, label};
 *                                returns {inv, non, out, top, bot} pin points ([x, y])
 *   b.text(x, y, s, o)           text; "_{..}" or "_x" makes a subscript; o: {a: 'l'|'r', b, sz, c, mono, it}
 *   b.arrow(x1, y1, x2, y2, o)   arrow with a filled head at (x2, y2); o: {c, w, head, dash, both}
 *   b.flow(x, y, dx, dy, c)     current marker: an arrowhead on a wire at (x, y) pointing along (dx, dy)
 *   b.loop(cx, cy, r, o)         circular arrow (a mesh current or a walking direction); o: {c, ccw, from, sweep}
 *   b.box(x, y, w, h, o)         rounded rectangle; o: {c, fill, dash, r, w, op}
 *   b.panel(x, y, w, h, title)   quiet frame with a title, for figures made of several drawings
 *   b.plot(g)                    plot area; g: {x, y, w, h, x0, x1, y0, y1, log} -> {X, Y, axes, xticks, yticks, curve, path}
 *   b.raw(s)                     raw SVG
 *   b.svg(width)                 the finished <svg> string (natural width: the viewBox width unless given)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const C = {
    ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', analog: 'var(--c-analog)',
    accent: 'var(--c-accent)', field: 'var(--c-field)', good: 'var(--c-good)', bad: 'var(--c-bad)',
    warn: 'var(--c-warn)', grid: 'var(--c-grid)', line: 'var(--c-line)', bg: 'var(--c-sim-bg)', panel: 'var(--c-panel)',
    pos: 'var(--c-pos)', neg: 'var(--c-neg)', digital: 'var(--c-digital)',
  };
  const f = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function start(W, H, aria) {
    const o = [];
    const b = { C, W, H };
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
      }
    };
    b.isrc = (x1, y1, x2, y2, q) => {
      q = q || {};
      const r = q.r || 14;
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      b.line(x1, y1, mx - ux * r, my - uy * r, { c: q.c });
      b.line(mx + ux * r, my + uy * r, x2, y2, { c: q.c });
      o.push('<circle cx="' + f(mx) + '" cy="' + f(my) + '" r="' + r + '" style="fill:' + C.bg + ';stroke:' + (q.c || C.ink) + ';stroke-width:2"/>');
      b.arrow(mx - ux * r * 0.6, my - uy * r * 0.6, mx + ux * r * 0.62, my + uy * r * 0.62, { c: q.c || C.ink, head: 6 });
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
    b.fuse = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const hl = 15;
      b.line(x1, y1, mx - ux * hl, my - uy * hl, { c: q.wire });
      b.line(mx + ux * hl, my + uy * hl, x2, y2, { c: q.wire });
      const ang = (Math.atan2(uy, ux) * 180) / Math.PI;
      o.push('<rect x="' + f(mx - hl) + '" y="' + f(my - 6) + '" width="' + hl * 2 + '" height="12" rx="3" transform="rotate(' + f(ang) + ' ' + f(mx) + ' ' + f(my) + ')" style="fill:' + C.bg + ';stroke:' + c + ';stroke-width:2"/>');
      if (q.blown) {
        b.line(mx - ux * hl, my - uy * hl, mx - ux * 5, my - uy * 5, { c, w: 1.6 });
        b.line(mx + ux * 5, my + uy * 5, mx + ux * hl, my + uy * hl, { c, w: 1.6 });
      } else {
        b.line(mx - ux * hl, my - uy * hl, mx + ux * hl, my + uy * hl, { c, w: 1.6 });
      }
    };
    b.dot = (x, y, q) => o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + ((q && q.r) || 4) + '" style="fill:' + ((q && q.c) || C.ink) + '"/>');
    b.term = (x, y, q) => o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="4.5" style="fill:' + C.bg + ';stroke:' + ((q && q.c) || C.ink) + ';stroke-width:2"/>');
    b.gnd = (x, y, q) => {
      const c = (q && q.c) || C.ink;
      b.line(x, y, x, y + 10, { c });
      b.line(x - 11, y + 10, x + 11, y + 10, { c });
      b.line(x - 7, y + 15, x + 7, y + 15, { c });
      b.line(x - 3, y + 20, x + 3, y + 20, { c });
    };
    b.opamp = (x, y, q) => {
      q = q || {};
      const h = q.h || 100;
      const w = q.w || h * 0.95;
      const dy = h * 0.27;
      o.push('<polygon points="' + f(x) + ',' + f(y - h / 2) + ' ' + f(x) + ',' + f(y + h / 2) + ' ' + f(x + w) + ',' + f(y) + '" style="fill:' + C.panel + ';stroke:' + (q.c || C.ink) + ';stroke-width:2.2;stroke-linejoin:round"/>');
      const yInv = q.plusTop ? y + dy : y - dy;
      const yNon = q.plusTop ? y - dy : y + dy;
      b.text(x + 14, yInv + 6, '−', { b: 1, sz: 19 });
      b.text(x + 14, yNon + 6, '+', { b: 1, sz: 17 });
      if (q.label) b.text(x + w * 0.44, y + 4.5, q.label, { sz: 12, c: C.muted });
      const sx = x + w * 0.5; // supply pins leave the sloping edges here
      return { inv: [x, yInv], non: [x, yNon], out: [x + w, y], top: [sx, y - h / 4], bot: [sx, y + h / 4], w, h };
    };
    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 14;
      const ssz = Math.max(sz * 0.78, Math.min(sz, 11.5));
      let body = '';
      let down = false;
      String(s).replace(/([^_]+)|_\{([^}]*)\}|_(.)/g, (m, a, sub1, sub2) => {
        if (a) {
          body += down ? '<tspan dy="-' + f(sz * 0.28) + '">' + esc(a) + '</tspan>' : esc(a);
          down = false;
        } else {
          body += '<tspan dy="' + f(sz * 0.28) + '" style="font-size:' + f(ssz) + 'px">' + esc(sub1 || sub2) + '</tspan>';
          down = true;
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
    b.loop = (cx, cy, r, q) => {
      q = q || {};
      const c = q.c || C.accent;
      const dir = q.ccw ? -1 : 1;
      const a0 = ((q.from == null ? -120 : q.from) * Math.PI) / 180;
      const sweep = ((q.sweep || 270) * Math.PI) / 180;
      const a1 = a0 + dir * sweep;
      const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
      const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
      o.push('<path d="M' + f(p0[0]) + ',' + f(p0[1]) + ' A' + r + ',' + r + ' 0 ' + (sweep > Math.PI ? 1 : 0) + ' ' + (dir > 0 ? 1 : 0) + ' ' + f(p1[0]) + ',' + f(p1[1]) + '" style="fill:none;stroke:' + c + ';stroke-width:' + (q.w || 2) + ';stroke-linecap:round' + (q.dash ? ';stroke-dasharray:' + q.dash : '') + '"/>');
      // the head follows the tangent at the end of the arc
      const hd = q.head || 8;
      const tx = -Math.sin(a1) * dir;
      const ty = Math.cos(a1) * dir;
      head(p1[0] + tx * hd * 0.6, p1[1] + ty * hd * 0.6, tx, ty, hd, c);
    };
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
        const xa = q.zeroX ? X(0) : g.x;
        b.line(g.x, ya, g.x + g.w, ya, { c: C.ink, w: 1.6 });
        b.line(xa, g.y, xa, g.y + g.h, { c: C.ink, w: 1.6 });
      };
      P.xticks = (vals, fmt, q) => {
        q = q || {};
        const ya = q.zero ? Y(0) : g.y + g.h;
        vals.forEach((v) => {
          if (q.grid !== false) b.line(X(v), g.y, X(v), g.y + g.h, { c: C.grid, w: 1 });
          b.line(X(v), ya, X(v), ya + 5, { c: C.ink, w: 1.4 });
          b.text(X(v), (q.labelY || g.y + g.h) + 19, fmt ? fmt(v) : String(v), { sz: 12, c: C.muted });
        });
      };
      P.yticks = (vals, fmt, q) => {
        q = q || {};
        const xa = q.zeroX ? X(0) : g.x;
        vals.forEach((v) => {
          if (q.grid !== false) b.line(g.x, Y(v), g.x + g.w, Y(v), { c: C.grid, w: 1 });
          b.line(xa - 5, Y(v), xa, Y(v), { c: C.ink, w: 1.4 });
          b.text((q.labelX || g.x) - 9, Y(v) + 4, fmt ? fmt(v) : String(v), { sz: 12, c: C.muted, a: 'r' });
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
      return P;
    };
    b.svg = (width) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + (width || W) + '" role="img" aria-label="' + esc(aria || 'circuit') + '">' + o.join('') + '</svg>';
    return b;
  }

  EL.dcFigs = { start, C };
})();
