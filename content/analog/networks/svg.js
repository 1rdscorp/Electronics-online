/* Network analysis — builders for theme-aware inline SVG circuit figures (lessons and practice).
 * Both draw with EL.dcFigs (content/analog/dc/figs.js, which loads first), so the figures of the two folders
 * look alike: same line weights, label sizes and subscripts. Every color is a CSS variable.
 *
 * EL.netSvg.start(width, height, ariaLabel) -> builder (used by the practice sets)
 *   b.wire(points, o)            polyline; o: {c, w, dash}
 *   b.res(x1, y1, x2, y2, o)     zig-zag resistor centered between the two points, with leads; o: {c, len}
 *   b.bat(x1, y1, x2, y2, o)     cell; the long (+) plate faces (x1, y1); o: {c, plus, plusSide: 1 puts the + on the other side}
 *   b.isrc(x1, y1, x2, y2, o)    current source; the arrow points from (x1, y1) toward (x2, y2)
 *   b.meter(x, y, letter, o)     round meter symbol
 *   b.dot(x, y), b.term(x, y)    junction dot, open terminal
 *   b.gnd(x, y)                  ground symbol hanging below (x, y)
 *   b.text(x, y, s, o)           text; "_{..}" or "_x" makes a subscript; o: {a, b, sz, c, mono, it}
 *   b.arrow(x1, y1, x2, y2, o)   arrow with a filled head at (x2, y2)
 *   b.box(x, y, w, h, o)         rounded rectangle; o: {c, fill, dash, r, w}
 *   b.raw(s)                     raw SVG
 *   b.svg(width)                 the finished <svg> string (width attribute optional)
 *   … and everything else an EL.dcFigs builder has (flow, loop, panel, plot, fuse, opamp).
 *
 * EL.netSvg.fig(width, height, ariaLabel) -> the same builder with the helpers the lesson figures share
 * (b.svg() then always carries the natural width):
 *   b.rl(x1, y1, x2, y2, name, value, o)   resistor with its name (bold) and value (muted); o.lab: 'split' (name
 *                                          above, value below: default for a horizontal part), 'up', 'down', 'line'
 *                                          (name and value on one line above), 'right' (default for a vertical
 *                                          part), 'left', or o.at: [x, y, anchor] for a slanted part; o: {c, len, w}
 *   b.lab2(x, y, name, value, o)           the two-line label alone; o: {a, c, vc}
 *   b.cell(x, yTop, yBot, name, value, o)  vertical cell with its leads, + on top; o: {lab: 'left'|'right'|'none', rev, c, wt, wb}
 *   b.isv(x, yTop, yBot, name, value, o)   vertical current source with its leads, arrow up; o: {down, lab, c}
 *   b.tag(x, y, s, o)                      value in a small rounded tag (a node voltage); o: {c, sz}
 *   b.cur(x, y, dir, s, o)                 current marker on a wire, dir 'r' 'l' 'u' 'd', with a label; o: {c, at, dx, dy}
 *   b.cross(x, y, o)                       a cross (an open, a removed part); o: {c, r}
 *   b.step(x, y, n, o)                     numbered badge for strips of stages
 *   b.note(x, y, lines, o)                 lines of small text; o: {a, c, sz, b, lh}
 *   b.tw(s, size, bold)                    estimated width of a label in px
 */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.dcFigs;
  const C = F.C;

  /* The practice-set builder: an EL.dcFigs builder whose svg() leaves the width out unless one is given. */
  function start(W, H, aria) {
    const b = F.start(W, H, aria);
    const full = b.svg;
    b.svg = (width) => (width ? full(width) : full().replace(' width="' + W + '"', ''));
    return b;
  }

  /* The lesson-figure builder. */
  function fig(W, H, aria) {
    const b = F.start(W, H, aria);
    const NAME = 14.5;
    const VAL = 13;
    b.tw = (s, sz, bold) => {
      let w = 0;
      String(s).replace(/([^_]+)|_\{([^}]*)\}|_(.)/g, (m, a, s1, s2) => {
        w += a ? a.length * sz * (bold ? 0.6 : 0.55) : (s1 || s2).length * Math.max(sz * 0.78, Math.min(sz, 11.5)) * (bold ? 0.7 : 0.62);
        return m;
      });
      return w;
    };
    b.lab2 = (x, y, name, val, q) => {
      q = q || {};
      const a = q.a || 'l';
      if (name && val) {
        b.text(x, y - 3, name, { a, b: 1, sz: NAME, c: q.c });
        b.text(x, y + 14, val, { a, sz: VAL, c: q.vc || C.muted });
      } else if (name) b.text(x, y + 5, name, { a, b: 1, sz: NAME, c: q.c });
      else if (val) b.text(x, y + 5, val, { a, sz: VAL, c: q.vc || C.muted });
    };
    b.rl = (x1, y1, x2, y2, name, val, q) => {
      q = q || {};
      b.res(x1, y1, x2, y2, { c: q.c, len: q.len, w: q.w || 2.2, dash: q.dash });
      const xm = (x1 + x2) / 2;
      const ym = (y1 + y2) / 2;
      const hor = Math.abs(y2 - y1) < 0.5;
      const lab = q.lab || (hor ? 'split' : 'right');
      const o = { c: q.c, vc: q.vc };
      if (lab === 'none') return;
      if (q.at) b.lab2(q.at[0], q.at[1], name, val, Object.assign({ a: q.at[2] || 'l' }, o));
      else if (lab === 'split') {
        if (name) b.text(xm, ym - 15, name, { b: 1, sz: NAME, c: q.c });
        if (val) b.text(xm, ym + 26, val, { sz: VAL, c: q.vc || C.muted });
      } else if (lab === 'up') b.lab2(xm, ym - (name && val ? 30 : 20), name, val, Object.assign({ a: 'm' }, o));
      else if (lab === 'down') b.lab2(xm, ym + (name && val ? 30 : 22), name, val, Object.assign({ a: 'm' }, o));
      else if (lab === 'line') {
        const wn = b.tw(name, NAME, 1);
        const tot = wn + 8 + b.tw(val, VAL);
        b.text(xm - tot / 2, ym - 15, name, { a: 'l', b: 1, sz: NAME, c: q.c });
        b.text(xm - tot / 2 + wn + 8, ym - 15, val, { a: 'l', sz: VAL, c: q.vc || C.muted });
      } else if (lab === 'left') b.lab2(xm - 16, ym, name, val, Object.assign({ a: 'r' }, o));
      else b.lab2(xm + 16, ym, name, val, Object.assign({ a: 'l' }, o));
    };
    b.cell = (x, yT, yB, name, val, q) => {
      q = q || {};
      const ym = (yT + yB) / 2;
      const lab = q.lab || 'left';
      b.line(x, yT, x, ym - 22, { c: q.wt || q.c });
      b.line(x, ym + 22, x, yB, { c: q.wb || q.c });
      const plusRight = lab === 'right' ? 1 : -1; // the + goes on the side away from the label
      if (q.rev) b.bat(x, ym + 22, x, ym - 22, { c: q.c, plusSide: -plusRight });
      else b.bat(x, ym - 22, x, ym + 22, { c: q.c, plusSide: plusRight });
      if (lab !== 'none') b.lab2(x + (lab === 'right' ? 22 : -22), ym, name, val, { a: lab === 'right' ? 'l' : 'r', c: q.c });
    };
    b.isv = (x, yT, yB, name, val, q) => {
      q = q || {};
      const ym = (yT + yB) / 2;
      const lab = q.lab || 'left';
      if (q.down) b.isrc(x, yT, x, yB, { c: q.c, r: 15 });
      else b.isrc(x, yB, x, yT, { c: q.c, r: 15 });
      if (lab !== 'none') b.lab2(x + (lab === 'right' ? 24 : -24), ym, name, val, { a: lab === 'right' ? 'l' : 'r', c: q.c });
    };
    b.tag = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 12.5;
      const w = b.tw(s, sz, 1) + 16;
      b.box(x - w / 2, y - 11, w, 22, { r: 11, c: q.c || C.field, fill: C.bg, w: 1.5 });
      b.text(x, y + 4.5, s, { b: 1, sz, c: q.c || C.field });
      return w;
    };
    b.cur = (x, y, dir, s, q) => {
      q = q || {};
      const d = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] }[dir];
      const c = q.c || C.analog;
      b.flow(x, y, d[0], d[1], c);
      if (!s) return;
      const at = q.at || (d[1] ? 'right' : 'above');
      const dx = q.dx || 0;
      const dy = q.dy || 0;
      if (at === 'above') b.text(x + dx, y - 11 + dy, s, { b: 1, sz: 12.5, c });
      else if (at === 'below') b.text(x + dx, y + 21 + dy, s, { b: 1, sz: 12.5, c });
      else if (at === 'left') b.text(x - 12 + dx, y + 4 + dy, s, { a: 'r', b: 1, sz: 12.5, c });
      else b.text(x + 12 + dx, y + 4 + dy, s, { a: 'l', b: 1, sz: 12.5, c });
    };
    b.cross = (x, y, q) => {
      q = q || {};
      const r = q.r || 7;
      b.line(x - r, y - r, x + r, y + r, { c: q.c || C.bad, w: 2.6 });
      b.line(x - r, y + r, x + r, y - r, { c: q.c || C.bad, w: 2.6 });
    };
    b.step = (x, y, n, q) => {
      q = q || {};
      b.raw('<circle cx="' + x + '" cy="' + y + '" r="11" style="fill:' + (q.c || C.accent) + '"/>');
      b.text(x, y + 4.5, String(n), { b: 1, sz: 13, c: C.bg });
    };
    b.note = (x, y, lines, q) => {
      q = q || {};
      [].concat(lines).forEach((s, k) => b.text(x, y + k * (q.lh || 17), s, { a: q.a || 'l', sz: q.sz || 12.5, c: q.c || C.muted, b: q.b }));
    };
    return b;
  }

  EL.netSvg = { start, fig, C };
})();
