/* Magnetism & Electromagnetism — builder for the lesson figures (theme-aware inline SVG).
 * EL.magKit.fig(width, height, ariaLabel) -> builder b. It is the DC-circuits builder (EL.dcFigs, loaded
 * earlier: wire, line, res, bat, isrc, acsrc, meter, dot, term, gnd, arrow, flow, loop, box, panel, plot, raw,
 * svg) with the parts that magnetism needs added, so these figures look like the rest of the course: ink for
 * the circuit, accent blue for the thing being explained, analog orange for currents, field purple for flux,
 * red and blue for north and south poles, copper for windings. Every color is a CSS variable (b.C).
 *   b.text(x, y, s, o)            as in EL.dcFigs, plus "^{..}" superscripts and o.halo (a background outline)
 *   b.path(d, o)                  any path; o: {c, w, fill, dash, op, fop}
 *   b.rect(x, y, w, h, o), b.circle(x, y, r, o), b.poly(points, o)     o as for path, plus r (corner radius)
 *   b.tri(x, y, angle, o)         an arrowhead at (x, y) pointing along angle (radians, screen); o: {c, s}
 *   b.heads(points, fracs, o)     arrowheads part-way along a polyline; o: {c, s, rev}
 *   b.fline(points, o)            a field line: polyline with arrowheads; o: {c, w, dash, at: [fractions], s, rev, op}
 *   b.out(x, y, r, c), b.into(x, y, r, c)   current or field out of the page (dot) and into it (cross)
 *   b.magnet(x, y, w, h, o)       bar magnet; o.n: 'r' (default) | 'l' | 't' | 'b' is the side of the N pole;
 *                                 o.rot rotates it (degrees) about its center; o.sz letter size; o.letters false
 *   b.pole(x, y, w, h, kind)      one pole piece, kind 'N' | 'S'
 *   b.coil(x1, y1, x2, y2, o)     schematic winding (humps) between two points; o: {n, r, c, flip, w}
 *   b.core(x, y1, y2, o)          the two lines of an iron core between windings
 *   b.xfmr(x, y, o)               transformer symbol centered on (x, y); o: {np, ns (humps), r, dots, core, c, lead};
 *                                 returns {p1, p2, s1, s2 (lead ends, top and bottom), ct (middle of the secondary), top, bot}
 *   b.turns(x, y, w, h, o)        a winding wound on a horizontal bar (side view): o: {n, c, w, lean}
 *   b.diode(x1, y1, x2, y2, o)    anode at (x1, y1); b.sw(x1, y1, x2, y2, o) with o.open
 *   b.npn(x, y, o) -> {b, c, e}   NPN transistor, base lead to the left
 *   b.leader(x1, y1, x2, y2)      thin line from a label to the thing it names
 *   b.dim(x1, y1, x2, y2, o)      dimension line with a head at both ends
 */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.magKit;
  const F = EL.dcFigs;
  // (K.C is the kit's complex-number helper, so the color table has its own name)
  const C = (K.figColors = Object.assign({}, F.C, {
    copper: 'var(--c-copper)', metal: 'var(--c-metal)', silicon: 'var(--c-silicon)', glow: 'var(--c-glow)',
    electron: 'var(--c-electron)', hole: 'var(--c-hole)', page: 'var(--c-bg)',
  }));
  const f = (v) => String(Math.round(v * 10) / 10);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  K.fig = function (W, H, aria) {
    const b = F.start(W, H, aria);
    b.C = C;
    const shape = (q, dflt) =>
      'fill:' + (q.fill || 'none') + ';stroke:' + (q.c || dflt || C.ink) + ';stroke-width:' + (q.w == null ? 2 : q.w) +
      ';stroke-linejoin:round;stroke-linecap:' + (q.cap || 'round') + (q.dash ? ';stroke-dasharray:' + q.dash : '') +
      (q.op != null ? ';opacity:' + q.op : '') + (q.fop != null ? ';fill-opacity:' + q.fop : '');
    const geo = (x1, y1, x2, y2) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      return { L, ux, uy, nx: -uy, ny: ux, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
    };
    const pathOf = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ',' + f(p[1])).join('');

    b.path = (d, q) => b.raw('<path d="' + d + '" style="' + shape(q || {}) + '"/>');
    b.poly = (pts, q) => b.path(pathOf(pts) + 'Z', q);
    b.rect = (x, y, w, h, q) => {
      q = q || {};
      b.raw('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + (q.r || 0) + '" style="' + shape(q, C.line) + '"/>');
    };
    b.circle = (x, y, r, q) => b.raw('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" style="' + shape(q || {}) + '"/>');

    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 13;
      const ssz = Math.max(sz * 0.78, Math.min(sz, 11.5));
      let body = '';
      let off = 0;
      String(s).split(/(_\{[^}]*\}|\^\{[^}]*\}|_[A-Za-z0-9])/).forEach((p) => {
        if (!p) return;
        const sub = p[0] === '_' && p.length > 1;
        const sup = p[0] === '^' && p[1] === '{';
        if (sub || sup) {
          const to = sub ? sz * 0.28 : -sz * 0.4;
          const inner = p[1] === '{' ? p.slice(2, -1) : p.slice(1);
          body += '<tspan dy="' + f(to - off) + '" style="font-size:' + f(ssz) + 'px">' + esc(inner) + '</tspan>';
          off = to;
        } else {
          body += off ? '<tspan dy="' + f(-off) + '">' + esc(p) + '</tspan>' : esc(p);
          off = 0;
        }
      });
      const font = (q.it ? 'italic ' : '') + (q.b === 2 ? '700 ' : q.b ? '600 ' : '') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      b.raw('<text x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + ({ l: 'start', r: 'end', start: 'start', end: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || C.ink) +
        (q.halo ? ';paint-order:stroke;stroke:' + (q.halo === true ? C.bg : q.halo) + ';stroke-width:4px;stroke-linejoin:round' : '') + '">' + body + '</text>');
    };

    b.tri = (x, y, a, q) => {
      q = q || {};
      const s = q.s || 9;
      const ux = Math.cos(a), uy = Math.sin(a);
      b.raw('<polygon points="' + [[x + ux * s * 0.45, y + uy * s * 0.45], [x - ux * s * 0.55 - uy * s * 0.5, y - uy * s * 0.55 + ux * s * 0.5], [x - ux * s * 0.55 + uy * s * 0.5, y - uy * s * 0.55 - ux * s * 0.5]]
        .map((p) => f(p[0]) + ',' + f(p[1])).join(' ') + '" style="fill:' + (q.c || C.field) + (q.op != null ? ';opacity:' + q.op : '') + '"/>');
    };
    b.heads = (pts, fracs, q) => {
      q = q || {};
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const L = cum[cum.length - 1];
      if (!(L > 0)) return;
      const at = (d) => {
        d = Math.max(0, Math.min(L, d));
        let i = 1;
        while (i < pts.length - 1 && cum[i] < d) i++;
        const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
      };
      fracs.forEach((fr) => {
        const p0 = at(fr * L - 3);
        const p1 = at(fr * L + 3);
        const p = at(fr * L);
        b.tri(p[0], p[1], Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + (q.rev ? Math.PI : 0), { c: q.c || C.field, s: q.s || 9, op: q.op });
      });
    };
    b.fline = (pts, q) => {
      q = q || {};
      b.path(pathOf(pts), { c: q.c || C.field, w: q.w || 1.8, dash: q.dash, op: q.op });
      b.heads(pts, q.at || [0.5], { c: q.c || C.field, s: q.s || 9, rev: q.rev, op: q.op });
    };
    b.out = (x, y, r, c) => {
      b.circle(x, y, r, { fill: C.bg, c: c || C.analog, w: 2 });
      b.circle(x, y, r * 0.3, { fill: c || C.analog, c: 'none', w: 0 });
    };
    b.into = (x, y, r, c) => {
      const k = r * 0.52;
      b.circle(x, y, r, { fill: C.bg, c: c || C.analog, w: 2 });
      b.path('M' + f(x - k) + ',' + f(y - k) + 'L' + f(x + k) + ',' + f(y + k) + 'M' + f(x + k) + ',' + f(y - k) + 'L' + f(x - k) + ',' + f(y + k), { c: c || C.analog, w: 2 });
    };

    b.pole = (x, y, w, h, kind, q) => {
      q = q || {};
      b.rect(x, y, w, h, { fill: kind === 'N' ? C.pos : C.neg, c: 'none', w: 0, r: q.r == null ? 3 : q.r });
      if (q.letters !== false) b.text(x + w / 2, y + h / 2 + (q.sz || 15) * 0.36, kind, { sz: q.sz || 15, b: 2, c: C.page });
    };
    b.magnet = (x, y, w, h, q) => {
      q = q || {};
      const n = q.n || 'r';
      const sz = q.sz || Math.min(16, Math.max(11.5, Math.min(w, h) * 0.6));
      if (q.rot) b.raw('<g transform="rotate(' + f(q.rot) + ' ' + f(x + w / 2) + ' ' + f(y + h / 2) + ')">');
      const vert = n === 't' || n === 'b';
      const first = n === 'l' || n === 't' ? 'N' : 'S';
      const second = first === 'N' ? 'S' : 'N';
      const col = (k) => (k === 'N' ? C.pos : C.neg);
      if (vert) {
        b.raw('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h / 2) + '" style="fill:' + col(first) + '"/><rect x="' + f(x) + '" y="' + f(y + h / 2) + '" width="' + f(w) + '" height="' + f(h / 2) + '" style="fill:' + col(second) + '"/>');
      } else {
        b.raw('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w / 2) + '" height="' + f(h) + '" style="fill:' + col(first) + '"/><rect x="' + f(x + w / 2) + '" y="' + f(y) + '" width="' + f(w / 2) + '" height="' + f(h) + '" style="fill:' + col(second) + '"/>');
      }
      b.rect(x, y, w, h, { c: C.ink, w: 1.2, op: 0.6 });
      if (q.rot) b.raw('</g>');
      if (q.letters !== false) {
        // letters stay upright whatever the rotation
        const a = ((q.rot || 0) * Math.PI) / 180;
        const cx = x + w / 2, cy = y + h / 2;
        [[first, vert ? 0 : -w / 4, vert ? -h / 4 : 0], [second, vert ? 0 : w / 4, vert ? h / 4 : 0]].forEach(([k, dx, dy]) => {
          b.text(cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a) + sz * 0.36, k, { sz, b: 2, c: C.page });
        });
      }
    };

    b.coil = (x1, y1, x2, y2, q) => {
      q = q || {};
      const n = q.n || 4;
      const g = geo(x1, y1, x2, y2);
      const r = q.r || g.L / (2 * n);
      const len = n * 2 * r;
      const s = Math.max(0, (g.L - len) / 2);
      const A = [x1 + g.ux * s, y1 + g.uy * s];
      const c = q.c || C.copper;
      if (s > 0) {
        b.line(x1, y1, A[0], A[1], { c: q.lead || C.ink });
        b.line(x2 - g.ux * s, y2 - g.uy * s, x2, y2, { c: q.lead || C.ink });
      }
      let d = 'M' + f(A[0]) + ',' + f(A[1]);
      for (let k = 1; k <= n; k++) d += 'A' + f(r) + ',' + f(r) + ' 0 0 ' + (q.flip ? 0 : 1) + ' ' + f(A[0] + g.ux * 2 * r * k) + ',' + f(A[1] + g.uy * 2 * r * k);
      b.path(d, { c, w: q.w || 2.4 });
    };
    b.core = (x, y1, y2, q) => {
      q = q || {};
      b.line(x - 3, y1, x - 3, y2, { c: q.c || C.ink, w: 2 });
      b.line(x + 3, y1, x + 3, y2, { c: q.c || C.ink, w: 2 });
    };
    b.xfmr = (x, y, q) => {
      q = q || {};
      const r = q.r || 8;
      const np = q.np || 5, ns = q.ns || 3;
      const hp = np * r, hs = ns * r; // half heights
      const g = q.gap || 17;
      const ld = q.lead == null ? 24 : q.lead;
      const xp = x - g, xs = x + g;
      b.coil(xp, y - hp, xp, y + hp, { n: np, r, c: q.cp || q.c });
      b.coil(xs, y - hs, xs, y + hs, { n: ns, r, flip: true, c: q.cs || q.c });
      const hmax = Math.max(hp, hs);
      if (q.core !== false) b.core(x, y - hmax - 5, y + hmax + 5);
      if (ld) {
        b.line(xp - ld, y - hp, xp, y - hp);
        b.line(xp - ld, y + hp, xp, y + hp);
        b.line(xs, y - hs, xs + ld, y - hs);
        b.line(xs, y + hs, xs + ld, y + hs);
      }
      if (q.dots) {
        b.dot(xp - 7, y - hp - 9, { r: 3.2 });
        b.dot(xs + 7, y - hs - 9, { r: 3.2 });
      }
      return { p1: [xp - ld, y - hp], p2: [xp - ld, y + hp], s1: [xs + ld, y - hs], s2: [xs + ld, y + hs], ct: [xs, y], xp, xs, top: y - hmax - 5, bot: y + hmax + 5, hp, hs };
    };
    /* a winding on a horizontal bar, seen from the side: n slanted copper strokes across the bar */
    b.turns = (x, y, w, h, q) => {
      q = q || {};
      const n = q.n || 8;
      const lean = q.lean == null ? 5 : q.lean;
      const over = q.over == null ? 4 : q.over;
      for (let k = 0; k < n; k++) {
        const px = x + (w * (k + 0.5)) / n;
        b.line(px - lean / 2, y + h + over, px + lean / 2, y - over, { c: q.c || C.copper, w: q.w || 3 });
      }
    };
    /* the same on a vertical bar */
    b.turnsV = (x, y, w, h, q) => {
      q = q || {};
      const n = q.n || 8;
      const lean = q.lean == null ? 5 : q.lean;
      const over = q.over == null ? 4 : q.over;
      for (let k = 0; k < n; k++) {
        const py = y + (h * (k + 0.5)) / n;
        b.line(x - over, py + lean / 2, x + w + over, py - lean / 2, { c: q.c || C.copper, w: q.w || 3 });
      }
    };

    b.diode = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 9;
      const c = q.c || C.ink;
      const g = geo(x1, y1, x2, y2);
      const k = Math.max(0, (g.L - s * 1.8) / 2);
      const A = [x1 + g.ux * k, y1 + g.uy * k];
      const B = [x2 - g.ux * k, y2 - g.uy * k];
      b.line(x1, y1, A[0], A[1], { c: q.lead || C.ink });
      b.line(B[0], B[1], x2, y2, { c: q.lead || C.ink });
      b.poly([[A[0] + g.nx * s, A[1] + g.ny * s], [A[0] - g.nx * s, A[1] - g.ny * s], B], { fill: C.bg, c, w: 2 });
      b.line(B[0] + g.nx * s, B[1] + g.ny * s, B[0] - g.nx * s, B[1] - g.ny * s, { c, w: 2.8 });
    };
    b.sw = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const g = geo(x1, y1, x2, y2);
      const len = Math.min(q.len || 30, g.L);
      const k = (g.L - len) / 2;
      const A = [x1 + g.ux * k, y1 + g.uy * k];
      const B = [x2 - g.ux * k, y2 - g.uy * k];
      b.line(x1, y1, A[0], A[1], { c: q.lead || C.ink });
      b.line(B[0], B[1], x2, y2, { c: q.lead || C.ink });
      const a = q.open ? (q.side || 1) * -0.55 : 0;
      const ex = g.ux * Math.cos(a) - g.uy * Math.sin(a), ey = g.ux * Math.sin(a) + g.uy * Math.cos(a);
      b.line(A[0], A[1], A[0] + ex * len, A[1] + ey * len, { c, w: 2.4 });
      b.circle(A[0], A[1], 3.2, { fill: C.bg, c, w: 1.8 });
      b.circle(B[0], B[1], 3.2, { fill: C.bg, c, w: 1.8 });
    };
    b.npn = (x, y, q) => {
      q = q || {};
      const s = q.s || 22;
      const c = q.c || C.ink;
      const bx = x - s * 0.3, cx = x + s * 0.45, ld = q.lead == null ? 12 : q.lead;
      b.circle(x, y, s, { fill: C.bg, c: C.line, w: 1.5 });
      b.line(x - s - ld, y, bx, y);
      b.line(bx, y - s * 0.55, bx, y + s * 0.55, { c, w: 4 });
      b.line(bx, y - s * 0.2, cx, y - s * 0.68, { c });
      b.line(cx, y - s * 0.68, cx, y - s - ld);
      b.line(cx, y + s * 0.68, cx, y + s + ld);
      b.arrow(bx, y + s * 0.2, cx, y + s * 0.68, { c, w: 2, head: 9 });
      return { b: [x - s - ld, y], c: [cx, y - s - ld], e: [cx, y + s + ld] };
    };
    b.leader = (x1, y1, x2, y2) => b.line(x1, y1, x2, y2, { c: C.muted, w: 1.1 });
    b.dim = (x1, y1, x2, y2, q) => b.arrow(x1, y1, x2, y2, { c: (q && q.c) || C.accent, both: true, w: 1.6, head: 7 });
    return b;
  };
})();
