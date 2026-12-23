/* Magnetism & Electromagnetism — helpers shared by the sims in this folder (EL.magKit).
 * Colors are always read from EL.theme() at draw time, so light/dark switching works.
 *   color:   alpha, mix
 *   drawing:  tag, panel, dotOut, crossIn, barMagnet, compass, arrowAlong, galvo, dmm, curvedArrow
 *   fields:   traceLine (RK2 field-line tracer)
 *   machine:  machineGeo + machine (an oblique 3-D view of a loop turning between two poles, with
 *             a split-ring commutator or slip rings) and endView (the same loop seen end-on)
 *   math:    C (complex numbers for the transformer model)
 *   figures: svg (string builders for inline SVG); the figure builder K.fig is in figs.js
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = (EL.magKit = {});
  const TAU = Math.PI * 2;
  K.TAU = TAU;
  const theme = () => EL.theme();

  /* ------------------------------------------------------------ math */
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.smooth = (t) => {
    t = K.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ------------------------------------------------------------ color */
  const cache = {};
  function parse(c) {
    if (cache[c]) return cache[c];
    let r = 128, gg = 128, b = 128;
    const s = String(c || '').trim();
    let m;
    if ((m = s.match(/^#([0-9a-f]{3,8})$/i))) {
      let hx = m[1];
      if (hx.length === 3 || hx.length === 4) hx = hx.split('').map((x) => x + x).join('');
      r = parseInt(hx.slice(0, 2), 16);
      gg = parseInt(hx.slice(2, 4), 16);
      b = parseInt(hx.slice(4, 6), 16);
    } else if ((m = s.match(/^rgba?\(([^)]+)\)$/i))) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      r = p[0];
      gg = p[1];
      b = p[2];
    }
    return (cache[c] = [r, gg, b]);
  }
  K.alpha = (c, a) => {
    const p = parse(c);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + K.clamp(a, 0, 1) + ')';
  };
  K.mix = (c1, c2, t) => {
    const A = parse(c1);
    const B = parse(c2);
    const f = (i) => Math.round(A[i] + (B[i] - A[i]) * t);
    return 'rgb(' + f(0) + ',' + f(1) + ',' + f(2) + ')';
  };

  /* ------------------------------------------------------------ text */
  /** Label with a translucent background so it stays readable over drawings. */
  K.tag = function (g, text, x, y, o) {
    const T = theme();
    return D.label(g, text, x, y, Object.assign({ size: 11.5, bg: K.alpha(T.simBg, 0.86), pad: 2 }, o || {}));
  };
  K.textW = function (g, text, size, bold) {
    const T = theme();
    g.save();
    g.font = (bold ? '600 ' : '') + (size || 12) + 'px ' + T.font;
    const w = g.measureText(String(text)).width;
    g.restore();
    return w;
  };

  /** Rounded panel; o: {title, fill, r} */
  K.panel = function (g, x, y, w, h, o) {
    o = o || {};
    const T = theme();
    g.save();
    D.roundRect(g, x, y, w, h, o.r || 10);
    g.fillStyle = o.fill || K.alpha(T.panel, T.dark ? 0.55 : 0.7);
    g.fill();
    g.strokeStyle = T.line;
    g.lineWidth = 1;
    g.stroke();
    g.restore();
    if (o.title) D.label(g, o.title, x + 10, y + 13, { size: 11, bold: true, color: T.muted });
  };

  /* ------------------------------------------------------------ symbols */
  /** Current or field pointing out of the page (toward you): a circle with a dot. */
  K.dotOut = function (g, x, y, r, col, fill) {
    const T = theme();
    g.save();
    g.fillStyle = fill || T.simBg;
    g.strokeStyle = col || T.ink;
    g.lineWidth = Math.max(1.4, r * 0.18);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = col || T.ink;
    g.beginPath();
    g.arc(x, y, Math.max(1.6, r * 0.28), 0, TAU);
    g.fill();
    g.restore();
  };
  /** Current or field pointing into the page (away from you): a circle with a cross. */
  K.crossIn = function (g, x, y, r, col, fill) {
    const T = theme();
    g.save();
    g.fillStyle = fill || T.simBg;
    g.strokeStyle = col || T.ink;
    g.lineWidth = Math.max(1.4, r * 0.18);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.stroke();
    const k = r * 0.55;
    g.beginPath();
    g.moveTo(x - k, y - k);
    g.lineTo(x + k, y + k);
    g.moveTo(x + k, y - k);
    g.lineTo(x - k, y + k);
    g.stroke();
    g.restore();
  };

  /**
   * Bar magnet centered on (cx, cy), length len, width wid, pointing from S to N along angle ang (rad).
   * o: {alpha, labels (default true), glow}
   */
  K.barMagnet = function (g, cx, cy, len, wid, ang, o) {
    o = o || {};
    const T = theme();
    g.save();
    g.translate(cx, cy);
    g.rotate(ang);
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.glow) {
      g.shadowColor = T.accent;
      g.shadowBlur = 14;
    }
    const nCol = K.mix(T.pos, T.simBg, T.dark ? 0.12 : 0.05);
    const sCol = K.mix(T.neg, T.simBg, T.dark ? 0.12 : 0.05);
    D.roundRect(g, -len / 2, -wid / 2, len, wid, Math.min(5, wid * 0.2));
    g.save();
    g.clip();
    g.fillStyle = sCol;
    g.fillRect(-len / 2, -wid / 2, len / 2, wid);
    g.fillStyle = nCol;
    g.fillRect(0, -wid / 2, len / 2, wid);
    // a soft highlight so it reads as a solid block
    const gr = g.createLinearGradient(0, -wid / 2, 0, wid / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.28)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = gr;
    g.fillRect(-len / 2, -wid / 2, len, wid);
    g.restore();
    g.shadowBlur = 0;
    g.strokeStyle = K.alpha(T.ink, 0.55);
    g.lineWidth = 1.2;
    D.roundRect(g, -len / 2, -wid / 2, len, wid, Math.min(5, wid * 0.2));
    g.stroke();
    if (o.labels !== false && wid >= 12) {
      const fs = Math.min(16, wid * 0.62);
      g.fillStyle = '#ffffff';
      g.font = '700 ' + fs + 'px ' + T.font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      // keep the letters upright whatever the magnet's angle
      [[len / 4, 'N'], [-len / 4, 'S']].forEach(([px, s]) => {
        g.save();
        g.translate(px, 0);
        g.rotate(-ang);
        g.fillText(s, 0, 1);
        g.restore();
      });
    }
    g.restore();
  };

  /** Compass: a ring with a needle whose red (north-seeking) end points along ang (rad). */
  K.compass = function (g, x, y, r, ang, o) {
    o = o || {};
    const T = theme();
    g.save();
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (!o.bare) {
      g.fillStyle = K.alpha(T.panel, 0.92);
      g.strokeStyle = o.ring || T.muted;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
      g.stroke();
    }
    g.translate(x, y);
    g.rotate(ang);
    const L = r * (o.bare ? 1 : 0.8);
    const w = Math.max(2.2, r * 0.22);
    g.fillStyle = T.pos;
    g.beginPath();
    g.moveTo(L, 0);
    g.lineTo(0, -w);
    g.lineTo(0, w);
    g.closePath();
    g.fill();
    g.fillStyle = T.dark ? '#cfd6e4' : '#7b8496';
    g.beginPath();
    g.moveTo(-L, 0);
    g.lineTo(0, -w);
    g.lineTo(0, w);
    g.closePath();
    g.fill();
    if (!o.bare) {
      g.fillStyle = T.ink;
      g.beginPath();
      g.arc(0, 0, Math.max(1.5, r * 0.1), 0, TAU);
      g.fill();
    }
    g.restore();
  };

  /** Arrowhead part-way along a polyline (frac 0..1); dir −1 points backward. */
  K.arrowAlong = function (g, pts, frac, col, size, dir) {
    const L = D.pathLength(pts);
    if (L < 8) return;
    const d = K.clamp(frac, 0, 1) * L;
    const a = D.pointAt(pts, Math.max(0, d - 3));
    const b = D.pointAt(pts, Math.min(L, d + 3));
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (dir < 0) ang += Math.PI;
    const s = size || 7;
    const [x, y] = D.pointAt(pts, d);
    g.save();
    g.fillStyle = col;
    g.translate(x, y);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(s * 0.7, 0);
    g.lineTo(-s * 0.55, -s * 0.5);
    g.lineTo(-s * 0.55, s * 0.5);
    g.closePath();
    g.fill();
    g.restore();
  };

  /** Curved arrow (arc) from angle a0 to a1 around (cx, cy). */
  K.curvedArrow = function (g, cx, cy, r, a0, a1, col, width) {
    g.save();
    g.strokeStyle = col;
    g.fillStyle = col;
    g.lineWidth = width || 2;
    g.beginPath();
    g.arc(cx, cy, r, a0, a1, a1 < a0);
    g.stroke();
    const ex = cx + r * Math.cos(a1);
    const ey = cy + r * Math.sin(a1);
    const tang = a1 + (a1 < a0 ? -Math.PI / 2 : Math.PI / 2);
    const s = 7 + (width || 2);
    g.translate(ex, ey);
    g.rotate(tang);
    g.beginPath();
    g.moveTo(s * 0.6, 0);
    g.lineTo(-s * 0.5, -s * 0.5);
    g.lineTo(-s * 0.5, s * 0.5);
    g.closePath();
    g.fill();
    g.restore();
  };

  /**
   * Center-zero galvanometer. frac −1..+1 is the needle position (clipped; beyond ±1 shows off-scale).
   * o: {title, scale (text at the ends, e.g. '100 mV'), color}
   */
  K.galvo = function (g, cx, cy, r, frac, o) {
    o = o || {};
    const T = theme();
    const a0 = -Math.PI / 2 - 0.95;
    const a1 = -Math.PI / 2 + 0.95;
    g.save();
    // body
    D.roundRect(g, cx - r * 1.18, cy - r * 1.18, r * 2.36, r * 1.62, 10);
    g.fillStyle = K.alpha(T.panel, 0.95);
    g.fill();
    g.strokeStyle = T.line;
    g.lineWidth = 1.2;
    g.stroke();
    // scale arc and ticks
    g.strokeStyle = T.muted;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(cx, cy, r, a0, a1);
    g.stroke();
    for (let k = -5; k <= 5; k++) {
      const a = -Math.PI / 2 + (k / 5) * 0.95;
      const l = k === 0 ? 10 : k % 5 === 0 ? 8 : 5;
      g.lineWidth = k === 0 ? 2 : 1.2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.lineTo(cx + Math.cos(a) * (r - l), cy + Math.sin(a) * (r - l));
      g.stroke();
    }
    g.restore();
    D.label(g, '0', cx, cy - r - 9, { align: 'center', size: 10, color: T.muted, mono: true });
    if (o.scale) {
      D.label(g, '−' + o.scale, cx - r * 0.98, cy - r * 0.38, { align: 'center', size: 9.5, color: T.muted, mono: true });
      D.label(g, '+' + o.scale, cx + r * 0.98, cy - r * 0.38, { align: 'center', size: 9.5, color: T.muted, mono: true });
    }
    if (o.title) D.label(g, o.title, cx, cy + r * 0.3, { align: 'center', size: 11, bold: true, color: T.ink });
    // needle
    const f = K.clamp(frac, -1.08, 1.08);
    const a = -Math.PI / 2 + f * 0.95;
    g.save();
    g.strokeStyle = o.color || T.bad;
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    g.stroke();
    g.fillStyle = T.ink;
    g.beginPath();
    g.arc(cx, cy, 4, 0, TAU);
    g.fill();
    g.restore();
    if (Math.abs(frac) > 1.04) K.tag(g, 'off scale', cx, cy - r * 0.45, { align: 'center', size: 10, bold: true, color: T.bad });
  };

  /** Small digital meter box: a caption on top and a reading. */
  K.dmm = function (g, x, y, w, h, caption, text, o) {
    o = o || {};
    const T = theme();
    g.save();
    D.roundRect(g, x, y, w, h, 7);
    g.fillStyle = K.alpha(T.panel, 0.96);
    g.fill();
    g.strokeStyle = o.border || T.line;
    g.lineWidth = o.border ? 1.8 : 1;
    g.stroke();
    g.restore();
    const lh = Math.min(h * 0.55, 22);
    D.lcd(g, x + 4, y + h - lh - 4, w - 8, lh, text, { size: Math.min(14, lh * 0.66) });
    D.label(g, caption, x + 7, y + (h - lh - 4) / 2 + 1, { size: o.capSize || 10.5, bold: true, color: o.capColor || T.muted });
  };

  /* ------------------------------------------------------------ field lines */
  /**
   * Follow the field from (x0, y0). fieldFn(x, y) -> [bx, by] or null (stop: inside a sink).
   * o: {dir (+1 along B, −1 against), step, maxSteps, bounds:{x,y,w,h}, stop(x,y) -> bool}
   */
  K.traceLine = function (fieldFn, x0, y0, o) {
    o = o || {};
    const dir = o.dir || 1;
    const h = o.step || 4;
    const max = o.maxSteps || 700;
    const b = o.bounds;
    const pts = [[x0, y0]];
    let x = x0;
    let y = y0;
    for (let i = 0; i < max; i++) {
      const f1 = fieldFn(x, y);
      if (!f1) break;
      const m1 = Math.hypot(f1[0], f1[1]);
      if (m1 < 1e-12) break;
      const xm = x + (dir * h * 0.5 * f1[0]) / m1;
      const ym = y + (dir * h * 0.5 * f1[1]) / m1;
      const f2 = fieldFn(xm, ym);
      if (!f2) break;
      const m2 = Math.hypot(f2[0], f2[1]);
      if (m2 < 1e-12) break;
      x += (dir * h * f2[0]) / m2;
      y += (dir * h * f2[1]) / m2;
      pts.push([x, y]);
      if (b && (x < b.x - 30 || x > b.x + b.w + 30 || y < b.y - 30 || y > b.y + b.h + 30)) break;
      if (o.stop && o.stop(x, y)) break;
    }
    return pts;
  };

  /** Stroke a polyline. */
  K.poly = function (g, pts, col, width, dash) {
    if (pts.length < 2) return;
    g.save();
    g.strokeStyle = col;
    g.lineWidth = width || 1.6;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  };

  /** Dashed line. */
  K.dashed = function (g, x1, y1, x2, y2, color, dash, width) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = width || 1.2;
    g.setLineDash(dash || [4, 4]);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.restore();
  };

  /* ------------------------------------------------------------ strip chart */
  /**
   * A small time/angle chart. r: {x,y,w,h}; o: {x:[a,b], y:[a,b], series:[{pts:[[x,y]], color, width, dash}],
   *   title, yLabel, xLabel, fmtX, fmtY, ticksX, ticksY, zeroLine}
   * Returns the {X, Y} mapping.
   */
  K.chart = function (g, r, o) {
    const T = theme();
    K.panel(g, r.x, r.y, r.w, r.h);
    const pad = { l: o.padL || 50, r: o.padR || 26, t: o.title ? 26 : 12, b: 24 };
    const pa = { x: r.x + pad.l, y: r.y + pad.t, w: r.w - pad.l - pad.r, h: r.h - pad.t - pad.b };
    const map = D.axes(g, pa, {
      x: o.x, y: o.y, ticksX: o.ticksX || 4, ticksY: o.ticksY || 2,
      fmtX: o.fmtX, fmtY: o.fmtY, tickLabels: o.tickLabels,
    });
    if (o.title) D.label(g, o.title, r.x + 10, r.y + 13, { size: 11, bold: true, color: o.titleColor || T.muted });
    if (o.xLabel) D.label(g, o.xLabel, r.x + r.w - 12, r.y + 13, { align: 'right', size: 10.5, color: T.muted });
    g.save();
    g.beginPath();
    g.rect(pa.x - 1, pa.y - 3, pa.w + 2, pa.h + 6);
    g.clip();
    (o.series || []).forEach((s) => {
      if (!s.pts || s.pts.length < 2) return;
      g.save();
      g.strokeStyle = s.color;
      g.lineWidth = s.width || 2.2;
      g.lineJoin = 'round';
      if (s.dash) g.setLineDash(s.dash);
      g.beginPath();
      s.pts.forEach((p, i) => (i ? g.lineTo(map.X(p[0]), map.Y(p[1])) : g.moveTo(map.X(p[0]), map.Y(p[1]))));
      g.stroke();
      g.restore();
    });
    g.restore();
    map.area = pa;
    return map;
  };

  /* ------------------------------------------------------------ complex numbers */
  K.C = {
    of: (re, im) => ({ re, im: im || 0 }),
    add: (a, b) => ({ re: a.re + b.re, im: a.im + b.im }),
    sub: (a, b) => ({ re: a.re - b.re, im: a.im - b.im }),
    mul: (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }),
    div: (a, b) => {
      const d = b.re * b.re + b.im * b.im || 1e-300;
      return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
    },
    abs: (a) => Math.hypot(a.re, a.im),
    arg: (a) => Math.atan2(a.im, a.re),
    scale: (a, k) => ({ re: a.re * k, im: a.im * k }),
    /** a ∥ b */
    par: (a, b) => K.C.div(K.C.mul(a, b), K.C.add(a, b)),
  };

  /* ------------------------------------------------------------ rotating machine */
  /**
   * Geometry of the oblique 3-D machine view fitted into box {x,y,w,h}.
   * Coordinates: x right, y up, z toward the viewer. The axle runs along z.
   */
  K.machineGeo = function (box, o) {
    o = o || {};
    const s = Math.min(box.w / 430, box.h / 300);
    const r = 58 * s; // loop radius
    const Lh = 78 * s; // half-length of the loop's long sides
    const gap = 16 * s;
    const pw = 34 * s; // pole thickness (x)
    const ph = 78 * s; // pole half-height (y)
    const kz = 0.5;
    const za = (34 * Math.PI) / 180;
    const cz = Math.cos(za) * kz;
    const sz = Math.sin(za) * kz;
    // center so that the whole drawing (front end lower-left, back upper-right) fits
    const cx = box.x + box.w * 0.53;
    const cy = box.y + box.h * 0.43;
    const P = (x, y, z) => [cx + x - z * cz, cy - y + z * sz];
    return {
      s, r, Lh, gap, pw, ph, P, cx, cy,
      rc: 15 * s, // commutator / slip-ring radius
      zc0: Lh + 26 * s, // commutator from…
      zc1: Lh + 52 * s, // …to
      zs1: Lh + 30 * s, // slip ring 1
      zs2: Lh + 56 * s, // slip ring 2
      sliprings: !!o.sliprings,
    };
  };

  function poly3(g, P, pts, fill, stroke, lw) {
    g.beginPath();
    pts.forEach((p, i) => {
      const q = P(p[0], p[1], p[2]);
      i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
    });
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw || 1;
      g.stroke();
    }
  }

  /** A box (pole piece) from x0..x1, y0..y1, z0..z1: front, top and right faces. */
  function box3(g, P, x0, x1, y0, y1, z0, z1, col, T) {
    const edge = K.alpha(T.ink, 0.35);
    poly3(g, P, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], K.mix(col, '#ffffff', 0.25), edge); // top
    poly3(g, P, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], K.mix(col, '#000000', 0.18), edge); // right
    poly3(g, P, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], col, edge); // front
  }

  /**
   * Draw the machine. st: {
   *   alpha        angle of conductor 1 (rad, from +x toward +y)
   *   sliprings    true → two slip rings, false → split-ring commutator
   *   I            current entering at brush/terminal A (sign gives direction; magnitude 0..1 for intensity)
   *   phase        flow animation phase (px)
   *   B            field strength 0..1 (line intensity)
   *   force        show force arrows (motor)  — scaled by |I|
   *   velocity     show velocity arrows (generator)
   *   omegaSign    rotation direction (+1 counter-clockwise seen from the front)
   * }
   * Returns {termA, termB} — screen points where the external circuit attaches, and info about contacts.
   */
  K.machine = function (g, G, st) {
    const T = theme();
    const { P, r, Lh, gap, pw, ph, rc } = G;
    const ca = Math.cos(st.alpha);
    const sa = Math.sin(st.alpha);
    const p1 = [r * ca, r * sa];
    const p2 = [-r * ca, -r * sa];
    const zb = -Lh - 18 * G.s;
    const zf = Lh + 12 * G.s;
    const xIn = r + gap;
    const Bk = st.B == null ? 1 : st.B;

    // ---- pole pieces (behind everything else)
    box3(g, P, -xIn - pw, -xIn, -ph, ph, zb, zf, K.mix(T.pos, T.simBg, T.dark ? 0.2 : 0.1), T);
    box3(g, P, xIn, xIn + pw, -ph, ph, zb, zf, K.mix(T.neg, T.simBg, T.dark ? 0.2 : 0.1), T);
    const nf = P(-xIn - pw / 2, 0, zf);
    const sf = P(xIn + pw / 2, 0, zf);
    D.label(g, 'N', nf[0], nf[1], { align: 'center', bold: true, size: Math.max(14, 22 * G.s), color: '#ffffff' });
    D.label(g, 'S', sf[0], sf[1], { align: 'center', bold: true, size: Math.max(14, 22 * G.s), color: '#ffffff' });

    // ---- field lines N → S
    if (Bk > 0.02) {
      const fc = K.alpha(T.field, 0.22 + 0.5 * Bk);
      [-0.66, 0, 0.66].forEach((yz) => {
        [-0.55, 0.3].forEach((zz) => {
          const y = yz * ph * 0.85;
          const z = zz * Lh;
          const a = P(-xIn, y, z);
          const b = P(xIn, y, z);
          K.poly(g, [a, b], fc, 1.4, [5, 4]);
          K.arrowAlong(g, [a, b], 0.5, fc, 7);
        });
      });
    }

    // ---- axle
    const axB = P(0, 0, -Lh - 30 * G.s);
    const axF = P(0, 0, (G.sliprings ? G.zs2 : G.zc1) + 16 * G.s);
    K.poly(g, [axB, axF], T.metal, Math.max(3, 5 * G.s));

    // ---- contact logic: which conductor is joined to which terminal?
    // commutator: brush B sits at +x, brush A at −x; segment 1 is centered on conductor 1.
    // slip rings: ring 1 (nearer the loop) is joined to conductor 1, ring 2 to conductor 2.
    let aIsC1;
    if (G.sliprings) aIsC1 = false; // terminal A is fed by ring 2 (conductor 2)
    else aIsC1 = ca < 0; // conductor 1 on the left → touching brush A
    const I = st.I || 0;
    // current direction along conductor 1, front → back is −z
    // current enters at A and goes into the conductor joined to A, front→back.
    const c1FrontToBack = aIsC1 ? I > 0 : I < 0;
    const i1z = I === 0 ? 0 : c1FrontToBack ? -1 : 1; // z-direction of current in conductor 1
    const i2z = -i1z;

    // ---- the loop: back connector, long sides, front leads
    const cop = T.copper;
    const w = Math.max(3, 5.5 * G.s);
    const b1 = P(p1[0], p1[1], -Lh);
    const b2 = P(p2[0], p2[1], -Lh);
    const f1 = P(p1[0], p1[1], Lh);
    const f2 = P(p2[0], p2[1], Lh);
    // lead ends on the commutator / rings
    let l1, l2, l1b, l2b;
    if (G.sliprings) {
      l1 = P(0.5 * rc * ca, 0.5 * rc * sa, Lh + 8 * G.s);
      l1b = P(rc * ca, rc * sa, G.zs1);
      l2 = P(-0.5 * rc * ca, -0.5 * rc * sa, Lh + 8 * G.s);
      l2b = P(-0.85 * rc * ca, -0.85 * rc * sa, G.zs2);
    } else {
      l1 = P(0.6 * rc * ca, 0.6 * rc * sa, Lh + 10 * G.s);
      l1b = P(rc * ca, rc * sa, G.zc0);
      l2 = P(-0.6 * rc * ca, -0.6 * rc * sa, Lh + 10 * G.s);
      l2b = P(-rc * ca, -rc * sa, G.zc0);
    }
    const loopPath = [l1b, l1, f1, b1, b2, f2, l2, l2b];
    K.poly(g, loopPath, K.mix(cop, '#000000', 0.25), w + 2);
    K.poly(g, loopPath, cop, w);
    // highlight the two long (active) sides
    [[f1, b1], [f2, b2]].forEach(([a, b]) => K.poly(g, [a, b], K.mix(cop, '#ffffff', 0.25), w * 0.45));
    // conductor labels at the back end
    D.label(g, '1', b1[0] + 8, b1[1] - 8, { size: 11, bold: true, color: T.muted });
    D.label(g, '2', b2[0] + 8, b2[1] - 8, { size: 11, bold: true, color: T.muted });

    // ---- flow along the loop (direction: from the conductor-1 lead toward the conductor-2 lead when positive)
    if (Math.abs(I) > 0.01) {
      // the path above runs lead1 → c1 front → c1 back → c2 → lead2; current in c1 front→back means +dir.
      const dir = i1z < 0 ? 1 : -1;
      D.flow(g, loopPath, st.phase || 0, { spacing: 22, r: Math.max(2.6, 3.4 * G.s), dir });
    }

    // ---- commutator or slip rings and the brushes
    const brushCol = T.dark ? '#5b6577' : '#4a5263';
    let termA;
    let termB;
    const yT = G.P(0, -ph - 26 * G.s, 0)[1]; // y of the terminal row
    if (G.sliprings) {
      [[G.zs1, cop], [G.zs2, K.mix(cop, T.metal, 0.35)]].forEach(([z, col]) => {
        const a = P(0, 0, z - 5 * G.s);
        const b = P(0, 0, z + 5 * G.s);
        g.save();
        g.fillStyle = K.mix(col, '#000000', 0.2);
        g.beginPath();
        g.arc(a[0], a[1], rc, 0, TAU);
        g.fill();
        g.fillStyle = col;
        g.strokeStyle = K.alpha(T.ink, 0.4);
        g.lineWidth = 1;
        g.beginPath();
        g.arc(b[0], b[1], rc, 0, TAU);
        g.fill();
        g.stroke();
        g.fillStyle = T.simBg;
        g.beginPath();
        g.arc(b[0], b[1], rc * 0.35, 0, TAU);
        g.fill();
        g.restore();
      });
      // brushes underneath each ring
      const br = (z) => {
        const top = P(0, -rc, z);
        D.roundRect(g, top[0] - 6 * G.s - 2, top[1], 12 * G.s + 4, 14 * G.s + 4, 2);
        g.fillStyle = brushCol;
        g.fill();
        return [top[0], top[1] + 14 * G.s + 4];
      };
      // ring 2 is nearer the viewer (lower left): its brush feeds terminal A, ring 1's feeds B
      const bA = br(G.zs2);
      const bB = br(G.zs1);
      const dA = 22 * G.s + 4;
      const dB = 26 * G.s + 6;
      termA = [bA[0] - dA, yT];
      termB = [bB[0] + dB, yT];
      D.wire(g, [bA, [bA[0], bA[1] + 6], [termA[0], bA[1] + 6], termA], { width: 2.2 });
      D.wire(g, [bB, [bB[0], bB[1] + 2], [termB[0], bB[1] + 2], termB], { width: 2.2 });
    } else {
      const zm = (G.zc0 + G.zc1) / 2;
      const back = P(0, 0, G.zc0);
      const front = P(0, 0, G.zc1);
      // body: band between the two end circles
      g.save();
      g.fillStyle = K.mix(cop, '#000000', 0.25);
      g.beginPath();
      g.arc(back[0], back[1], rc, 0, TAU);
      g.fill();
      const nx = Math.sin(Math.atan2(front[1] - back[1], front[0] - back[0]));
      const ny = -Math.cos(Math.atan2(front[1] - back[1], front[0] - back[0]));
      g.beginPath();
      g.moveTo(back[0] + nx * rc, back[1] + ny * rc);
      g.lineTo(front[0] + nx * rc, front[1] + ny * rc);
      g.lineTo(front[0] - nx * rc, front[1] - ny * rc);
      g.lineTo(back[0] - nx * rc, back[1] - ny * rc);
      g.closePath();
      g.fill();
      // front face: two half-discs (segments 1 and 2), split along the neutral line of the loop
      const c1 = cop;
      const c2 = K.mix(cop, T.metal, 0.45);
      const gapA = st.alpha + Math.PI / 2;
      g.fillStyle = c1;
      g.beginPath();
      g.moveTo(front[0], front[1]);
      g.arc(front[0], front[1], rc, -gapA, -gapA + Math.PI, false);
      g.closePath();
      g.fill();
      g.fillStyle = c2;
      g.beginPath();
      g.moveTo(front[0], front[1]);
      g.arc(front[0], front[1], rc, -gapA + Math.PI, -gapA + TAU, false);
      g.closePath();
      g.fill();
      // gap line
      g.strokeStyle = T.simBg;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(front[0] + Math.cos(-gapA) * rc, front[1] + Math.sin(-gapA) * rc);
      g.lineTo(front[0] - Math.cos(-gapA) * rc, front[1] - Math.sin(-gapA) * rc);
      g.stroke();
      g.strokeStyle = K.alpha(T.ink, 0.4);
      g.lineWidth = 1;
      g.beginPath();
      g.arc(front[0], front[1], rc, 0, TAU);
      g.stroke();
      g.restore();
      // brushes at left (A) and right (B), pressing on the sides
      const bw = 13 * G.s + 3;
      const bh = 9 * G.s + 3;
      const pa = P(-rc, 0, zm);
      const pb = P(rc, 0, zm);
      g.save();
      g.fillStyle = brushCol;
      D.roundRect(g, pa[0] - bw, pa[1] - bh / 2, bw, bh, 2);
      g.fill();
      D.roundRect(g, pb[0], pb[1] - bh / 2, bw, bh, 2);
      g.fill();
      g.restore();
      termA = [pa[0] - bw - 6, yT];
      termB = [pb[0] + bw + 6, yT];
      D.wire(g, [[pa[0] - bw, pa[1]], [pa[0] - bw - 6, pa[1]], termA], { width: 2.2 });
      D.wire(g, [[pb[0] + bw, pb[1]], [pb[0] + bw + 6, pb[1]], termB], { width: 2.2 });
    }
    D.label(g, 'A', termA[0] - 9, termA[1] - 10, { align: 'center', bold: true, size: 11, color: T.muted });
    D.label(g, 'B', termB[0] + 9, termB[1] - 10, { align: 'center', bold: true, size: 11, color: T.muted });

    // ---- force arrows (motor action) at the middle of each long side
    const mid1 = P(p1[0], p1[1], 0);
    const mid2 = P(p2[0], p2[1], 0);
    if (st.force && Math.abs(I) > 0.01) {
      const L = (22 + 30 * Math.min(1, Math.abs(I))) * G.s + 6;
      [[mid1, i1z], [mid2, i2z]].forEach(([m, iz]) => {
        const up = iz > 0; // F = I z × B x = I y
        D.arrow(g, m[0], m[1], m[0], m[1] + (up ? -L : L), { color: T.warn, width: 3, head: 10 });
        K.tag(g, 'F', m[0] + 8, m[1] + (up ? -L : L) * 0.7, { size: 12, bold: true, color: T.warn });
      });
    }
    // ---- velocity arrows (generator action)
    if (st.velocity) {
      const om = st.omegaSign || 1;
      const L = 34 * G.s + 6;
      [[p1, mid1], [p2, mid2]].forEach(([p, m]) => {
        const vx = -p[1] / r * om;
        const vy = p[0] / r * om;
        D.arrow(g, m[0], m[1], m[0] + vx * L, m[1] - vy * L, { color: T.accent, width: 2.4, head: 9 });
      });
    }
    // current-direction marks on the long sides (front ends)
    if (Math.abs(I) > 0.01) {
      // small ⊙/⊗ would be ambiguous in 3-D; the moving chevrons already show the direction
    }
    return { termA, termB, aIsC1, i1z, mid1, mid2, f1, f2 };
  };

  /**
   * End-on view of the loop (looking from the front, along −z): N on the left, S on the right.
   * st: {alpha, i1z (current direction in conductor 1: −1 into the page, +1 out of it, 0 none),
   *      force (show F arrows), velocity, omegaSign, neutral (draw the neutral plane)}
   */
  K.endView = function (g, cx, cy, R, st) {
    const T = theme();
    const r = R * 0.62;
    // poles
    g.save();
    g.fillStyle = K.mix(T.pos, T.simBg, 0.15);
    D.roundRect(g, cx - R - 14, cy - R * 0.75, 14, R * 1.5, 3);
    g.fill();
    g.fillStyle = K.mix(T.neg, T.simBg, 0.15);
    D.roundRect(g, cx + R, cy - R * 0.75, 14, R * 1.5, 3);
    g.fill();
    g.restore();
    D.label(g, 'N', cx - R - 7, cy, { align: 'center', bold: true, size: 11, color: '#ffffff' });
    D.label(g, 'S', cx + R + 7, cy, { align: 'center', bold: true, size: 11, color: '#ffffff' });
    const fc = K.alpha(T.field, 0.45);
    [-0.5, 0, 0.5].forEach((k) => {
      const y = cy + k * R * 0.9;
      K.poly(g, [[cx - R, y], [cx + R, y]], fc, 1.2, [4, 3]);
      K.arrowAlong(g, [[cx - R, y], [cx + R, y]], k === 0 ? 0.2 : 0.5, fc, 6);
    });
    if (st.neutral) K.dashed(g, cx, cy - R * 0.92, cx, cy + R * 0.92, K.alpha(T.muted, 0.8), [3, 3], 1);
    // rotation circle
    g.save();
    g.strokeStyle = K.alpha(T.muted, 0.45);
    g.setLineDash([2, 3]);
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.stroke();
    g.restore();
    const x1 = cx + r * Math.cos(st.alpha);
    const y1 = cy - r * Math.sin(st.alpha);
    const x2 = cx - r * Math.cos(st.alpha);
    const y2 = cy + r * Math.sin(st.alpha);
    K.poly(g, [[x1, y1], [x2, y2]], K.alpha(T.copper, 0.7), 3);
    const cr = Math.max(6, R * 0.13);
    const sym = (x, y, iz) => {
      if (iz > 0) K.dotOut(g, x, y, cr, T.copper);
      else if (iz < 0) K.crossIn(g, x, y, cr, T.copper);
      else {
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.copper;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, cr, 0, TAU);
        g.fill();
        g.stroke();
        g.restore();
      }
    };
    sym(x1, y1, st.i1z || 0);
    sym(x2, y2, -(st.i1z || 0));
    D.label(g, '1', x1 + cr + 3, y1 - cr, { size: 9.5, bold: true, color: T.muted });
    D.label(g, '2', x2 + cr + 3, y2 - cr, { size: 9.5, bold: true, color: T.muted });
    if (st.force && st.i1z) {
      const L = R * 0.42;
      [[x1, y1, st.i1z], [x2, y2, -st.i1z]].forEach(([x, y, iz]) => {
        D.arrow(g, x, y + (iz > 0 ? -cr : cr), x, y + (iz > 0 ? -cr - L : cr + L), { color: T.warn, width: 2.4, head: 8 });
      });
    }
    if (st.velocity) {
      const L = R * 0.42;
      const om = st.omegaSign || 1;
      [[x1, y1, st.alpha], [x2, y2, st.alpha + Math.PI]].forEach(([x, y, a]) => {
        const vx = -Math.sin(a) * om;
        const vy = Math.cos(a) * om;
        D.arrow(g, x, y, x + vx * L, y - vy * L, { color: T.accent, width: 2, head: 7 });
      });
    }
  };
  /* ------------------------------------------------------------ SVG for lesson figures */
  /** Small string builders for theme-aware inline SVG (colors are CSS variables). The older lesson figures use
   *  these; new figures are drawn with K.fig (figs.js in this folder), which builds on EL.dcFigs. */
  const V = (n) => (String(n).startsWith('var(') || String(n).startsWith('#') || n === 'none' ? n : 'var(--c-' + String(n).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()) + ')');
  const num = (x) => Math.round(x * 10) / 10;
  K.svg = {
    open(w, h, label, width) {
      return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + (width || w) + '" role="img" aria-label="' + label + '">';
    },
    close: () => '</svg>',
    /** text: o {col, anchor, size, weight, italic, mono} */
    t(x, y, s, o) {
      o = o || {};
      return '<text x="' + num(x) + '" y="' + num(y) + '" text-anchor="' + (o.anchor || 'middle') + '" style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + (o.size || 13) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + V(o.col || 'ink') + '">' + s + '</text>';
    },
    line(x1, y1, x2, y2, o) {
      o = o || {};
      return '<line x1="' + num(x1) + '" y1="' + num(y1) + '" x2="' + num(x2) + '" y2="' + num(y2) + '" style="stroke:' + V(o.col || 'wire') + ';stroke-width:' + (o.w || 2.5) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linecap:round"/>';
    },
    path(d, o) {
      o = o || {};
      return '<path d="' + d + '" style="fill:' + V(o.fill || 'none') + ';stroke:' + V(o.col || 'wire') + ';stroke-width:' + (o.w == null ? 2.5 : o.w) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.op != null ? ';opacity:' + o.op : '') + ';stroke-linejoin:round;stroke-linecap:round"/>';
    },
    rect(x, y, w, h, o) {
      o = o || {};
      return '<rect x="' + num(x) + '" y="' + num(y) + '" width="' + num(w) + '" height="' + num(h) + '" rx="' + (o.rx || 0) + '" style="fill:' + V(o.fill || 'panel') + ';stroke:' + V(o.col || 'line') + ';stroke-width:' + (o.w == null ? 1 : o.w) + (o.op != null ? ';opacity:' + o.op : '') + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
    },
    circle(cx, cy, r, o) {
      o = o || {};
      return '<circle cx="' + num(cx) + '" cy="' + num(cy) + '" r="' + num(r) + '" style="fill:' + V(o.fill || 'none') + ';stroke:' + V(o.col || 'wire') + ';stroke-width:' + (o.w == null ? 2 : o.w) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.op != null ? ';opacity:' + o.op : '') + '"/>';
    },
    /** straight arrow with a filled head */
    arrow(x1, y1, x2, y2, o) {
      o = o || {};
      const hd = o.head || 9;
      const a = Math.atan2(y2 - y1, x2 - x1);
      const bx = x2 - Math.cos(a) * hd * 0.85;
      const by = y2 - Math.sin(a) * hd * 0.85;
      const p1 = [x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42)];
      const p2 = [x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42)];
      return K.svg.line(x1, y1, bx, by, o) +
        '<path d="M' + num(x2) + ' ' + num(y2) + ' L' + num(p1[0]) + ' ' + num(p1[1]) + ' L' + num(p2[0]) + ' ' + num(p2[1]) + ' z" style="fill:' + V(o.col || 'wire') + '"/>';
    },
    /** arrowhead only, at (x, y) pointing along angle a (radians, screen coordinates) */
    head(x, y, a, col, size) {
      const hd = size || 9;
      const p1 = [x - hd * Math.cos(a - 0.42), y - hd * Math.sin(a - 0.42)];
      const p2 = [x - hd * Math.cos(a + 0.42), y - hd * Math.sin(a + 0.42)];
      return '<path d="M' + num(x) + ' ' + num(y) + ' L' + num(p1[0]) + ' ' + num(p1[1]) + ' L' + num(p2[0]) + ' ' + num(p2[1]) + ' z" style="fill:' + V(col || 'wire') + '"/>';
    },
    /** current or field out of the page */
    dot(cx, cy, r, col) {
      return K.svg.circle(cx, cy, r, { col: col || 'ink', fill: 'simBg', w: 2 }) + '<circle cx="' + num(cx) + '" cy="' + num(cy) + '" r="' + num(r * 0.3) + '" style="fill:' + V(col || 'ink') + '"/>';
    },
    /** current or field into the page */
    cross(cx, cy, r, col) {
      const k = r * 0.55;
      return K.svg.circle(cx, cy, r, { col: col || 'ink', fill: 'simBg', w: 2 }) +
        K.svg.path('M' + num(cx - k) + ' ' + num(cy - k) + ' L' + num(cx + k) + ' ' + num(cy + k) + ' M' + num(cx + k) + ' ' + num(cy - k) + ' L' + num(cx - k) + ' ' + num(cy + k), { col: col || 'ink', w: 2 });
    },
    /** bar magnet, horizontal: N on the right unless o.flip */
    magnet(x, y, w, h, o) {
      o = o || {};
      const half = w / 2;
      const nL = o.flip;
      return '<rect x="' + num(x) + '" y="' + num(y) + '" width="' + num(half) + '" height="' + num(h) + '" style="fill:' + V(nL ? 'pos' : 'neg') + '"/>' +
        '<rect x="' + num(x + half) + '" y="' + num(y) + '" width="' + num(half) + '" height="' + num(h) + '" style="fill:' + V(nL ? 'neg' : 'pos') + '"/>' +
        K.svg.t(x + half / 2, y + h / 2 + 5, nL ? 'N' : 'S', { col: 'var(--c-bg)', size: 14, weight: 700 }) +
        K.svg.t(x + half * 1.5, y + h / 2 + 5, nL ? 'S' : 'N', { col: 'var(--c-bg)', size: 14, weight: 700 });
    },
    /** resistor zig-zag between two points on a horizontal or vertical line */
    resistor(x1, y1, x2, y2, o) {
      o = o || {};
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const b = Math.min(o.len || 44, L);
      const lead = (L - b) / 2;
      let d = 'M' + num(x1) + ' ' + num(y1) + ' L' + num(x1 + ux * lead) + ' ' + num(y1 + uy * lead);
      for (let k = 1; k <= 6; k++) {
        const f = lead + (b * (k - 0.5)) / 6;
        const s = k % 2 ? 7 : -7;
        d += ' L' + num(x1 + ux * f - uy * s) + ' ' + num(y1 + uy * f + ux * s);
      }
      d += ' L' + num(x2 - ux * lead) + ' ' + num(y2 - uy * lead) + ' L' + num(x2) + ' ' + num(y2);
      return K.svg.path(d, { col: o.col || 'wire', w: 2.5 });
    },
    /** coil (loops) drawn along a line */
    coil(x1, y1, x2, y2, n, o) {
      o = o || {};
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const w = L / n;
      const side = o.side || -1;
      let d = 'M' + num(x1) + ' ' + num(y1);
      for (let k = 0; k < n; k++) {
        const ex = x1 + ux * w * (k + 1);
        const ey = y1 + uy * w * (k + 1);
        d += ' A' + num(w / 2) + ' ' + num(w / 2) + ' 0 0 ' + (side < 0 ? 1 : 0) + ' ' + num(ex) + ' ' + num(ey);
      }
      return K.svg.path(d, { col: o.col || 'wire', w: o.w || 2.5 });
    },
  };
})();
