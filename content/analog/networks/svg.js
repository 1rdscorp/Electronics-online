/* Network analysis — tiny builder for theme-aware inline SVG circuit figures (lessons and practice).
 * Exposed as EL.netSvg.start(width, height, ariaLabel) -> builder. Every colour is a CSS variable
 * (var(--c-ink) …), so the figures follow the light and dark themes.
 *   b.wire(points, o)            polyline; o: {c, w, dash}
 *   b.res(x1, y1, x2, y2, o)     zig-zag resistor centred between the two points, with leads; o: {c, len}
 *   b.bat(x1, y1, x2, y2, o)     cell; the long (+) plate faces (x1, y1); o: {c, plus, plusSide: 1 puts the + on the other side}
 *   b.isrc(x1, y1, x2, y2, o)    current source; the arrow points from (x1, y1) towards (x2, y2)
 *   b.meter(x, y, letter, o)     round meter symbol
 *   b.dot(x, y), b.term(x, y)    junction dot, open terminal
 *   b.gnd(x, y)                  ground symbol hanging below (x, y)
 *   b.text(x, y, s, o)           text; "_{..}" or "_x" makes a subscript; o: {a, b, sz, c, mono, it}
 *   b.arrow(x1, y1, x2, y2, o)   arrow with a filled head at (x2, y2)
 *   b.box(x, y, w, h, o)         rounded rectangle; o: {c, fill, dash, r, w}
 *   b.raw(s)                     raw SVG
 *   b.svg(width)                 the finished <svg> string (width attribute optional)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const C = {
    ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', analog: 'var(--c-analog)',
    accent: 'var(--c-accent)', field: 'var(--c-field)', good: 'var(--c-good)', bad: 'var(--c-bad)',
    warn: 'var(--c-warn)', grid: 'var(--c-grid)', bg: 'var(--c-sim-bg)', pos: 'var(--c-pos)', digital: 'var(--c-digital)',
  };
  const f = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function start(W, H, aria) {
    const o = [];
    const b = { C, W, H };
    b.raw = (s) => o.push(s);
    b.wire = (pts, q) => {
      q = q || {};
      o.push('<polyline points="' + pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' ') + '" style="fill:none;stroke:' + (q.c || C.ink) + ';stroke-width:' + (q.w || 2) + ';stroke-linejoin:round;stroke-linecap:round' + (q.dash ? ';stroke-dasharray:' + q.dash : '') + '"/>');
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
      b.wire(pts, { c: q.c || C.ink, w: q.w || 2 });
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
        b.text(pA[0] - ux * 9 + nx * 16 * side, pA[1] - uy * 9 + ny * 16 * side + 4, '+', { sz: 13, b: 1, c: C.pos });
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
    b.meter = (x, y, letter, q) => {
      q = q || {};
      const r = q.r || 14;
      o.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" style="fill:' + C.bg + ';stroke:' + (q.c || C.accent) + ';stroke-width:2"/>');
      b.text(x, y + 4.5, letter, { sz: q.sz || 13, b: 1, c: q.c || C.accent });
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
    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 14;
      let body = '';
      let down = false;
      String(s).replace(/([^_]+)|_\{([^}]*)\}|_(.)/g, (m, a, sub1, sub2) => {
        if (a) {
          body += down ? '<tspan dy="-' + f(sz * 0.3) + '">' + esc(a) + '</tspan>' : esc(a);
          down = false;
        } else {
          body += '<tspan dy="' + f(sz * 0.3) + '" style="font-size:' + f(sz * 0.72) + 'px">' + esc(sub1 || sub2) + '</tspan>';
          down = true;
        }
        return m;
      });
      const font = (q.b ? '600 ' : '') + (q.it ? 'italic ' : '') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      o.push('<text x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + ({ l: 'start', r: 'end', start: 'start', end: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || C.ink) + '">' + body + '</text>');
    };
    b.arrow = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const hd = q.head || 8;
      b.line(x1, y1, x2 - ux * hd * 0.8, y2 - uy * hd * 0.8, { c, w: q.w || 2, dash: q.dash });
      const p = [[x2, y2], [x2 - ux * hd - uy * hd * 0.55, y2 - uy * hd + ux * hd * 0.55], [x2 - ux * hd + uy * hd * 0.55, y2 - uy * hd - ux * hd * 0.55]];
      o.push('<polygon points="' + p.map((q2) => f(q2[0]) + ',' + f(q2[1])).join(' ') + '" style="fill:' + c + '"/>');
    };
    b.box = (x, y, w, h, q) => {
      q = q || {};
      o.push('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + (q.r == null ? 10 : q.r) + '" style="fill:' + (q.fill || 'none') + ';stroke:' + (q.c || C.muted) + ';stroke-width:' + (q.w || 1.5) + (q.dash ? ';stroke-dasharray:' + q.dash : '') + '"/>');
    };
    b.svg = (width) => '<svg viewBox="0 0 ' + W + ' ' + H + '"' + (width ? ' width="' + width + '"' : '') + ' role="img" aria-label="' + esc(aria || 'circuit') + '">' + o.join('') + '</svg>';
    return b;
  }

  EL.netSvg = { start, C };
})();
