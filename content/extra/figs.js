/* Extra Materials — builder for the theme-aware inline SVG figures of the reference-tool lessons.
 * EL.extraFigs.start(width, height, ariaLabel) returns the DC-circuits builder (EL.dcFigs, content/analog/dc/figs.js:
 * wire, line, res, bat, acsrc, dot, term, arrow, flow, box, panel, raw, svg …), so these figures look like the rest
 * of the course, with a few more parts:
 *   b.text(x, y, s, o)                 as in EL.dcFigs, and "^{..}" makes a superscript ("_{..}" a subscript)
 *   b.chip(cx, cy, w, h, s, o)         rounded box with centered text (a formula, a value on a screen); o: {c, tc, fill, sz, mono, b, sw}
 *   b.key(cx, cy, s, o)                calculator key cap
 *   b.cells(x, y, chars, o)            row of character cells; o: {cw, ch, sz, c: per-cell colors} -> cell centers
 *   b.brace(x1, x2, y, o)              square bracket under a group (o.up: over it); o: {c, d}
 *   b.resistor(x, cy, len, bands, o)   banded through-hole resistor; bands: color ids of F.BAND in reading order;
 *                                      o: {pos: band centers as fractions of the body, body, h, lead, bw}
 *                                      -> {xs: band centers, top, bot, x0, x1}
 *   b.cap(x1, y1, x2, y2, o)           capacitor between two points
 *   b.led(x1, y1, x2, y2, o)           LED; conventional current flows from (x1, y1) to (x2, y2)
 *   b.tri(cx, top, w, h, letters, cover, o)   formula triangle: letters [top, left, right]; cover: 0, 1 or 2 shades that cell
 * Paint colors of the bands and bodies are the real colors of the parts (the same as the chart tool); every other
 * color is a CSS variable, so the figures follow the light, dark and sepia themes.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const C = Object.assign({}, EL.dcFigs.C, { metal: 'var(--c-metal)', copper: 'var(--c-copper)' });
  const f = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* band paint: the colors of the chart tool (sim-resistor-colour-chart.js) */
  const BAND = {
    black: '#16181a', brown: '#7a4a21', red: '#cf2027', orange: '#f07f1c', yellow: '#f5d20f', green: '#1f7d36',
    blue: '#1a4fbf', violet: '#7b3aa8', gray: '#868b8f', white: '#f4f5f5', gold: '#c6a02a', silver: '#b5bbc0',
  };
  const BODY = { carbon: '#e0c9a0', metal: '#8ec3de' };

  function start(W, H, aria) {
    const b = EL.dcFigs.start(W, H, aria);
    b.C = C;

    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 14;
      const ssz = Math.max(sz * 0.78, Math.min(sz, 11.5));
      let body = '';
      let off = 0;
      String(s).replace(/\^\{([^}]*)\}|_\{([^}]*)\}|_(.)|([^_^]+)|([_^])/g, (m, sup, sub1, sub2, plain, stray) => {
        let want = 0;
        let t = plain != null ? plain : stray;
        let small = false;
        if (sup != null) { want = -sz * 0.36; t = sup; small = true; }
        else if (sub1 != null || sub2 != null) { want = sz * 0.28; t = sub1 != null ? sub1 : sub2; small = true; }
        const dy = want - off;
        off = want;
        body += '<tspan' + (dy ? ' dy="' + f(dy) + '"' : '') + (small ? ' style="font-size:' + f(ssz) + 'px"' : '') + '>' + esc(t) + '</tspan>';
        return m;
      });
      const font = (q.it ? 'italic ' : '') + (q.b ? '600 ' : '') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      b.raw('<text x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + ({ l: 'start', r: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || C.ink) + '">' + body + '</text>');
    };

    b.chip = (cx, cy, w, h, s, q) => {
      q = q || {};
      const sz = q.sz || 14;
      b.box(cx - w / 2, cy - h / 2, w, h, { c: q.c || C.line, fill: q.fill || C.panel, r: q.r == null ? 8 : q.r, w: q.sw || 1.5 });
      b.text(cx, cy + sz * 0.36, s, { sz, b: q.b == null ? 1 : q.b, c: q.tc || q.c || C.ink, mono: q.mono });
    };

    b.key = (cx, cy, s, q) => {
      q = q || {};
      const w = q.w || 28;
      const h = q.h || 26;
      b.box(cx - w / 2, cy - h / 2, w, h, { c: C.muted, fill: C.panel, r: 6, w: 1.4 });
      b.text(cx, cy + 5, s, { sz: q.sz || 14, b: 1, mono: 1, c: q.c || C.ink });
    };

    b.cells = (x, y, chars, q) => {
      q = q || {};
      const cw = q.cw || 30;
      const ch = q.ch || 36;
      const sz = q.sz || 18;
      return chars.map((c, i) => {
        const col = (q.c && q.c[i]) || null;
        b.box(x + i * cw, y, cw, ch, { c: col || C.line, fill: C.panel, r: 5, w: col ? 2 : 1.4 });
        b.text(x + i * cw + cw / 2, y + ch / 2 + sz * 0.36, c, { sz, b: 1, mono: 1, c: col || C.ink });
        return x + i * cw + cw / 2;
      });
    };

    b.brace = (x1, x2, y, q) => {
      q = q || {};
      const d = (q.d || 5) * (q.up ? -1 : 1);
      b.wire([[x1, y], [x1, y + d], [x2, y + d], [x2, y]], { c: q.c || C.muted, w: 1.6 });
    };

    b.resistor = (x, cy, len, bands, q) => {
      q = q || {};
      const t = (q.h || 40) / 2; // half height of the end caps
      const w = t - 4; // half height of the waist
      const lead = q.lead == null ? 30 : q.lead;
      const bw = q.bw || 11;
      const a = len * 0.2; // length of an end cap
      const s = 10; // length of the slope between cap and waist
      const r = 8;
      const x0 = x;
      const x1 = x + len;
      const pos = q.pos || [0.11, 0.3, 0.46, 0.88];
      b.line(x0 - lead, cy, x1 + lead, cy, { c: C.metal, w: 4 });
      const P = (...v) => v.map(f).join(' ');
      const d = 'M' + P(x0 + r, cy - t) + ' H' + f(x0 + a) + ' C' + P(x0 + a + s / 2, cy - t, x0 + a + s / 2, cy - w, x0 + a + s, cy - w) +
        ' H' + f(x1 - a - s) + ' C' + P(x1 - a - s / 2, cy - w, x1 - a - s / 2, cy - t, x1 - a, cy - t) + ' H' + f(x1 - r) +
        ' Q' + P(x1, cy - t, x1, cy - t + r) + ' V' + f(cy + t - r) + ' Q' + P(x1, cy + t, x1 - r, cy + t) + ' H' + f(x1 - a) +
        ' C' + P(x1 - a - s / 2, cy + t, x1 - a - s / 2, cy + w, x1 - a - s, cy + w) + ' H' + f(x0 + a + s) +
        ' C' + P(x0 + a + s / 2, cy + w, x0 + a + s / 2, cy + t, x0 + a, cy + t) + ' H' + f(x0 + r) +
        ' Q' + P(x0, cy + t, x0, cy + t - r) + ' V' + f(cy - t + r) + ' Q' + P(x0, cy - t, x0 + r, cy - t) + ' Z';
      b.raw('<path d="' + d + '" style="fill:' + (q.body || BODY.carbon) + '"/>');
      const xs = bands.map((id, i) => {
        const xc = x0 + len * pos[i];
        const hh = xc < x0 + a || xc > x1 - a ? t : w;
        b.raw('<rect x="' + f(xc - bw / 2) + '" y="' + f(cy - hh) + '" width="' + bw + '" height="' + f(hh * 2) + '" style="fill:' + BAND[id] + ';stroke:rgba(0,0,0,.35);stroke-width:.8"/>');
        return xc;
      });
      b.raw('<path d="' + d + '" style="fill:none;stroke:' + C.ink + ';stroke-width:1.6;stroke-opacity:.6"/>');
      return { xs, top: cy - t, bot: cy + t, x0, x1 };
    };

    b.cap = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const g = 4.5;
      const p = 13;
      b.line(x1, y1, mx - ux * g, my - uy * g, { c });
      b.line(mx + ux * g, my + uy * g, x2, y2, { c });
      [-1, 1].forEach((k) => b.line(mx + ux * g * k - uy * p, my + uy * g * k + ux * p, mx + ux * g * k + uy * p, my + uy * g * k - ux * p, { c, w: 2.6 }));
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
      const h = 9; // half length of the triangle along the wire
      const p = 11; // half width
      b.line(x1, y1, mx - ux * h, my - uy * h, { c });
      b.line(mx + ux * h, my + uy * h, x2, y2, { c });
      b.raw('<polygon points="' + [[mx - ux * h + nx * p, my - uy * h + ny * p], [mx - ux * h - nx * p, my - uy * h - ny * p], [mx + ux * h, my + uy * h]].map((v) => f(v[0]) + ',' + f(v[1])).join(' ') +
        '" style="fill:' + C.panel + ';stroke:' + c + ';stroke-width:2;stroke-linejoin:round"/>');
      b.line(mx + ux * h + nx * p, my + uy * h + ny * p, mx + ux * h - nx * p, my + uy * h - ny * p, { c, w: 2.4 });
      // two rays leaving the junction, on the side given by o.side (1 or -1)
      const sd = q.side || 1;
      [-5, 5].forEach((k) => {
        const sx = mx + ux * k - nx * sd * (p + 5);
        const sy = my + uy * k - ny * sd * (p + 5);
        b.arrow(sx, sy, sx - nx * sd * 13 + ux * 7, sy - ny * sd * 13 + uy * 7, { c: q.ray || C.analog, w: 1.6, head: 6 });
      });
    };

    b.tri = (cx, top, w, h, letters, cover, q) => {
      q = q || {};
      const k = 0.52; // the divider sits at this fraction of the height
      const yd = top + h * k;
      const hw = (w / 2) * k; // half width at the divider
      const yb = top + h;
      const cells = [
        [[cx, top], [cx - hw, yd], [cx + hw, yd]],
        [[cx - hw, yd], [cx, yd], [cx, yb], [cx - w / 2, yb]],
        [[cx, yd], [cx + hw, yd], [cx + w / 2, yb], [cx, yb]],
      ];
      const pts = (a) => a.map((v) => f(v[0]) + ',' + f(v[1])).join(' ');
      if (cover != null) b.raw('<polygon points="' + pts(cells[cover]) + '" style="fill:' + C.accent + ';fill-opacity:.2"/>');
      b.raw('<polygon points="' + pts([[cx, top], [cx - w / 2, yb], [cx + w / 2, yb]]) + '" style="fill:none;stroke:' + C.ink + ';stroke-width:2;stroke-linejoin:round"/>');
      b.line(cx - hw, yd, cx + hw, yd, { w: 2 });
      b.line(cx, yd, cx, yb, { w: 2 });
      const at = [[cx, top + h * 0.42], [cx - w * 0.2, top + h * 0.86], [cx + w * 0.2, top + h * 0.86]];
      letters.forEach((s, i) => b.text(at[i][0], at[i][1], s, { sz: q.sz || 16, b: 1, c: i === cover ? C.accent : C.ink }));
    };

    return b;
  }

  EL.extraFigs = { start, C, BAND, BODY };
})();
