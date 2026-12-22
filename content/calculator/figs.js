/* Calculator Skills — builder for the lessons' inline SVG figures: the ideas behind the keys (the calculator
 * itself and its key sequences are drawn by the `keys` blocks, never here).
 * EL.calcFigs.start(width, height, ariaLabel) returns the DC-circuits builder (EL.dcFigs in
 * content/analog/dc/figs.js: wire, line, res, bat, acsrc, dot, term, arrow, flow, loop, box, panel, plot, svg …),
 * so these figures look like the rest of the course, with the pieces these lessons need added:
 *   b.text(x, y, s, o)            as in EL.dcFigs, and "^{..}" makes a superscript; o.raw: no sub/superscripts
 *   b.poly(pts, o)                filled polygon; o: {fill, op, c, w}
 *   b.circle(x, y, r, o)          circle; o: {fill, c, w, op}
 *   b.ang(cx, cy, r, a0, a1, o)   arc between two angles in degrees, counterclockwise positive (y up); o: {c, w, head, dash}
 *   b.pt(cx, cy, r, a)            the point at angle a (degrees, y up) on that circle -> [x, y]
 *   b.chip(x, y, s, o)            a value in a rounded box centered at (x, y), monospace; o: {c, fill, w, h, sz, ink, b}
 *   b.tree(t, cx, top, o)         expression tree; t: a leaf string, or {op, kids: [...], v, vs: 'l'|'r'|'t', c, dash, vc}
 *   b.bits(x, y, bits, o)         a row of bit cells, grouped in fours; o: {cw, ch, gap, hl: [index…], hc, dim: [index…], sz}
 *                                 -> the x of every cell's center
 *   b.seq(x, y, s, o)             characters at a fixed pitch; o: {pitch, sz, c: color or (ch, k) => color, b} -> their x
 *   b.hops(xs, y, o)              little arcs under a row of digits from xs[0] to xs[1] … (a moving decimal point)
 *   b.coil(x1, y1, x2, y2, o)     inductor
 *   b.led(x1, y1, x2, y2, o)      LED; the anode is at (x1, y1)
 *   b.brace(x1, x2, y, o)         square bracket under (or over, o.up) a span, with o.label
 * Every color is a CSS variable, so the figures follow the light, dark and sepia themes.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.dcFigs;
  const C = D.C;
  const f = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function start(W, H, aria) {
    const b = D.start(W, H, aria);

    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 14;
      const ssz = Math.max(sz * 0.78, Math.min(sz, 11.5));
      let body = '';
      let off = 0;
      const shift = (to) => {
        const d = to - off;
        off = to;
        return d ? ' dy="' + f(d) + '"' : '';
      };
      if (q.raw) body = esc(s);
      else {
        String(s).replace(/([^_^]+)|_\{([^}]*)\}|_(.)|\^\{([^}]*)\}/g, (m, a, sub1, sub2, sup) => {
          if (a != null) body += '<tspan' + shift(0) + '>' + esc(a) + '</tspan>';
          else if (sup != null) body += '<tspan' + shift(-sz * 0.38) + ' style="font-size:' + f(ssz) + 'px">' + esc(sup) + '</tspan>';
          else body += '<tspan' + shift(sz * 0.28) + ' style="font-size:' + f(ssz) + 'px">' + esc(sub1 || sub2) + '</tspan>';
          return m;
        });
      }
      const font = (q.it ? 'italic ' : '') + (q.b ? '600 ' : '') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      b.raw('<text x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + ({ l: 'start', r: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || C.ink) + '">' + body + '</text>');
    };

    b.poly = (pts, q) => {
      q = q || {};
      b.raw('<polygon points="' + pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' ') + '" style="fill:' + (q.fill || C.accent) + ';fill-opacity:' + (q.op == null ? 0.18 : q.op) + ';stroke:' + (q.c || 'none') + ';stroke-width:' + (q.w || 1.5) + ';stroke-linejoin:round"/>');
    };
    b.circle = (x, y, r, q) => {
      q = q || {};
      b.raw('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" style="fill:' + (q.fill || 'none') + ';stroke:' + (q.c || C.ink) + ';stroke-width:' + (q.w == null ? 2 : q.w) + (q.op ? ';fill-opacity:' + q.op : '') + (q.dash ? ';stroke-dasharray:' + q.dash : '') + '"/>');
    };
    b.pt = (cx, cy, r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)];
    b.ang = (cx, cy, r, a0, a1, q) => {
      q = q || {};
      const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 4));
      const pts = [];
      for (let k = 0; k <= n; k++) pts.push(b.pt(cx, cy, r, a0 + ((a1 - a0) * k) / n));
      b.wire(pts, { c: q.c || C.accent, w: q.w || 1.8, dash: q.dash });
      if (q.head) {
        const p = pts[n];
        const p0 = pts[n - 1];
        const L = Math.hypot(p[0] - p0[0], p[1] - p0[1]) || 1;
        b.arrow(p[0] - ((p[0] - p0[0]) / L) * 7, p[1] - ((p[1] - p0[1]) / L) * 7, p[0], p[1], { c: q.c || C.accent, head: 7, w: 0.1 });
      }
    };

    b.chip = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 13;
      const w = q.w || Math.max(36, String(s).length * sz * 0.62 + 18);
      const h = q.h || 26;
      b.box(x - w / 2, y - h / 2, w, h, { r: 6, c: q.c || C.muted, fill: q.fill || C.panel, w: q.lw || 1.4 });
      b.text(x, y + sz * 0.36, s, { sz, mono: q.mono !== false, c: q.ink || C.ink, b: q.b, raw: true });
      return w;
    };

    /* expression tree: what is lowest is worked out first, the top node last */
    b.tree = (t, cx, top, q) => {
      q = q || {};
      const dy = q.dy || 58;
      const gap = q.gap || 12;
      const leafW = (s) => Math.max(36, String(s).length * 8.1 + 18);
      const isLeaf = (n) => typeof n === 'string' || !n.kids;
      const label = (n) => (typeof n === 'string' ? n : n.t);
      const measure = (n) => {
        if (isLeaf(n)) return leafW(label(n)) + gap;
        const ws = n.kids.map(measure);
        n._ws = ws;
        return Math.max(ws.reduce((a, c) => a + c, 0), 64);
      };
      const lay = (n, x0, w, y) => {
        if (isLeaf(n)) return { n, x: x0 + w / 2, y, leaf: true };
        const total = n._ws.reduce((a, c) => a + c, 0);
        let x = x0 + (w - total) / 2;
        const kids = n.kids.map((k, i) => {
          const r = lay(k, x, n._ws[i], y + dy);
          x += n._ws[i];
          return r;
        });
        return { n, x: (kids[0].x + kids[kids.length - 1].x) / 2, y, kids };
      };
      const w = measure(t);
      const root = lay(t, cx - w / 2, w, top);
      const draw = (p) => {
        if (p.leaf) {
          b.chip(p.x, p.y, label(p.n), { c: (p.n && p.n.c) || C.muted });
          return;
        }
        p.kids.forEach((k) => b.line(p.x, p.y, k.x, k.y - (k.leaf ? 13 : 0), { c: C.ink, w: 1.8 }));
        p.kids.forEach(draw);
        const c = p.n.c || C.ink;
        b.circle(p.x, p.y, 15, { fill: C.bg, c, w: 2, dash: p.n.dash });
        b.text(p.x, p.y + 5.5, p.n.op, { sz: 16, b: 1, c });
        if (p.n.v) {
          const left = p.n.vs === 'l';
          if (p.n.vs === 't') b.text(p.x, p.y - 24, p.n.v, { sz: p.n.vsz || 14, b: 1, c: p.n.vc || C.accent, mono: true, raw: true });
          else b.text(p.x + (left ? -22 : 22), p.y + 4.5, p.n.v, { a: left ? 'r' : 'l', sz: p.n.vsz || 12.5, b: 1, c: p.n.vc || C.accent, mono: true, raw: true });
        }
      };
      draw(root);
      return root;
    };

    b.bits = (x, y, bits, q) => {
      q = q || {};
      const cw = q.cw || 30;
      const ch = q.ch || 30;
      const gap = q.gap == null ? 10 : q.gap;
      const sz = q.sz || 15;
      const n = bits.length;
      const xs = [];
      let cx = x;
      for (let k = 0; k < n; k++) {
        if (k && (n - k) % 4 === 0) cx += gap;
        const hl = q.hl && q.hl.indexOf(k) >= 0;
        const dim = q.dim && q.dim.indexOf(k) >= 0;
        const one = bits[k] === '1';
        const col = hl ? q.hc || C.analog : C.accent;
        b.box(cx, y, cw, ch, { r: 4, c: hl ? col : one && !dim ? C.accent : C.muted, w: hl ? 2 : 1.4, fill: hl || (one && !dim) ? col : C.panel, op: hl || (one && !dim) ? 0.16 : 1 });
        b.text(cx + cw / 2, y + ch / 2 + sz * 0.36, bits[k], { sz, mono: true, b: one || hl, c: hl ? col : dim ? C.muted : one ? C.accent : C.muted });
        xs.push(cx + cw / 2);
        cx += cw;
      }
      return xs;
    };

    b.seq = (x, y, s, q) => {
      q = q || {};
      const pitch = q.pitch || 14;
      const xs = [];
      String(s).split('').forEach((chr, k) => {
        const px = x + k * pitch;
        xs.push(px);
        if (chr === ' ') return;
        const c = typeof q.c === 'function' ? q.c(chr, k) : q.c;
        b.text(px, y, chr, { sz: q.sz || 18, mono: true, b: q.b, c: c || C.ink, raw: true });
      });
      return xs;
    };

    b.hops = (xs, y, q) => {
      q = q || {};
      const c = q.c || C.accent;
      const dip = q.dip || 13;
      let d = '';
      for (let k = 0; k < xs.length - 1; k++) d += 'M' + f(xs[k]) + ',' + f(y) + ' Q' + f((xs[k] + xs[k + 1]) / 2) + ',' + f(y + dip * 2) + ' ' + f(xs[k + 1]) + ',' + f(y) + ' ';
      b.raw('<path d="' + d + '" style="fill:none;stroke:' + c + ';stroke-width:1.8;stroke-linecap:round"/>');
      const xe = xs[xs.length - 1];
      const dir = xe >= xs[0] ? 1 : -1;
      b.poly([[xe + dir * 1.5, y - 4], [xe - dir * 6, y + 1], [xe - dir * 0.5, y + 7]], { fill: c, op: 1 });
    };

    b.coil = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const L = Math.hypot(x2 - x1, y2 - y1);
      const len = Math.min(q.len || 56, L);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const s = (L - len) / 2;
      const n = 4;
      const r = len / n / 2;
      const a = [x1 + ux * s, y1 + uy * s];
      b.line(x1, y1, a[0], a[1], { c, w: q.w || 2 });
      let d = 'M' + f(a[0]) + ',' + f(a[1]);
      for (let k = 1; k <= n; k++) d += ' A' + f(r) + ',' + f(r) + ' 0 0 1 ' + f(a[0] + ux * 2 * r * k) + ',' + f(a[1] + uy * 2 * r * k);
      b.raw('<path d="' + d + '" style="fill:none;stroke:' + c + ';stroke-width:' + (q.w || 2.2) + ';stroke-linecap:round"/>');
      b.line(x2 - ux * s, y2 - uy * s, x2, y2, { c, w: q.w || 2 });
    };

    b.led = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const nx = -uy;
      const ny = ux;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const hl = 10; // half the length of the triangle
      const a = [mx - ux * hl, my - uy * hl];
      const k = [mx + ux * hl, my + uy * hl];
      b.line(x1, y1, a[0], a[1], { c });
      b.line(k[0], k[1], x2, y2, { c });
      b.poly([[a[0] + nx * 11, a[1] + ny * 11], [a[0] - nx * 11, a[1] - ny * 11], k], { fill: q.fill || C.bad, op: 0.3, c, w: 2 });
      b.line(k[0] + nx * 11, k[1] + ny * 11, k[0] - nx * 11, k[1] - ny * 11, { c, w: 2.4 });
      // light leaving, on the side given by q.side (1 or -1)
      const sd = q.side || 1;
      [-4, 6].forEach((o) => {
        const p = [mx + ux * o + nx * 15 * sd, my + uy * o + ny * 15 * sd];
        b.arrow(p[0], p[1], p[0] + (nx * sd * 0.8 + ux * 0.6) * 15, p[1] + (ny * sd * 0.8 + uy * 0.6) * 15, { c: q.light || C.bad, head: 6, w: 1.6 });
      });
    };

    b.brace = (x1, x2, y, q) => {
      q = q || {};
      const c = q.c || C.muted;
      const t = q.up ? 6 : -6;
      b.wire([[x1, y + t], [x1, y], [x2, y], [x2, y + t]], { c, w: 1.6 });
      if (q.label) b.text((x1 + x2) / 2, q.up ? y - 7 : y + 17, q.label, { sz: q.sz || 12.5, c: q.lc || c, b: q.b });
    };

    return b;
  }

  EL.calcFigs = { start, C };
})();
