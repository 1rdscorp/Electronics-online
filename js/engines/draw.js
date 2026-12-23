/* Electronics Online — canvas drawing kit shared by all simulations.
 * All coordinates are CSS pixels. Colors default to the current theme (EL.theme()).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = (EL.draw = {});
  const T = () => EL.theme();

  D.roundRect = function (g, x, y, w, h, r = 6) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  D.grid = function (g, x, y, w, h, step = 20, color) {
    g.save();
    g.strokeStyle = color || T().grid;
    g.lineWidth = 1;
    g.beginPath();
    for (let gx = x; gx <= x + w + 0.5; gx += step) { g.moveTo(Math.round(gx) + 0.5, y); g.lineTo(Math.round(gx) + 0.5, y + h); }
    for (let gy = y; gy <= y + h + 0.5; gy += step) { g.moveTo(x, Math.round(gy) + 0.5); g.lineTo(x + w, Math.round(gy) + 0.5); }
    g.stroke();
    g.restore();
  };

  /**
   * Monospace text on a canvas without programming ligatures. Coding fonts such as JetBrains Mono draw
   * <=, =>, ->, !=, ==, //, {{ … as joined symbols, and a canvas cannot switch that off with CSS, so every
   * run of two or more ASCII punctuation characters is drawn one character at a time (a monospace font
   * puts each glyph exactly where the whole string would). Honors g.textAlign; returns the width.
   */
  const LIG_RUN = /[!-/:-@[-`{-~]{2,}/g;
  D.fillMono = function (g, text, x, y) {
    const s = String(text);
    LIG_RUN.lastIndex = 0;
    if (!LIG_RUN.test(s)) {
      g.fillText(s, x, y);
      return g.measureText(s).width;
    }
    const pieces = [];
    let last = 0;
    s.replace(LIG_RUN, (run, at) => {
      if (at > last) pieces.push(s.slice(last, at));
      for (const ch of run) pieces.push(ch);
      last = at + run.length;
      return run;
    });
    if (last < s.length) pieces.push(s.slice(last));
    const widths = pieces.map((p) => g.measureText(p).width);
    const total = widths.reduce((a, b) => a + b, 0);
    const align = g.textAlign;
    let xx = align === 'center' ? x - total / 2 : align === 'right' || align === 'end' ? x - total : x;
    g.textAlign = 'left';
    pieces.forEach((p, i) => {
      g.fillText(p, xx, y);
      xx += widths[i];
    });
    g.textAlign = align;
    return total;
  };

  /* ------------------------------------------------------ readable text colors
   * Trace and signal colors (yellow, cyan, pink, light green, the gray of a low level) are made for the dark
   * glass of a scope screen. As text on the paper of the light and sepia themes they are too faint, so D.label
   * writes such a color darker there, in the same hue: 4.5:1 against the theme's drawing background. The
   * label looks at what is under it first, so a text on something dark (a scope screen, a chip) keeps its
   * color. Lines, fills, translucent colors and the dark theme are left alone. */
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lumOf = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  let probe = null;
  const rgbCache = new Map();
  /** [r, g, b, alpha] of a CSS color, or null if it is not one. */
  function rgbOf(color) {
    if (rgbCache.has(color)) return rgbCache.get(color);
    let out = null;
    try {
      probe = probe || document.createElement('canvas').getContext('2d');
      probe.fillStyle = '#010203';
      probe.fillStyle = color;
      const c = probe.fillStyle;
      if (c[0] === '#' && (c !== '#010203' || /^#010203$/i.test(String(color).trim()))) out = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 1];
      else if (c[0] !== '#') {
        const m = c.match(/[\d.]+/g);
        if (m && m.length >= 3) out = [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]];
      }
    } catch (e) { out = null; }
    if (rgbCache.size > 500) rgbCache.clear();
    rgbCache.set(color, out);
    return out;
  }
  const inkCache = new Map();
  /** A color too faint to read on `paper` (under 3:1), darkened to 4.5:1 there: {color, was, now} with its
   *  luminance before and after. null for a color that reads well on the paper, or is translucent. */
  function darkened(color, paper) {
    const key = color + '|' + paper;
    if (inkCache.has(key)) return inkCache.get(key);
    const c = rgbOf(color), p = rgbOf(paper);
    let out = null;
    if (c && p && c[3] === 1) {
      const lp = lumOf(p), was = lumOf(c);
      if (lp > 0.5 && contrast(was, lp) < 3) {
        let k = 1, d = c;
        while (k > 0.05 && contrast(lumOf(d), lp) < 4.5) {
          k -= 0.02;
          d = [c[0] * k, c[1] * k, c[2] * k];
        }
        out = { color: 'rgb(' + d.slice(0, 3).map(Math.round).join(',') + ')', was, now: lumOf(d) };
      }
    }
    if (inkCache.size > 500) inkCache.clear();
    inkCache.set(key, out);
    return out;
  }
  /** Luminance of what the canvas shows where a text from (x0, y) to (x1, y) will go (the middle value along
   *  that line; clear canvas counts as `paper`), or null. Read from the canvas at most once every three seconds per place. */
  function lumUnder(g, x0, x1, y, paper) {
    const c = g.canvas;
    if (!c || !c.width || !c.height || typeof g.getTransform !== 'function' || typeof g.getImageData !== 'function') return null;
    const M = g.getTransform();
    const ax = M.a * x0 + M.c * y + M.e, ay = M.b * x0 + M.d * y + M.f, bx = M.a * x1 + M.c * y + M.e, by = M.b * x1 + M.d * y + M.f;
    let cache = c.__elUnder;
    if (!cache || cache.w !== c.width || cache.h !== c.height || cache.map.size > 300) cache = c.__elUnder = { w: c.width, h: c.height, map: new Map() };
    const key = Math.round((ax + bx) / 24) + ',' + Math.round((ay + by) / 24);
    const now = performance.now();
    const had = cache.map.get(key);
    if (had && now - had.t < 3000) return had.l;
    let l = null;
    try {
      // level text: the row through its middle; turned text: its middle point
      const level = Math.abs(ay - by) < 1;
      const xa = Math.max(0, Math.floor(level ? Math.min(ax, bx) : (ax + bx) / 2));
      const xb = Math.min(c.width, level ? Math.ceil(Math.max(ax, bx)) : xa + 1);
      const row = Math.floor((ay + by) / 2);
      const p = rgbOf(paper);
      if (p && xb > xa && row >= 0 && row < c.height) {
        const d = g.getImageData(xa, row, xb - xa, 1).data;
        const ls = [];
        for (let i = 0; i < d.length; i += 4) {
          const al = d[i + 3] / 255;
          ls.push(lumOf([d[i] * al + p[0] * (1 - al), d[i + 1] * al + p[1] * (1 - al), d[i + 2] * al + p[2] * (1 - al)]));
        }
        ls.sort((u, v) => u - v);
        l = ls[ls.length >> 1];
      }
    } catch (e) { l = null; }
    cache.map.set(key, { l, t: now });
    return l;
  }
  /** The color to write a text in: `color`, or its darker form where the text would be too faint (see above).
   *  bg: the label's own background, if it has one. */
  function inkFor(g, color, t, x0, x1, y, bg) {
    if (t.dark) return color;
    const d = darkened(color, t.simBg);
    if (!d) return color;
    const own = bg ? rgbOf(bg) : null;
    let under = own && own[3] === 1 ? lumOf(own) : lumUnder(g, x0, x1, y, t.simBg);
    // a see-through background of its own lies over what the canvas shows there
    if (own && own[3] < 1 && under != null) under = own[3] * lumOf(own) + (1 - own[3]) * under;
    return under != null && contrast(d.was, under) < 3 && contrast(d.now, under) >= 3 ? d.color : color;
  }

  /** For text a sim or kit draws itself: the color to write it in between (x0, y) and (x1, y), its middle
   *  line. The same rule as D.label: a pale color is darkened on the light and sepia themes unless the text
   *  stands on something dark. bg: the text's own background color, if it has one. */
  D.ink = (g, color, x0, x1, y, bg) => inkFor(g, color, T(), x0, x1, y, bg);

  /** Text with optional _{sub} and ^{sup} parts: label(g, "V_{CE} = 5 V", x, y, {size, color, align, baseline, bold, mono, raw, bg}).
   *  _x subscripts one character (write _{out} for more); ^{…} and ^ followed by digits (10^−4, 2^n needs ^{n}) raise.
   *  raw: true draws the text as it is (state_idle, a file name, 2^n). Mono text is drawn without ligatures.
   *  On the light and sepia themes a color too pale to read where the text stands is written darker. */
  D.label = function (g, text, x, y, o = {}) {
    const t = T();
    const size = o.size || 13;
    const fam = o.mono ? t.mono : t.font;
    const weight = o.bold ? '600 ' : '';
    const parts = []; // [text, kind] kind: 0 normal, 1 subscript, 2 superscript
    if (o.raw) parts.push([String(text), 0]);
    else String(text).replace(/_\{([^}]*)\}|_(.)|\^\{([^}]*)\}|\^([−-]?[0-9.]+)|([^_^]+|[_^])/g, (m, sb, sc, pb, pd, a) => {
      if (a != null) parts.push([a, 0]);
      else if (sb != null || sc != null) parts.push([sb != null ? sb : sc, 1]);
      else parts.push([pb != null ? pb : pd, 2]);
    });
    g.save();
    const widths = parts.map(([s, k]) => {
      g.font = weight + (k ? size * 0.72 : size) + 'px ' + fam;
      return g.measureText(s).width;
    });
    const total = widths.reduce((a, b) => a + b, 0);
    let sx = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
    const base = o.baseline || 'middle';
    let mid = base === 'middle' ? y : base === 'top' ? y + size * 0.6 : y - size * 0.4;
    const move = g.canvas ? clearOfSource(g, sx, sx + total, mid - size * 0.6, mid + size * 0.6) : null;
    if (move) {
      sx += move[0];
      y += move[1];
      mid += move[1];
    }
    if (g.canvas) noteLabel(g, text, sx + total / 2, mid, total, size * 1.2);
    const ink = inkFor(g, o.color || t.ink, t, sx, sx + total, mid, o.bg);
    if (o.bg) {
      const pad = o.pad == null ? 3 : o.pad;
      g.fillStyle = o.bg;
      const top = base === 'middle' ? y - size * 0.62 : base === 'top' ? y - 1 : y - size;
      D.roundRect(g, sx - pad, top - pad + 1, total + pad * 2, size * 1.24 + pad * 2 - 2, 4);
      g.fill();
    }
    g.fillStyle = ink;
    g.textBaseline = base;
    g.textAlign = 'left';
    parts.forEach(([s, k], i) => {
      g.font = weight + (k ? size * 0.72 : size) + 'px ' + fam;
      const yy = k === 1 ? y + size * 0.3 : k === 2 ? y - size * 0.38 : y;
      if (o.mono) D.fillMono(g, s, sx, yy);
      else g.fillText(s, sx, yy);
      sx += widths[i];
    });
    g.restore();
    return total;
  };

  /** A wire through the points [[x, y], …]. o: {color, width, dash, v, vac, overlay}: v (vac) is the
   * potential of this wire in volts (rms volts) above the circuit's 0 V, for the multimeter; give it only on
   * a wire that is one node, not one drawn on through a part. overlay: true for a stroke that is only for
   * show (a glow along a path, a highlight drawn over parts): it is drawn but the multimeter ignores it. */
  D.wire = function (g, pts, o = {}) {
    strokeWire(g, pts, o);
    if (!o.overlay) noteWire(g, pts, o);
  };
  /** A wire the multimeter sees but that is not drawn: o {v, vac}. Use it to give the meter a node that
   * no D.wire reaches, such as an op-amp's supply pins or a terminal the sim draws itself. */
  D.meterWire = function (g, pts, o = {}) {
    noteWire(g, pts, o);
  };
  function strokeWire(g, pts, o) {
    g.save();
    g.strokeStyle = o.color || T().wire;
    g.lineWidth = o.width || 2.5;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (o.dash) g.setLineDash(o.dash);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  }

  D.dot = function (g, x, y, r = 3, color) {
    g.save();
    g.fillStyle = color || T().wire;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  /** Length of a polyline. */
  D.pathLength = (pts) => {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return L;
  };
  /** Point at distance d along a polyline. */
  D.pointAt = (pts, d) => {
    for (let i = 1; i < pts.length; i++) {
      const sl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (d <= sl || i === pts.length - 1) {
        const f = sl ? Math.min(1, d / sl) : 0;
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])];
      }
      d -= sl;
    }
    return [pts[0][0], pts[0][1], 0];
  };

  /**
   * Moving charge carriers along a path. phase grows with time (px traveled).
   * o: {spacing, dir (+1 along path, −1 against), kind:'electron'|'conventional'|'auto', r, closed}
   * With kind 'auto' (default) the learner's current-flow setting decides:
   *   conventional → '+' marks moving along the path; electron flow → '−' dots moving against it.
   */
  D.flow = function (g, pts, phase, o = {}) {
    const t = T();
    const L = D.pathLength(pts);
    if (L <= 0) return;
    const spacing = o.spacing || 22;
    let kind = o.kind || 'auto';
    let dir = o.dir == null ? 1 : o.dir;
    if (kind === 'auto') {
      kind = EL.settings.get('currentFlow') === 'electron' ? 'electron' : 'conventional';
      if (kind === 'electron') dir = -dir;
    }
    const r = o.r || 3.6;
    const color = o.color || (kind === 'electron' ? t.electron : t.analog);
    let off = ((phase * dir) % spacing + spacing) % spacing;
    g.save();
    for (let d = off; d < L; d += spacing) {
      const [x, y, ang] = D.pointAt(pts, d);
      if (kind === 'electron') {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = t.simBg;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x - r * 0.55, y);
        g.lineTo(x + r * 0.55, y);
        g.stroke();
      } else {
        // small chevron pointing in the direction of travel
        g.save();
        g.translate(x, y);
        g.rotate(ang + (dir < 0 ? Math.PI : 0));
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(r * 1.4, 0);
        g.lineTo(-r, -r * 1.1);
        g.lineTo(-r * 0.3, 0);
        g.lineTo(-r, r * 1.1);
        g.closePath();
        g.fill();
        g.restore();
      }
    }
    g.restore();
  };

  /** Arrow from (x1,y1) to (x2,y2). o: {color, width, head, dash} */
  D.arrow = function (g, x1, y1, x2, y2, o = {}) {
    const head = o.head || 9;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    g.save();
    g.strokeStyle = g.fillStyle = o.color || T().ink;
    g.lineWidth = o.width || 2;
    if (o.dash) g.setLineDash(o.dash);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2 - Math.cos(ang) * head * 0.8, y2 - Math.sin(ang) * head * 0.8);
    g.stroke();
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(x2, y2);
    g.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    g.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    g.closePath();
    g.fill();
    g.restore();
  };

  /* Components are drawn between two terminals (x1,y1)->(x2,y2) at any angle.
   * Leads are drawn as wire; the body occupies `len` px in the middle. */
  /* minLen (real parts): a part given a shorter span than this is drawn this long anyway, centered on
   * the span, over the wire that continues past its ends, so a battery drawn between two close
   * terminals still looks like a battery. */
  /* The picture of a real part is drawn larger than its symbol where the terminals leave room, so that its
   * color bands, markings and shape can be made out. */
  const REAL_GROW = 1.3;
  function between(g, x1, y1, x2, y2, len, body, o, minLen, grow) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const b0 = Math.max(Math.min(len, L), Math.min(len, minLen || 0));
    const k = grow > 1 && b0 > 0 ? Math.max(1, Math.min(grow, (L - 6) / b0)) : 1;
    const b = b0 * k;
    const lead = (L - b) / 2;
    if (lead > 0) {
      strokeWire(g, [[x1, y1], [x1 + Math.cos(ang) * lead, y1 + Math.sin(ang) * lead]], o);
      strokeWire(g, [[x2 - Math.cos(ang) * lead, y2 - Math.sin(ang) * lead], [x2, y2]], o);
    }
    g.save();
    g.translate(x1 + Math.cos(ang) * lead, y1 + Math.sin(ang) * lead);
    g.rotate(ang);
    if (k !== 1) g.scale(k, k);
    body(b0);
    g.restore();
    return { mx: (x1 + x2) / 2, my: (y1 + y2) / 2, ang, b, k, x1, y1, x2, y2 };
  }
  function labelNear(g, m, o, offset = 18) {
    if (!o.label) return;
    if (m.k > 1) offset += (m.k - 1) * 10; // a real part drawn larger is thicker too
    const nx = -Math.sin(m.ang), ny = Math.cos(m.ang);
    const side = o.labelSide || -1;
    if (Math.abs(nx) > 0.7) {
      // vertical part: stack name and value beside it, aligned away from the symbol
      const dir = nx * side > 0 ? 1 : -1;
      const x = m.mx + dir * (offset - 6);
      const align = dir > 0 ? 'left' : 'right';
      D.label(g, o.label, x, m.my - (o.value ? 8 : 0), { align, size: o.labelSize || 13, color: o.labelColor, bold: true });
      if (o.value) D.label(g, o.value, x, m.my + 9, { align, size: 12, color: T().muted, mono: true });
      return;
    }
    D.label(g, o.label, m.mx + nx * offset * side, m.my + ny * offset * side, { align: 'center', size: o.labelSize || 13, color: o.labelColor, bold: true });
    if (o.value) D.label(g, o.value, m.mx + nx * (offset + 15) * side, m.my + ny * (offset + 15) * side, { align: 'center', size: 12, color: T().muted, mono: true });
  }

  /* ------------------------------------------------------- real components
   * The learner can see circuits drawn with schematic symbols (the default) or with pictures of the
   * real parts: setting `parts` ('schematic' | 'real'), also switched from the header of any sim that
   * draws parts. The part functions below (resistor, capacitor, inductor, diode and LED, switch,
   * battery, AC source, lamp, meter, op-amp) draw either one between the same terminals, with the
   * same labels, so sims need no changes. Ground, current sources and logic gates stay symbols.
   * Every part function marks its canvas (event 'el-parts'), so the sim host knows to offer the switch.
   * A sim that draws its own parts can call D.realParts(g) to follow the setting too. */
  function real(g) {
    const c = g && g.canvas;
    if (c && !c.__elParts && c.isConnected) {
      c.__elParts = true;
      try { c.dispatchEvent(new CustomEvent('el-parts', { bubbles: true })); } catch (e) { /* old browsers */ }
    }
    return !!(EL.settings && EL.settings.get('parts') === 'real');
  }
  D.realParts = real;

  /* What a canvas drew in its latest drawing pass (a pass is everything drawn in one task, such as one
   * animation frame, or since the canvas was last cleared), kept on the canvas in device pixels:
   *   __elHits   every part: a box centered on (cx, cy), `half` long along the unit vector (ux, uy) and
   *              `across` wide on each side, its terminals a and b (where its wires meet it), its label,
   *              value and electrical values (v, i, vac, iac). edit: true for the parts a learner can
   *              double-click to change, in either drawing mode (resistors, capacitors, inductors and
   *              sources, js/engines/parts.js). A switch may carry iClosed / iacClosed: the current it
   *              would carry if closed, which the multimeter reads when laid across it while open.
   *   __elWires  every wire drawn with D.wire: {pts, v, vac}
   *   __elGnds   ground symbols: {x, y, x2, y2} (the stem)
   *   __elLabels texts drawn with D.label, so a part can be named from the text beside it
   *   __elPins   leads of devices the meter cannot see (D.meterPin): {x, y, i, v}
   * The multimeter (js/engines/meter.js) builds the circuit's nodes from these. */
  function fresh(c) {
    c.__elHits = [];
    c.__elLabels = [];
    c.__elWires = [];
    c.__elGnds = [];
    c.__elPins = [];
    c.__elHitOpen = true;
    c.__elPass = (c.__elPass || 0) + 1;
    Promise.resolve().then(() => (c.__elHitOpen = false));
  }
  function pass(c) {
    if (!c.__elHitOpen) fresh(c);
  }
  /** Start a new drawing pass on a canvas (the sim host calls it when a canvas is cleared). */
  D._fresh = (c) => c && fresh(c);
  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : undefined);
  const canRecord = (g) => g && g.canvas && g.canvas.isConnected && typeof g.getTransform === 'function';
  function mark(g, kind, m, half, across, o, extra) {
    if (!canRecord(g)) return;
    const c = g.canvas;
    pass(c);
    const M = g.getTransform();
    const ux0 = Math.cos(m.ang), uy0 = Math.sin(m.ang);
    let ux = M.a * ux0 + M.c * uy0, uy = M.b * ux0 + M.d * uy0;
    const sc = Math.hypot(ux, uy) || 1;
    ux /= sc;
    uy /= sc;
    const at = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f];
    const hit = Object.assign({
      kind, cx: M.a * m.mx + M.c * m.my + M.e, cy: M.b * m.mx + M.d * m.my + M.f, ux, uy,
      half: half * sc, across: across * sc, scale: sc, label: o.label, value: o.value, ohms: typeof o.ohms === 'number' && o.ohms >= 0 ? o.ohms : undefined, volts: num(o.volts), amps: num(o.amps),
      a: m.x1 != null ? at(m.x1, m.y1) : null, b: m.x1 != null ? at(m.x2, m.y2) : null,
      v: num(o.v), i: num(o.i), vac: num(o.vac), iac: num(o.iac), flip: !!o.flip, closed: !!o.closed,
      iClosed: num(o.iClosed), iacClosed: num(o.iacClosed),
    }, extra || {});
    // A part drawn again in the same place (a colored overlay clipped over it, say) is the same part:
    // keep one record and fill in what the first drawing left out.
    const near = (p, q) => (p && q ? Math.abs(p[0] - q[0]) < 1 && Math.abs(p[1] - q[1]) < 1 : p === q);
    const same = c.__elHits.find((t) => t.kind === hit.kind && near(t.a, hit.a) && near(t.b, hit.b) &&
      Math.abs(t.cx - hit.cx) < 1 && Math.abs(t.cy - hit.cy) < 1);
    if (!same) return void c.__elHits.push(hit);
    ['label', 'value', 'ohms', 'volts', 'amps', 'v', 'i', 'vac', 'iac', 'iClosed', 'iacClosed'].forEach((k) => {
      if (same[k] === undefined && hit[k] !== undefined) same[k] = hit[k];
    });
    if (hit.edit) same.edit = true;
  }
  /* Texts drawn in the same pass: many sims write a part's name and value ("R_1", "4.7 kΩ") beside it
   * with D.label instead of passing them to the part; the part editor and the meter read them there. */
  function noteLabel(g, text, x, y, w, h) {
    if (!canRecord(g)) return;
    const c = g.canvas;
    pass(c);
    if (c.__elLabels.length > 400) return;
    const M = g.getTransform();
    c.__elLabels.push({ text: String(text), x: M.a * x + M.c * y + M.e, y: M.b * x + M.d * y + M.f, w: (w || 0) * Math.hypot(M.a, M.b), h: (h || 0) * Math.hypot(M.c, M.d) });
  }
  /* Real components: the picture of a part is wider than its symbol, so a text a sim writes close beside
   * the symbol would start under the picture. For a text whose box (x0..x1, y0..y1) meets a picture drawn
   * earlier in this pass, returns how far to move it, [dx, dy], to stand clear on the side it is on; null
   * for any other text (also one written across the middle of a part on purpose). */
  function clearOfSource(g, x0, x1, y0, y1) {
    if (!(EL.settings && EL.settings.get('parts') === 'real') || !canRecord(g)) return null;
    const c = g.canvas;
    pass(c);
    const M = g.getTransform();
    if (!c.__elHits.length || M.b || M.c || !(M.a > 0) || !(M.d > 0)) return null;
    const L = M.a * x0 + M.e, R = M.a * x1 + M.e, top = M.d * y0 + M.f, bot = M.d * y1 + M.f;
    for (const h of c.__elHits) {
      const source = h.kind === 'source' && h.edit;
      if (!source && !h.pic) continue;
      const gap = (source ? 4 : 3) * h.scale;
      // the picture's box: `half` runs along the part, `across` over it
      const flat = source || Math.abs(h.ux) > 0.92, tall = !source && Math.abs(h.uy) > 0.92;
      const hw = flat ? h.half : tall ? h.across : Math.max(h.half, h.across), hh = flat ? h.across : tall ? h.half : Math.max(h.half, h.across);
      const bl = h.cx - hw - gap, br = h.cx + hw + gap, bt = h.cy - hh - gap, bb = h.cy + hh + gap;
      if (R <= bl || L >= br || bot <= bt || top >= bb) continue;
      const dx = L >= h.cx ? br - L : R <= h.cx ? bl - R : 0;
      const dy = dx ? 0 : top >= h.cy ? bb - top : bot <= h.cy ? bt - bot : 0;
      if (!dx && !dy) continue;
      // not onto a text that is already there: touching the picture is the lesser fault
      const onText = c.__elLabels.some((l) => l.w > 0 && L + dx < l.x + l.w / 2 - 1 && R + dx > l.x - l.w / 2 + 1 && top + dy < l.y + l.h / 2 - 1 && bot + dy > l.y - l.h / 2 + 1);
      return onText ? null : [dx / M.a, dy / M.d];
    }
    return null;
  }
  function noteWire(g, pts, o) {
    if (!canRecord(g) || !pts || pts.length < 2) return;
    const c = g.canvas;
    pass(c);
    if (c.__elWires.length > 600) return;
    const M = g.getTransform();
    c.__elWires.push({ pts: pts.map((p) => [M.a * p[0] + M.c * p[1] + M.e, M.b * p[0] + M.d * p[1] + M.f]), v: num(o.v), vac: num(o.vac) });
  }
  function noteGround(g, x, y) {
    if (!canRecord(g)) return;
    const c = g.canvas;
    pass(c);
    const M = g.getTransform();
    c.__elGnds.push({ x: M.a * x + M.c * (y - 8) + M.e, y: M.b * x + M.d * (y - 8) + M.f, x2: M.a * x + M.c * y + M.e, y2: M.b * x + M.d * y + M.f });
  }

  const BAND = ['#1b1b1b', '#7a3e1c', '#d32f2f', '#f07c12', '#f6c21c', '#2e8b3a', '#1f5fc8', '#7e3fb0', '#8f8f8f', '#f4f4f4'];
  const GOLD = '#c9a227', SILVER = '#c3c7cc';
  /** Color code of a resistance, 2 significant figures: [digit, digit, power of ten], or null. */
  function bandsOf(ohms) {
    if (!(ohms > 0) || !isFinite(ohms)) return null;
    let e = Math.floor(Math.log10(ohms)) - 1;
    let d = Math.round(ohms / Math.pow(10, e));
    if (d >= 100) {
      d = Math.round(d / 10);
      e++;
    }
    if (e < -2 || e > 9) return null;
    return [Math.floor(d / 10), d % 10, e];
  }
  D.resistorBands = bandsOf;
  /** Colors of the color code: digits 0–9, then gold and silver. */
  D.bandColors = { digits: BAND, gold: GOLD, silver: SILVER };
  const multColor = (e) => (e === -1 ? GOLD : e === -2 ? SILVER : BAND[e]);
  /** Ceramic capacitor code ("104" = 10 × 10⁴ pF), or null. */
  function capCode(farads) {
    const pF = farads * 1e12;
    if (!(pF >= 10) || !isFinite(pF)) return null;
    let e = Math.floor(Math.log10(pF)) - 1;
    let d = Math.round(pF / Math.pow(10, e));
    if (d >= 100) {
      d = Math.round(d / 10);
      e++;
    }
    return e >= 0 && e <= 9 ? String(d) + e : null;
  }
  /** A value written on or beside a part ("4.7 kΩ", "R1 = 4.7 × 10³ Ω", "4k7", 4700) in its base unit, or NaN. */
  function valueOf(v, unit) {
    if (typeof v === 'number') return v;
    if (typeof v !== 'string' || !/\d/.test(v)) return NaN;
    const u = unit === 'Ω' ? '[ΩΩ]' : unit === 'H' ? 'H(?!z)' : unit;
    let m = v.match(new RegExp('(\\d+(?:[.,]\\d+)?(?:\\s*×\\s*10[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?\\s*[pnuµμmkKMG]?\\s*)' + u));
    if (!m && unit === 'Ω') {
      // resistor code such as 4k7 or 2R2
      const c = v.match(/(\d+)([RkKM])(\d+)/);
      if (c) return parseFloat(c[1] + '.' + c[3]) * ({ R: 1, k: 1e3, K: 1e3, M: 1e6 })[c[2]];
    }
    if (!m) return NaN;
    try { return EL.util.parseNum(m[1].replace(/μ/g, 'µ').replace(/K/g, 'k').trim() + ' ' + unit, unit); } catch (e) { return NaN; }
  }
  D.partValue = valueOf;
  /** Text kept upright on a part drawn at an angle (the canvas is turned along the part). */
  function upright(g, text, x, y) {
    const m = g.getTransform();
    g.save();
    g.translate(x, y);
    g.rotate(-Math.atan2(m.b, m.a));
    g.fillText(text, 0, 0);
    g.restore();
  }
  /** Shading across a part lying along the x axis: light just above the middle, dark below. */
  function shade(g, h, top, mid, bot, y0 = 0) {
    const gr = g.createLinearGradient(0, y0 - h, 0, y0 + h);
    gr.addColorStop(0, mid);
    gr.addColorStop(0.3, top);
    gr.addColorStop(0.65, mid);
    gr.addColorStop(1, bot);
    return gr;
  }
  /** The part's own tinned leads, along the axis. */
  function leads(g, b) {
    g.strokeStyle = '#9aa1ab';
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(b, 0);
    g.stroke();
  }
  function outline(g, o, color) {
    g.strokeStyle = o.color || color;
    g.lineWidth = o.color ? 2.6 : 1.2;
    g.stroke();
  }
  /** Small +/− marks beside a capacitor, proportional to its charge (−1..1), at x = a and x = z. */
  function chargeMarks(g, a, z, ph, charge, t) {
    if (!charge) return;
    const n = Math.round(Math.abs(charge) * 5);
    g.font = '600 11px ' + t.font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let k = 0; k < n; k++) {
      const yy = -ph + ((k + 0.5) * 2 * ph) / 5;
      g.fillStyle = charge > 0 ? t.pos : t.neg;
      g.fillText(charge > 0 ? '+' : '−', a, yy);
      g.fillStyle = charge > 0 ? t.neg : t.pos;
      g.fillText(charge > 0 ? '−' : '+', z, yy);
    }
  }

  /* Each painter draws one part along the x axis from 0 to b (the body), centered on y = 0. */
  const SUPPLY = { hw: 17, hh: 13 };
  const RP = {
    resistor(g, b, o) {
      leads(g, b);
      const x0 = b * 0.1, x1 = b * 0.9, L = x1 - x0;
      const H = Math.min(8.5, Math.max(4.5, L * 0.19)), Hm = H * 0.78, cap = Math.min(L * 0.24, H * 1.9);
      const shapes = [[x0, -H, cap, 2 * H, H * 0.85], [x1 - cap, -H, cap, 2 * H, H * 0.85], [x0 + cap * 0.6, -Hm, L - cap * 1.2, 2 * Hm, 1]];
      const each = (fn) => shapes.forEach((s) => { D.roundRect(g, s[0], s[1], s[2], s[3], s[4]); fn(); });
      if (o.glow) {
        g.save();
        g.shadowColor = o.glow;
        g.shadowBlur = 16;
        g.fillStyle = o.glow;
        each(() => g.fill());
        g.restore();
      }
      g.strokeStyle = o.color || '#7d6140';
      g.lineWidth = o.color ? 3 : 1.6;
      each(() => g.stroke());
      g.fillStyle = shade(g, H, '#f6e4bd', '#dcc08c', '#a9875a');
      each(() => g.fill());
      let ohms = o.ohms;
      if (!(ohms > 0)) ohms = valueOf(o.value, 'Ω');
      if (!(ohms > 0)) ohms = valueOf(o.label, 'Ω');
      const bd = Array.isArray(o.bands) ? o.bands : bandsOf(ohms);
      const bw = Math.max(2.4, L * 0.075);
      const band = (x, color) => {
        const inCap = x - bw / 2 < x0 + cap * 0.8 || x + bw / 2 > x1 - cap * 0.8;
        const hh = inCap ? H : Hm;
        g.fillStyle = color;
        g.fillRect(x - bw / 2, -hh + 0.7, bw, 2 * hh - 1.4);
      };
      if (bd) {
        band(x0 + L * 0.2, BAND[bd[0]]);
        band(x0 + L * 0.36, BAND[bd[1]]);
        band(x0 + L * 0.52, multColor(bd[2]));
      }
      band(x0 + L * 0.8, o.tolColor || GOLD);
      g.fillStyle = 'rgba(255,255,255,0.2)';
      g.fillRect(x0 + cap * 0.6, -Hm + 1.4, L - cap * 1.2, Hm * 0.42);
    },

    capacitor(g, b, o, t) {
      leads(g, b);
      let a, z;
      if (o.polar) {
        // aluminum electrolytic, lying down: the stripe marks the − lead (the curved plate's side)
        const r = Math.min(10, Math.max(6, b * 0.3));
        D.roundRect(g, 0, -r, b, 2 * r, r * 0.45);
        g.fillStyle = shade(g, r, '#5b73d6', '#2c3f96', '#18235a');
        g.fill();
        outline(g, o, t.dark ? '#7484c4' : '#101634');
        const s0 = b * 0.64, s1 = b * 0.88;
        g.fillStyle = shade(g, r, '#eef2fc', '#c5cfeb', '#8f9cc4');
        g.fillRect(s0, -r + 0.7, s1 - s0, 2 * r - 1.4);
        g.fillStyle = '#22306a';
        g.fillRect((s0 + s1) / 2 - 2.5, -r * 0.5 - 0.8, 5, 1.6);
        g.fillRect((s0 + s1) / 2 - 2.5, r * 0.5 - 0.8, 5, 1.6);
        g.fillStyle = '#c9ced6';
        g.fillRect(1.2, -r * 0.68, 1.6, r * 1.36);
        g.fillRect(b - 2.8, -r * 0.68, 1.6, r * 1.36);
        a = 0;
        z = b;
      } else {
        // ceramic disc with its value code
        const r = 11.5, cx = b / 2;
        g.beginPath();
        g.arc(cx, 0, r, 0, Math.PI * 2);
        const gr = g.createRadialGradient(cx - r * 0.35, -r * 0.35, r * 0.1, cx, 0, r);
        gr.addColorStop(0, '#f6c07e');
        gr.addColorStop(0.6, '#e09a4e');
        gr.addColorStop(1, '#b8692c');
        g.fillStyle = gr;
        g.fill();
        outline(g, o, '#8a4a1c');
        const code = capCode(valueOf(o.value, 'F'));
        if (code) {
          g.fillStyle = '#4a2a10';
          g.font = '700 8.5px ' + t.mono;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          upright(g, code, cx, 0.5);
        }
        a = cx - r;
        z = cx + r;
      }
      chargeMarks(g, a - 7, z + 7, 12, o.charge, t);
    },

    inductor(g, b, o, t) {
      leads(g, b);
      const x0 = b * 0.06, x1 = b * 0.94, hc = 6.5;
      D.roundRect(g, x0, -hc, x1 - x0, 2 * hc, 3);
      g.fillStyle = o.core ? shade(g, hc, '#c3c8d0', '#8d939d', '#5f646d') : shade(g, hc, '#6a6b74', '#3e3f46', '#24252a');
      g.fill();
      g.strokeStyle = t.dark ? '#80838d' : '#1e1f24';
      g.lineWidth = 1.2;
      g.stroke();
      const n = Math.max(5, Math.round((o.turns || 4) * 2.5));
      const w0 = x0 + 4, w1 = x1 - 4, step = (w1 - w0) / n;
      for (let i = 0; i < n; i++) {
        const x = w0 + step * (i + 0.5);
        g.strokeStyle = o.color || '#b8662a';
        g.lineWidth = Math.min(3.2, step * 0.72);
        g.beginPath();
        g.ellipse(x, 0, 1.5, hc + 3, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = 'rgba(255,214,170,0.8)';
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(x - 0.6, -hc - 2);
        g.lineTo(x - 0.6, -hc + 1.5);
        g.stroke();
      }
    },

    diode(g, b, o, t) {
      leads(g, b);
      if (o.led) return RP.led(g, b, o, t);
      // anode at x = 0, cathode at x = b: the band is at the cathode end
      const x0 = b * 0.12, x1 = b * 0.88, r = Math.min(6.5, Math.max(4.5, b * 0.2));
      const glass = !!o.zener;
      D.roundRect(g, x0, -r, x1 - x0, 2 * r, r * 0.6);
      if (o.on) {
        g.shadowColor = o.onColor || t.warn;
        g.shadowBlur = 12;
      }
      g.fillStyle = glass ? shade(g, r, 'rgba(255,196,128,0.97)', 'rgba(232,120,52,0.92)', 'rgba(170,70,24,0.97)') : shade(g, r, '#5c5c5c', '#2a2a2a', '#101010');
      g.fill();
      g.shadowBlur = 0;
      g.shadowColor = 'transparent';
      outline(g, o, glass ? '#8a3c12' : t.dark ? '#80858f' : '#000');
      const c0 = x0 + (x1 - x0) * 0.7, cw = Math.max(2.5, (x1 - x0) * 0.13);
      g.fillStyle = glass ? '#1b1b1b' : shade(g, r, '#f2f4f6', '#c9cdd2', '#8e949b');
      g.fillRect(c0, -r + 0.6, cw, 2 * r - 1.2);
    },

    /** A 5 mm LED seen from above: the flat side of its rim is the cathode (x = b side). */
    led(g, b, o) {
      const cx = b / 2, r = 8.5, col = o.onColor || '#e53935';
      if (o.on) {
        const gl = g.createRadialGradient(cx, 0, r * 0.4, cx, 0, r * 3.2);
        gl.addColorStop(0, col);
        gl.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.55;
        g.fillStyle = gl;
        g.beginPath();
        g.arc(cx, 0, r * 3.2, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
      }
      const R = r + 1.6, a = Math.acos(Math.min(0.95, (r * 0.85) / R));
      g.beginPath();
      g.arc(cx, 0, R, a, Math.PI * 2 - a);
      g.closePath();
      g.globalAlpha = o.on ? 1 : 0.6;
      g.fillStyle = col;
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = o.color || 'rgba(0,0,0,0.45)';
      g.lineWidth = o.color ? 2.4 : 1;
      g.stroke();
      const gr = g.createRadialGradient(cx - r * 0.3, -r * 0.35, r * 0.05, cx, 0, r);
      gr.addColorStop(0, o.on ? 'rgba(255,255,255,0.98)' : 'rgba(255,255,255,0.6)');
      gr.addColorStop(o.on ? 0.45 : 0.3, o.on ? col : 'rgba(255,255,255,0)');
      gr.addColorStop(1, o.on ? col : 'rgba(0,0,0,0.25)');
      g.globalAlpha = o.on ? 1 : 0.85;
      g.fillStyle = o.on ? gr : col;
      g.beginPath();
      g.arc(cx, 0, r, 0, Math.PI * 2);
      g.fill();
      if (!o.on) {
        g.fillStyle = gr;
        g.fill();
      }
      g.globalAlpha = 1;
    },

    /** A knife switch: the blade is hinged on the left post and drops into the right one. */
    switch(g, b, o, t) {
      D.roundRect(g, -7, -9, b + 14, 18, 5);
      g.fillStyle = t.dark ? '#cfc6b2' : '#e9e3d5';
      g.fill();
      g.strokeStyle = '#b4a98f';
      g.lineWidth = 1;
      g.stroke();
      const post = (x) => {
        g.beginPath();
        g.arc(x, 0, 4.6, 0, Math.PI * 2);
        g.fillStyle = '#d6a845';
        g.fill();
        g.strokeStyle = '#8b6a22';
        g.lineWidth = 1.2;
        g.stroke();
      };
      post(0);
      post(b);
      const ang = o.closed ? 0 : -Math.min(0.55, Math.atan2(13, b));
      const ex = Math.cos(ang) * b, ey = Math.sin(ang) * b;
      g.lineCap = 'round';
      g.strokeStyle = '#5f6670';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(ex, ey);
      g.stroke();
      g.strokeStyle = o.color || '#dde2e8';
      g.lineWidth = 3.4;
      g.stroke();
      // insulated grip on the blade
      g.save();
      g.translate(ex * 0.72, ey * 0.72);
      g.rotate(ang);
      D.roundRect(g, -5, -3.6, 10, 7.2, 2.5);
      g.fillStyle = '#c62828';
      g.fill();
      g.strokeStyle = '#7f1414';
      g.lineWidth = 1;
      g.stroke();
      g.restore();
      g.beginPath();
      g.arc(0, 0, 2, 0, Math.PI * 2);
      g.fillStyle = '#8b6a22';
      g.fill();
    },

    /** A small DC power supply, kept upright whatever the angle of its wires: a display with its voltage,
     * a red + terminal at the x = 0 end (the other end with o.flip) and a black − terminal. */
    supply(g, b, o, t, ang) {
      leads(g, b);
      const hw = SUPPLY.hw, hh = SUPPLY.hh, flip = !!o.flip;
      g.translate(b / 2, 0);
      g.rotate(-ang);
      D.roundRect(g, -hw, -hh, 2 * hw, 2 * hh, 5);
      const gr = g.createLinearGradient(0, -hh, 0, hh);
      gr.addColorStop(0, '#5f6570');
      gr.addColorStop(1, '#2a2e35');
      g.fillStyle = gr;
      g.fill();
      outline(g, o, t.dark ? '#8d96a6' : '#1c1f24');
      const lw = 2 * hw - 12, lh = 11;
      D.roundRect(g, -lw / 2, -lh / 2, lw, lh, 2);
      g.fillStyle = '#cfe8bd';
      g.fill();
      let v = o.volts;
      if (!isFinite(v)) v = valueOf(o.value, 'V');
      if (!isFinite(v)) v = valueOf(o.label, 'V');
      const txt = !isFinite(v) ? 'DC' : Math.abs(v) >= 1 || v === 0 ? +Math.abs(v).toPrecision(3) + 'V' : +(Math.abs(v) * 1000).toPrecision(3) + 'mV';
      g.font = '700 9px ' + t.mono;
      const tw = g.measureText(txt).width;
      const size = tw <= lw - 3 ? 9 : (9 * (lw - 3)) / tw;
      g.font = '700 ' + size + 'px ' + t.mono;
      g.fillStyle = '#1c3a1c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(txt, 0, 0.5);
      // the terminals sit where the wires meet the box
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const te = Math.min(Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : Infinity);
      const post = (sgn, plus) => {
        const px = sgn * te * dx, py = sgn * te * dy;
        g.beginPath();
        g.arc(px, py, 4.4, 0, Math.PI * 2);
        g.fillStyle = plus ? '#d32f2f' : '#1b1b1b';
        g.fill();
        g.strokeStyle = plus ? '#7f1414' : t.dark ? '#9aa1ab' : '#000';
        g.lineWidth = 0.9;
        g.stroke();
        g.fillStyle = '#ffffff';
        g.font = '700 8px ' + t.font;
        g.fillText(plus ? '+' : '−', px, py + 0.4);
      };
      post(flip ? 1 : -1, true);
      post(flip ? -1 : 1, false);
    },

    /** A signal generator, kept upright whatever the angle of its wires. */
    acSource(g, b, o, r, ang) {
      leads(g, b);
      g.translate(b / 2, 0);
      g.rotate(-ang);
      const w = 2 * r + 14, hh = 2 * r + 4;
      D.roundRect(g, -w / 2, -hh / 2, w, hh, 5);
      g.fillStyle = shade(g, hh / 2, '#f1f3f6', '#d1d6de', '#a5acb7');
      g.fill();
      outline(g, o, '#6b7380');
      const sw = w - 10, sh = hh - 13;
      g.fillStyle = '#0c1424';
      g.fillRect(-sw / 2, -hh / 2 + 4, sw, sh);
      g.strokeStyle = '#7cf07c';
      g.lineWidth = 1.6;
      g.beginPath();
      for (let k = 0; k <= 24; k++) {
        const xx = -sw / 2 + 3 + (k / 24) * (sw - 6);
        const yy = -hh / 2 + 4 + sh / 2 - Math.sin((k / 24) * Math.PI * 2) * sh * 0.32;
        k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
      }
      g.stroke();
      g.fillStyle = '#4b5260';
      [-w / 2 + 7, w / 2 - 7].forEach((xx) => {
        g.beginPath();
        g.arc(xx, hh / 2 - 4.5, 2, 0, Math.PI * 2);
        g.fill();
      });
    },

    /** A light bulb whose filament glows with brightness 0..1. */
    lamp(g, x, y, r, br, o) {
      g.save();
      const hot = br > 0.02;
      if (hot) {
        const gl = g.createRadialGradient(x, y, r * 0.2, x, y, r * (2 + br * 2));
        gl.addColorStop(0, 'rgba(255,214,90,' + 0.75 * br + ')');
        gl.addColorStop(1, 'rgba(255,214,90,0)');
        g.fillStyle = gl;
        g.beginPath();
        g.arc(x, y, r * (2 + br * 2), 0, Math.PI * 2);
        g.fill();
      }
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      if (hot) {
        gr.addColorStop(0, 'rgba(255,252,232,0.97)');
        gr.addColorStop(1, 'rgba(255,214,120,' + (0.45 + 0.45 * br) + ')');
      } else {
        gr.addColorStop(0, 'rgba(255,255,255,0.95)');
        gr.addColorStop(0.7, 'rgba(214,224,236,0.6)');
        gr.addColorStop(1, 'rgba(170,184,204,0.7)');
      }
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = gr;
      g.fill();
      g.strokeStyle = o.color || '#8c96a6';
      g.lineWidth = o.color ? 2.4 : 1.6;
      g.stroke();
      const fy = y - r * 0.12, fx0 = x - r * 0.42, fx1 = x + r * 0.42;
      g.strokeStyle = '#7d8592';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x - r * 0.3, y + r * 0.92);
      g.lineTo(fx0, fy);
      g.moveTo(x + r * 0.3, y + r * 0.92);
      g.lineTo(fx1, fy);
      g.stroke();
      g.strokeStyle = hot ? 'rgb(255,' + Math.round(154 + 92 * br) + ',' + Math.round(60 + 148 * br) + ')' : '#5b5f66';
      g.lineWidth = 1.6;
      if (hot) {
        g.shadowColor = '#ffd65a';
        g.shadowBlur = 6 + 10 * br;
      }
      g.beginPath();
      const n = 7, amp = r * 0.13;
      for (let k = 0; k <= n; k++) {
        const xx = fx0 + ((fx1 - fx0) * k) / n;
        const yy = fy + (k === 0 || k === n ? 0 : k % 2 ? -amp : amp);
        k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
      }
      g.stroke();
      g.restore();
    },

    /** A small multimeter showing the letter of what it measures. */
    meter(g, x, y, letter, o, r) {
      const w = 2 * r + 6, hh = 2 * r + 8;
      g.save();
      D.roundRect(g, x - w / 2, y - hh / 2, w, hh, 5);
      const gr = g.createLinearGradient(0, y - hh / 2, 0, y + hh / 2);
      gr.addColorStop(0, '#ffd84f');
      gr.addColorStop(1, '#e2a400');
      g.fillStyle = gr;
      g.fill();
      outline(g, o, '#9a7300');
      const sw = w - 8, sh = hh * 0.42;
      g.fillStyle = '#dfe9d2';
      g.fillRect(x - sw / 2, y - hh / 2 + 4, sw, sh);
      g.beginPath();
      g.arc(x, y + hh * 0.22, Math.min(5, r * 0.32), 0, Math.PI * 2);
      g.fillStyle = '#2a2a2a';
      g.fill();
      g.restore();
      D.label(g, letter, x, y - hh / 2 + 4 + sh / 2 + 0.5, { align: 'center', bold: true, mono: true, size: 11, color: '#1d3b22' });
    },

    /** An op-amp chip between the same pins as the triangle. */
    opamp(g, x, y, w, yM, yP, top, bot, sz, o) {
      g.save();
      const c0 = x + 7, c1 = x + w - 7, t0 = top[1], t1 = bot[1];
      g.strokeStyle = '#b9bfc8';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, yM); g.lineTo(c0, yM);
      g.moveTo(x, yP); g.lineTo(c0, yP);
      g.moveTo(c1, y); g.lineTo(x + w, y);
      g.stroke();
      D.roundRect(g, c0, t0, c1 - c0, t1 - t0, 3);
      const gr = g.createLinearGradient(0, t0, 0, t1);
      gr.addColorStop(0, '#41444c');
      gr.addColorStop(1, '#16181c');
      g.fillStyle = gr;
      g.fill();
      outline(g, o, T().dark ? '#80858f' : '#000');
      g.beginPath();
      g.arc(c0, y, 4.5, -Math.PI / 2, Math.PI / 2);
      g.fillStyle = '#0b0c0e';
      g.fill();
      g.restore();
      D.label(g, '−', c0 + 10, yM, { align: 'center', size: sz, bold: true, color: '#ffffff' });
      D.label(g, '+', c0 + 10, yP, { align: 'center', size: sz - 1, bold: true, color: '#ffffff' });
      // the chip's marking, smaller on a small chip, left off when it cannot fit
      const txt = o.label || 'op-amp', room = c1 - c0 - 20;
      g.font = '10px ' + T().mono;
      const tw = g.measureText(txt).width;
      const size = tw <= room ? 10 : (10 * room) / tw;
      if (size >= 7) D.label(g, txt, (c0 + c1) / 2 + 6, y, { align: 'center', size, mono: true, color: '#cfd3da' });
    },

    /** A small transistor (TO-92) seen from above, between the symbol's three lead ends. Drawn in the
     * symbol's own coordinates: control lead from (0, 0), the others to (2u, ∓2u). */
    transistor(g, u, type, o, t) {
      const fet = type !== 'npn' && type !== 'pnp';
      const yl = 0.95 * u, cx = 1.2 * u, r = 0.68 * u;
      g.strokeStyle = '#9aa1ab';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(cx, 0);
      g.moveTo(cx + 0.1 * u, -0.3 * u); g.lineTo(2 * u, -yl); g.lineTo(2 * u, -2 * u);
      g.moveTo(cx + 0.1 * u, 0.3 * u); g.lineTo(2 * u, yl); g.lineTo(2 * u, 2 * u);
      g.stroke();
      // the body: a D whose flat face looks away from the control lead
      g.beginPath();
      g.arc(cx, 0, r, Math.PI * 0.3, Math.PI * 1.7);
      g.closePath();
      if (o.on > 0.02) {
        g.shadowColor = t.warn;
        g.shadowBlur = 4 + 10 * Math.min(1, o.on);
      }
      const gr = g.createLinearGradient(cx - r, 0, cx + r, 0);
      gr.addColorStop(0, '#17181b');
      gr.addColorStop(0.55, '#3d4047');
      gr.addColorStop(1, '#22242a');
      g.fillStyle = gr;
      g.fill();
      g.shadowBlur = 0;
      g.shadowColor = 'transparent';
      outline(g, o, t.dark ? '#80858f' : '#000');
      // markings stay upright and unmirrored however the part is turned
      const text = (s, lx, ly, px, color) => {
        const M = g.getTransform(), sc = Math.hypot(M.a, M.b) || 1;
        g.save();
        g.setTransform(sc, 0, 0, sc, M.a * lx + M.c * ly + M.e, M.b * lx + M.d * ly + M.f);
        g.font = '600 ' + px + 'px ' + t.mono;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = color;
        g.fillText(s, 0, 0);
        g.restore();
      };
      const mark = { npn: 'NPN', pnp: 'PNP', nmos: 'N', pmos: 'P', njf: 'N', pjf: 'P' }[type] || '';
      text(mark, cx - 0.08 * u, 0, Math.max(7, 0.4 * u), '#d6dae0');
      const n = fet ? ['G', 'D', 'S'] : ['B', 'C', 'E'];
      const px = Math.max(8, 0.45 * u);
      text(n[0], 0.3 * u, -0.42 * u, px, t.muted);
      text(n[1], 2 * u + 0.42 * u, -1.45 * u, px, t.muted);
      text(n[2], 2 * u + 0.42 * u, 1.45 * u, px, t.muted);
    },

    /** A trimmer potentiometer along the x axis from 0 to b; its screw slot turns with the setting. */
    pot(g, b, pos, side, o, t) {
      leads(g, b);
      const s = Math.max(9, Math.min(15, b * 0.3)), mx = b / 2;
      D.roundRect(g, mx - s, -s, 2 * s, 2 * s, 3);
      g.fillStyle = shade(g, s, '#5f9bea', '#2f6fc4', '#1c4d94');
      g.fill();
      outline(g, o, t.dark ? '#8fb4ea' : '#12305e');
      g.beginPath();
      g.arc(mx, 0, s * 0.6, 0, Math.PI * 2);
      g.fillStyle = '#e3c064';
      g.fill();
      g.strokeStyle = '#7d611a';
      g.lineWidth = 1;
      g.stroke();
      const a = (-0.75 + 1.5 * pos) * Math.PI * (side < 0 ? 1 : -1) + (side < 0 ? 0 : Math.PI);
      g.beginPath();
      g.moveTo(mx - Math.cos(a) * s * 0.5, -Math.sin(a) * s * 0.5);
      g.lineTo(mx + Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5);
      g.strokeStyle = '#4d3b0c';
      g.lineWidth = 2;
      g.lineCap = 'butt';
      g.stroke();
    },
  };

  /** Paint a real resistor body along the x axis from 0 to b (the color-code dialog's preview).
   * o: {ohms, bands: [d1, d2, power], tolColor}. */
  D.paintResistor = (g, b, o) => RP.resistor(g, b, o || {}, T());

  D.resistor = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const R = real(g);
    const m = between(g, x1, y1, x2, y2, o.len || 56, (b) => {
      if (R) return RP.resistor(g, b, o, t);
      g.strokeStyle = o.color || t.wire;
      g.lineWidth = o.width || 2.5;
      g.lineJoin = 'round';
      if (o.box) {
        g.strokeRect(0, -8, b, 16);
        if (o.fill) { g.fillStyle = o.fill; g.fillRect(0, -8, b, 16); }
        return;
      }
      if (o.glow) {
        g.shadowColor = o.glow;
        g.shadowBlur = 14;
      }
      if (o.shape === 'peaks') {
        // four sharp peaks above the line and three valleys below it, with rounded corners and ends;
        // the same length, height and line as the usual zigzag
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, 0);
        for (let k = 0; k < 7; k++) g.lineTo(((k + 0.5) * b) / 7, k % 2 ? 8 : -8);
        g.lineTo(b, 0);
        g.stroke();
        return;
      }
      g.beginPath();
      g.moveTo(0, 0);
      const n = 6;
      for (let i = 0; i < n; i++) {
        g.lineTo(((i + 0.25) * b) / n, i % 2 ? 8 : -8);
        g.lineTo(((i + 0.75) * b) / n, i % 2 ? -8 : 8);
      }
      g.lineTo(b, 0);
      g.stroke();
    }, o, 0, R ? REAL_GROW : 0);
    mark(g, 'resistor', m, R ? m.b * 0.42 : m.b / 2, 10 * m.k, o, { edit: true, pic: R });
    labelNear(g, m, o, 20);
    return m;
  };

  D.capacitor = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const gap = o.gap || 10;
    const R = real(g);
    const m = between(g, x1, y1, x2, y2, R ? Math.max(gap, o.polar ? 34 : 26) : gap, (b) => {
      if (R) return RP.capacitor(g, b, o, t);
      g.strokeStyle = o.color || t.wire;
      g.lineWidth = 3;
      const ph = o.plate || 15;
      g.beginPath();
      g.moveTo(0, -ph); g.lineTo(0, ph);
      if (o.polar) { g.stroke(); g.beginPath(); g.arc(b + 8, 0, ph * 1.1, Math.PI * 0.78, Math.PI * 1.22); }
      else { g.moveTo(b, -ph); g.lineTo(b, ph); }
      g.stroke();
      if (o.charge) {
        // little +/− marks proportional to charge (0..1)
        const n = Math.round(Math.abs(o.charge) * 5);
        g.font = '600 11px ' + t.font;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (let k = 0; k < n; k++) {
          const yy = -ph + ((k + 0.5) * 2 * ph) / 5;
          g.fillStyle = o.charge > 0 ? t.pos : t.neg;
          g.fillText(o.charge > 0 ? '+' : '−', -7, yy);
          g.fillStyle = o.charge > 0 ? t.neg : t.pos;
          g.fillText(o.charge > 0 ? '−' : '+', b + 7, yy);
        }
      }
    }, o, 0, R ? REAL_GROW : 0);
    mark(g, 'capacitor', m, Math.max(6, m.b / 2), R ? 12 * m.k : o.plate || 15, o, { edit: true, pic: R });
    labelNear(g, m, o, 24);
    return m;
  };

  D.inductor = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const R = real(g);
    const m = between(g, x1, y1, x2, y2, o.len || 60, (b) => {
      if (R) return RP.inductor(g, b, o, t);
      g.strokeStyle = o.color || t.wire;
      g.lineWidth = 2.5;
      const n = o.turns || 4;
      const w = b / n;
      g.beginPath();
      for (let i = 0; i < n; i++) g.arc(w * i + w / 2, 0, w / 2, Math.PI, 0, false);
      g.stroke();
      if (o.core) {
        g.beginPath();
        g.moveTo(0, -w * 0.75); g.lineTo(b, -w * 0.75);
        g.moveTo(0, -w * 0.95); g.lineTo(b, -w * 0.95);
        g.stroke();
      }
    }, o, 0, R ? REAL_GROW : 0);
    mark(g, 'inductor', m, m.b / 2, 10 * m.k, o, { edit: true, pic: R });
    labelNear(g, m, o, 22);
    return m;
  };

  D.diode = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const R = real(g);
    const m = between(g, x1, y1, x2, y2, R ? Math.max(o.len || 26, o.led ? 24 : 34) : o.len || 26, (b) => {
      if (R) return RP.diode(g, b, o, t);
      g.strokeStyle = o.color || t.wire;
      g.fillStyle = o.on ? (o.onColor || t.warn) : o.fill || 'transparent';
      g.lineWidth = 2.5;
      const s = 11;
      g.beginPath();
      g.moveTo(0, -s); g.lineTo(0, s); g.lineTo(b * 0.8, 0); g.closePath();
      if (o.on || o.fill) g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(b * 0.8, -s); g.lineTo(b * 0.8, s);
      if (o.zener) { g.moveTo(b * 0.8, -s); g.lineTo(b * 0.8 - 5, -s - 4); g.moveTo(b * 0.8, s); g.lineTo(b * 0.8 + 5, s + 4); }
      g.stroke();
      g.beginPath();
      g.moveTo(b * 0.8, 0); g.lineTo(b, 0);
      g.stroke();
      if (o.led) {
        g.lineWidth = 1.6;
        for (const dx of [2, 9]) {
          g.beginPath();
          g.moveTo(dx, -14); g.lineTo(dx + 8, -24);
          g.stroke();
          g.beginPath();
          g.moveTo(dx + 8, -24); g.lineTo(dx + 3, -22); g.lineTo(dx + 7, -19); g.closePath();
          g.fillStyle = g.strokeStyle; g.fill();
        }
      }
    }, o, 0, R ? REAL_GROW : 0);
    mark(g, 'diode', m, m.b / 2, (R && !o.led ? 8 : 12) * m.k, o, { led: !!o.led, zener: !!o.zener, pic: R });
    labelNear(g, m, o, 22);
    return m;
  };

  /** Switch between two terminals; o.closed */
  D.switch = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const R = real(g);
    const m = between(g, x1, y1, x2, y2, o.len || 40, (b) => {
      if (R) return RP.switch(g, b, o, t);
      g.strokeStyle = o.color || t.wire;
      g.fillStyle = t.simBg;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(3, 0);
      if (o.closed) g.lineTo(b - 3, 0);
      else g.lineTo(b - 5, -14);
      g.stroke();
      for (const xx of [0, b]) {
        g.beginPath();
        g.arc(xx, 0, 3.2, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    }, o, 0, R ? REAL_GROW : 0);
    mark(g, 'switch', m, m.b / 2, 12 * m.k, o, { pic: R });
    labelNear(g, m, o, 20);
    return m;
  };

  /** DC source (battery) between terminals; the + plate faces (x1,y1) unless o.flip. */
  D.battery = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const R = real(g);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    // real: the length of wire the upright supply box covers at this angle
    const ca = Math.abs(Math.cos(ang)), sa = Math.abs(Math.sin(ang));
    const ext = 2 * Math.min(ca > 1e-6 ? SUPPLY.hw / ca : Infinity, sa > 1e-6 ? SUPPLY.hh / sa : Infinity);
    const m = between(g, x1, y1, x2, y2, R ? ext + 16 : 14, (b) => {
      if (R) return RP.supply(g, b, o, t, ang);
      g.strokeStyle = o.color || t.wire;
      const long = 17, short = 9;
      const plates = o.cells || 1;
      const flip = !!o.flip;
      const step = b / Math.max(1, plates * 2 - 1);
      for (let k = 0; k < plates * 2; k++) {
        const xx = Math.min(b, k * step);
        const isLong = flip ? k % 2 === 1 : k % 2 === 0;
        g.lineWidth = isLong ? 2.5 : 4;
        g.beginPath();
        g.moveTo(xx, -(isLong ? long : short));
        g.lineTo(xx, isLong ? long : short);
        g.stroke();
      }
      g.fillStyle = t.pos;
      g.font = '600 13px ' + t.font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('+', flip ? b + 9 : -9, -15);
    }, o, R ? ext + 6 : 0);
    if (R) mark(g, 'source', Object.assign({}, m, { ang: 0 }), SUPPLY.hw, SUPPLY.hh, o, { type: 'dc', edit: true });
    else mark(g, 'source', m, Math.max(9, m.b / 2), 17, o, { type: 'dc', edit: true });
    labelNear(g, m, o, 30);
    return m;
  };

  /** AC source: circle with a sine. */
  D.acSource = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const r = o.r || 16;
    const R = real(g);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const m = between(g, x1, y1, x2, y2, R ? r * 2 + 16 : r * 2, (b) => {
      if (R) return RP.acSource(g, b, o, r, ang);
      g.strokeStyle = o.color || t.wire;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(b / 2, 0, r, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 2;
      g.beginPath();
      for (let k = 0; k <= 20; k++) {
        const xx = b / 2 - r * 0.6 + (k / 20) * r * 1.2;
        const yy = -Math.sin((k / 20) * Math.PI * 2) * r * 0.35;
        k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
      }
      g.stroke();
    }, o);
    if (R) mark(g, 'source', Object.assign({}, m, { ang: 0 }), r + 7, r + 2, o, { type: 'ac', edit: true });
    else mark(g, 'source', m, r, r, o, { type: 'ac', edit: true });
    labelNear(g, m, o, R ? r + 20 : r + 14);     // the real instrument is wider than the symbol
    return m;
  };

  /** Current source: circle with an arrow showing the current direction, from (x1,y1) toward (x2,y2) unless o.flip. */
  D.currentSource = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const r = o.r || 16;
    const R = real(g);
    const m = between(g, x1, y1, x2, y2, r * 2, (b) => {
      g.strokeStyle = o.color || t.wire;
      g.fillStyle = o.color || t.wire;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(b / 2, 0, r, 0, Math.PI * 2);
      g.stroke();
      const d = o.flip ? -1 : 1;
      const a0 = b / 2 - d * r * 0.6, a1 = b / 2 + d * r * 0.62;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(a0, 0);
      g.lineTo(a1 - d * 7, 0);
      g.stroke();
      g.beginPath();
      g.moveTo(a1, 0);
      g.lineTo(a1 - d * 8, -5);
      g.lineTo(a1 - d * 8, 5);
      g.closePath();
      g.fill();
    }, o);
    mark(g, 'source', m, r, r, o, { type: 'current', edit: true });
    labelNear(g, m, o, r + 14);
    return m;
  };

  /** Transistor: BJT, MOSFET or JFET. (x, y) is the end of the control lead (base or gate). The other
   *  two leads end at (x + 2u, y − 2u) and (x + 2u, y + 2u), where u = o.u (default 20 px), so on a
   *  grid of u every lead ends on a grid point.
   *  o.type: 'npn' | 'pnp' | 'nmos' | 'pmos' | 'njf' | 'pjf' (enhancement MOSFETs, body tied to source).
   *  The upper lead is the collector (drain); o.swap puts the emitter (source) on top, as PNP and
   *  P-channel parts are usually drawn. o.flip mirrors the symbol left to right (control lead on the
   *  right); o.rot turns it by quarter turns clockwise about (x, y). o.circle: false leaves the circle
   *  out; o.label names it; o.on (0…1) tints the symbol as it conducts; o.color overrides the line color.
   *  For the multimeter: o.i = {c, b, e} (or {d, g, s}) amps flowing INTO each lead (an NPN in its active
   *  region has c and b positive and e negative) and o.v = {c, b, e} lead potentials.
   *  Returns the lead ends { b, c, e } or { g, d, s } as [x, y]. Follows the Symbols | Real setting
   *  (a TO-92 package in real mode). */
  D.transistor = function (g, x, y, o = {}) {
    const t = T();
    const u = o.u || 20;
    const type = String(o.type || 'npn').toLowerCase();
    const fet = type !== 'npn' && type !== 'pnp';
    const mos = type === 'nmos' || type === 'pmos';
    const pType = type === 'pnp' || type === 'pmos' || type === 'pjf';
    const sx = o.flip ? -1 : 1, sy = o.swap ? -1 : 1;
    const rot = (((o.rot | 0) % 4) + 4) % 4;
    const cs = [1, 0, -1, 0][rot], sn = [0, 1, 0, -1][rot];
    // local (lx, ly) → drawing coordinates: mirror, then turn about the control lead's end
    const at = (lx, ly) => [x + cs * lx * sx - sn * ly * sy, y + sn * lx * sx + cs * ly * sy];
    const R = real(g);
    const col = o.color || t.wire;
    const cx = 1.45 * u, r = 1.1 * u, yl = Math.sqrt(r * r - (2 * u - cx) * (2 * u - cx));
    g.save();
    g.translate(x, y);
    g.transform(cs, sn, -sn, cs, 0, 0);
    g.scale(sx, sy);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (R) RP.transistor(g, u, type, o, t);
    else {
      if (o.circle !== false) {
        g.beginPath();
        g.arc(cx, 0, r, 0, Math.PI * 2);
        g.fillStyle = o.fill || (o.on > 0.02 ? (t.dark ? 'rgba(255,196,80,' : 'rgba(240,160,30,') + (0.1 + 0.25 * Math.min(1, o.on)) + ')' : t.simBg);
        g.fill();
        g.strokeStyle = o.color || t.muted;
        g.lineWidth = 1.6;
        g.stroke();
      }
      g.strokeStyle = col;
      g.fillStyle = col;
      g.lineWidth = 2.5;
      const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
      const head = (x1, y1, x2, y2, s) => {       // arrowhead with its tip at (x2, y2), pointing away from (x1, y1)
        const a = Math.atan2(y2 - y1, x2 - x1);
        g.beginPath();
        g.moveTo(x2, y2);
        g.lineTo(x2 - s * Math.cos(a - 0.42), y2 - s * Math.sin(a - 0.42));
        g.lineTo(x2 - s * Math.cos(a + 0.42), y2 - s * Math.sin(a + 0.42));
        g.closePath();
        g.fill();
      };
      const hs = Math.max(7, 0.42 * u);
      if (!fet) {
        const bx = u, by = 0.3 * u;
        line(0, 0, bx, 0);
        g.lineWidth = 4;
        line(bx, -0.7 * u, bx, 0.7 * u);
        g.lineWidth = 2.5;
        line(bx, -by, 2 * u, -yl, 2 * u, -2 * u);
        line(bx, by, 2 * u, yl, 2 * u, 2 * u);
        // the arrow is on the emitter: out of the base for NPN, into it for PNP
        if (pType) head(2 * u, yl, bx + (2 * u - bx) * 0.38, by + (yl - by) * 0.38, hs);
        else head(bx, by, bx + (2 * u - bx) * 0.86, by + (yl - by) * 0.86, hs);
      } else if (mos) {
        const gx = 0.8 * u, chx = 1.05 * u, yy = 0.6 * u;
        line(0, 0, gx, 0);
        line(gx, -0.62 * u, gx, 0.62 * u);
        g.lineWidth = 3;
        // the broken channel line of an enhancement device
        line(chx, -yy - 0.2 * u, chx, -yy + 0.2 * u);
        line(chx, -0.2 * u, chx, 0.2 * u);
        line(chx, yy - 0.2 * u, chx, yy + 0.2 * u);
        g.lineWidth = 2.5;
        line(chx, -yy, 2 * u, -yy, 2 * u, -2 * u);
        line(chx, yy, 2 * u, yy, 2 * u, 2 * u);
        line(chx, 0, 2 * u, 0, 2 * u, yy);          // body tied to the source
        // arrow on the body lead: toward the channel for N, away from it for P
        if (pType) head(chx, 0, chx + 0.55 * u, 0, hs);
        else head(2 * u, 0, chx + 0.08 * u, 0, hs);
      } else {
        const chx = u, yy = 0.5 * u;
        line(0, 0, chx, 0);
        g.lineWidth = 4;
        line(chx, -0.72 * u, chx, 0.72 * u);
        g.lineWidth = 2.5;
        line(chx, -yy, 2 * u, -yy, 2 * u, -2 * u);
        line(chx, yy, 2 * u, yy, 2 * u, 2 * u);
        // arrow on the gate: toward the channel for N, away from it for P
        if (pType) head(chx, 0, 0.3 * u, 0, hs);
        else head(0, 0, chx - 2.5, 0, hs);
      }
    }
    g.restore();
    const names = fet ? ['g', 'd', 's'] : ['b', 'c', 'e'];
    const pins = { [names[0]]: at(0, 0), [names[1]]: at(2 * u, -2 * u), [names[2]]: at(2 * u, 2 * u) };
    if (o.i || o.v) {
      names.forEach((k) => {
        const i = o.i && num(o.i[k]);
        D.meterPin(g, pins[k][0], pins[k][1], { i: i === undefined ? undefined : -i, v: o.v ? o.v[k] : undefined });
      });
    }
    if (o.label) {
      // beside the body, on the side away from the control lead
      const c0 = at(cx, 0), p = at(cx + r + 7, 0);
      const dx = p[0] - c0[0], dy = p[1] - c0[1];
      if (Math.abs(dx) > Math.abs(dy)) D.label(g, o.label, p[0], p[1], { align: dx > 0 ? 'left' : 'right', size: o.labelSize || 13, color: o.labelColor, bold: true });
      else D.label(g, o.label, p[0], p[1] + (dy > 0 ? 7 : -7), { align: 'center', size: o.labelSize || 13, color: o.labelColor, bold: true });
    }
    return pins;
  };

  /** Potentiometer between (x1, y1) and (x2, y2) with a wiper on one side. o.pos (0…1) is where the
   *  wiper sits, measured from the first terminal; o.side (+1 or −1) picks the side of the wiper lead,
   *  which ends o.reach px (default 20) from the middle of the part: returned as `wiper` [x, y].
   *  o.ohms is the end-to-end resistance, o.label / o.value as for a resistor. For the multimeter the
   *  two halves are separate resistors: o.a = {v, i} for first terminal → wiper, o.b = {v, i} for
   *  wiper → second terminal (volts across, first end minus second; amps flowing that way). */
  D.pot = function (g, x1, y1, x2, y2, o = {}) {
    const t = T();
    const R = real(g);
    const pos = Math.max(0, Math.min(1, o.pos == null ? 0.5 : +o.pos));
    const side = o.side === 1 ? 1 : -1;
    const reach = o.reach || 20;
    let tipLocal = 0, len = 0;
    const m = between(g, x1, y1, x2, y2, o.len || 56, (b) => {
      len = b;
      tipLocal = b * (0.1 + 0.8 * pos);
      if (R) return RP.pot(g, b, pos, side, o, t);
      g.strokeStyle = o.color || t.wire;
      g.lineWidth = o.width || 2.5;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(0, 0);
      const n = 6;
      for (let i = 0; i < n; i++) {
        g.lineTo(((i + 0.25) * b) / n, i % 2 ? 8 : -8);
        g.lineTo(((i + 0.75) * b) / n, i % 2 ? -8 : 8);
      }
      g.lineTo(b, 0);
      g.stroke();
    }, o);
    const ux = Math.cos(m.ang), uy = Math.sin(m.ang), nx = -uy * side, ny = ux * side;
    const L = Math.hypot(x2 - x1, y2 - y1), lead = (L - m.b) / 2;
    const along = lead + tipLocal;
    const tip = [x1 + ux * along, y1 + uy * along];                  // on the axis, under the arrow
    const wiper = [m.mx + nx * reach, m.my + ny * reach];
    const edge = R ? 0 : 10;
    const from = [tip[0] + nx * (reach - 1), tip[1] + ny * (reach - 1)];
    if (!R) {
      strokeWire(g, [wiper, from], o);
      D.arrow(g, from[0], from[1], tip[0] + nx * edge, tip[1] + ny * edge, { color: o.color || t.wire, width: 2.5, head: 7 });
    } else strokeWire(g, [wiper, [m.mx + nx * 9, m.my + ny * 9]], o);
    // for the meter: two resistors that meet under the wiper, and the wiper lead down to that point
    const ohms = typeof o.ohms === 'number' && o.ohms >= 0 ? o.ohms : undefined;
    const half = (xa, ya, xb, yb, part, frac) => {
      const d = Math.hypot(xb - xa, yb - ya);
      if (!(d > 0.5)) return;
      mark(g, 'resistor', { mx: (xa + xb) / 2, my: (ya + yb) / 2, ang: m.ang, x1: xa, y1: ya, x2: xb, y2: yb }, d / 2, 10,
        Object.assign({ ohms: ohms === undefined ? undefined : ohms * frac }, part || {}), { pot: true });
    };
    half(x1, y1, tip[0], tip[1], o.a, pos);
    half(tip[0], tip[1], x2, y2, o.b, 1 - pos);
    noteWire(g, [wiper, from, tip], { v: o.vw });
    labelNear(g, m, Object.assign({}, o, { labelSide: -side }), R ? 27 : 20);
    return Object.assign(m, { wiper, tip, len });
  };

  /** Op-amp (or comparator) triangle. (x, y) = middle of the left edge; o.w, o.h size it (defaults 80 × 76).
   *  o.flip puts + on top; o.supplies:false hides the supply stubs; o.vcc labels them (+V / −V, a number
   *  means volts); o.label writes a name inside (e.g. 'U1'); o.fill / o.color override the theme.
   *  Returns pin positions { inM, inP, out, vPos, vNeg } (vPos / vNeg are the ends of the supply stubs). */
  D.opamp = function (g, x, y, o = {}) {
    const t = T();
    const w = o.w || 80, h = o.h || 76;
    const yTop = y - h / 4, yBot = y + h / 4;
    const yM = o.flip ? yBot : yTop, yP = o.flip ? yTop : yBot;
    const sz = Math.max(13, Math.min(18, h / 4.2));
    const f = 0.42, stub = o.stub || 14;
    const top = [x + f * w, y - (h / 2) * (1 - f)];
    const bot = [x + f * w, y + (h / 2) * (1 - f)];
    const vPos = [top[0], top[1] - stub], vNeg = [bot[0], bot[1] + stub];
    if (real(g)) RP.opamp(g, x, y, w, yM, yP, top, bot, sz, o);
    else {
      g.save();
      g.beginPath();
      g.moveTo(x, y - h / 2);
      g.lineTo(x + w, y);
      g.lineTo(x, y + h / 2);
      g.closePath();
      g.fillStyle = o.fill || t.panel;
      g.fill();
      g.strokeStyle = o.color || t.ink;
      g.lineWidth = 2.5;
      g.lineJoin = 'round';
      g.stroke();
      g.restore();
      D.label(g, '−', x + 12, yM, { align: 'center', size: sz, bold: true, color: t.neg });
      D.label(g, '+', x + 12, yP, { align: 'center', size: sz - 1, bold: true, color: t.pos });
      if (o.label) D.label(g, o.label, x + w * 0.36, y, { align: 'center', size: 11, color: t.muted });
    }
    if (o.supplies !== false) {
      D.wire(g, [top, vPos], { width: 2 });
      D.wire(g, [bot, vNeg], { width: 2 });
      if (o.vcc != null) {
        const lab = (s, v) => (typeof v === 'number' ? s + v + ' V' : String(v));
        const vp = Array.isArray(o.vcc) ? o.vcc[0] : o.vcc, vn = Array.isArray(o.vcc) ? o.vcc[1] : o.vcc;
        D.label(g, lab('+', vp), vPos[0] + 6, vPos[1] - 2, { size: 11, mono: true, color: t.pos });
        if (vn !== null && vn !== 0) D.label(g, lab('−', vn), vNeg[0] + 6, vNeg[1] + 2, { size: 11, mono: true, color: t.neg });
      }
    }
    return { inM: [x, yM], inP: [x, yP], out: [x + w, y], vPos, vNeg };
  };

  D.ground = function (g, x, y, o = {}) {
    noteGround(g, x, y);
    g.save();
    g.strokeStyle = o.color || T().wire;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x, y - 8); g.lineTo(x, y);
    g.moveTo(x - 12, y); g.lineTo(x + 12, y);
    g.moveTo(x - 7, y + 5); g.lineTo(x + 7, y + 5);
    g.moveTo(x - 2.5, y + 10); g.lineTo(x + 2.5, y + 10);
    g.stroke();
    g.restore();
  };

  /** Lamp with glow; brightness 0..1. */
  D.lamp = function (g, x, y, r, brightness = 0, o = {}) {
    const t = T();
    // its terminals are where the wires meet the bulb: the meter finds them
    mark(g, 'lamp', { mx: x, my: y, ang: 0 }, r, r, o, { r });
    if (real(g)) return RP.lamp(g, x, y, r, brightness, o);
    g.save();
    if (brightness > 0.02) {
      const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r * (2 + brightness * 2));
      gr.addColorStop(0, 'rgba(255,214,90,' + (0.75 * brightness) + ')');
      gr.addColorStop(1, 'rgba(255,214,90,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r * (2 + brightness * 2), 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = brightness > 0.02 ? 'rgba(255,220,120,' + (0.35 + 0.65 * brightness) + ')' : t.panel;
    g.strokeStyle = o.color || t.wire;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x + r * 0.7, y + r * 0.7);
    g.moveTo(x + r * 0.7, y - r * 0.7); g.lineTo(x - r * 0.7, y + r * 0.7);
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();
  };

  /* Record-only helpers, for a sim that paints a part itself: the multimeter sees it, nothing is drawn.
   * Like D.meterWire, they keep a branch connected and give the meter its values. */
  /** A meter face (letter 'mA', 'V', …) centered on (x, y): o {r, v, i, vac, iac, ohms}. Its terminals are
   * where its wires meet the circle of radius r. */
  D.meterFace = function (g, x, y, letter, o = {}) {
    const r = o.r || 15;
    mark(g, 'meter', { mx: x, my: y, ang: 0 }, r, r, o, { r, letter: String(letter) });
  };
  /** A two-terminal part from (x1, y1) to (x2, y2), with the same options as the part functions:
   * kind 'resistor', 'capacitor', 'inductor', 'diode' (o.led, o.zener), 'switch' (o.closed), 'lamp',
   * 'fuse' (o.blown; o.ohms for its small resistance, else the meter takes an intact fuse as 0 Ω) or
   * 'source' (o.type 'dc', 'ac' or 'current'; a DC source's + end is (x1, y1) unless o.flip). */
  D.meterPart = function (g, kind, x1, y1, x2, y2, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (!(L > 0)) return;
    const extra = kind === 'source' ? { type: o.type || 'dc' } : kind === 'diode' ? { led: !!o.led, zener: !!o.zener } : kind === 'fuse' ? { closed: !o.blown && o.ohms !== Infinity } : null;
    mark(g, kind, { mx: (x1 + x2) / 2, my: (y1 + y2) / 2, ang: Math.atan2(y2 - y1, x2 - x1), x1, y1, x2, y2 }, L / 2, o.across || 10, o, extra);
  };
  /** A lead of something the meter cannot see (a transistor, an op-amp, a chip, a supply rail) where it
   * meets a wire at (x, y): o.i amps flowing out of the lead into the wire (negative when the current
   * flows into the device), o.v its potential. tools/meter-check.js counts these currents at the node. */
  D.meterPin = function (g, x, y, o = {}) {
    if (!canRecord(g)) return;
    const c = g.canvas;
    pass(c);
    if (c.__elPins.length > 200) return;
    const M = g.getTransform();
    c.__elPins.push({ x: M.a * x + M.c * y + M.e, y: M.b * x + M.d * y + M.f, i: num(o.i), v: num(o.v) });
  };

  /** Round meter symbol with a letter (V, A, Ω). */
  D.meterSymbol = function (g, x, y, letter, o = {}) {
    const t = T();
    const r = o.r || 15;
    mark(g, 'meter', { mx: x, my: y, ang: 0 }, r, r, o, { r, letter: String(letter) });
    if (real(g)) return RP.meter(g, x, y, letter, o, r);
    g.save();
    g.fillStyle = t.simBg;
    g.strokeStyle = o.color || t.accent;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
    D.label(g, letter, x, y + 0.5, { align: 'center', bold: true, color: o.color || t.accent, size: 14 });
  };

  /** Seven-segment style LCD readout box (digital multimeter display). */
  D.lcd = function (g, x, y, w, h, text, o = {}) {
    const t = T();
    g.save();
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = o.bg || (t.dark ? '#0f2418' : '#dfe9d2');
    g.fill();
    g.strokeStyle = t.line;
    g.lineWidth = 1;
    g.stroke();
    g.restore();
    D.label(g, text, x + w - 8, y + h / 2 + 1, { align: 'right', mono: true, bold: true, size: o.size || Math.min(22, h * 0.55), color: o.color || (t.dark ? '#7df0a8' : '#1d3b22') });
    if (o.caption) D.label(g, o.caption, x + 8, y + h / 2, { size: 11, color: t.dark ? '#7df0a8' : '#1d3b22' });
  };

  /**
   * Oscilloscope screen.
   * D.scope(g, {x,y,w,h}, { divX:10, divY:8, traces:[{ fn:(t)=>v | points:[[t,v]], color, label }],
   *   tSpan: seconds across the screen, vPerDiv: [volts/div per trace or one number], offsetDiv, cursorT, title })
   */
  D.scope = function (g, r, o = {}) {
    const t = T();
    const divX = o.divX || 10;
    const divY = o.divY || 8;
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 8);
    g.fillStyle = t.scopeBg;
    g.fill();
    g.clip();
    // grid
    g.strokeStyle = t.scopeGrid;
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= divX; i++) {
      const x = Math.round(r.x + (i * r.w) / divX) + 0.5;
      g.moveTo(x, r.y); g.lineTo(x, r.y + r.h);
    }
    for (let j = 0; j <= divY; j++) {
      const y = Math.round(r.y + (j * r.h) / divY) + 0.5;
      g.moveTo(r.x, y); g.lineTo(r.x + r.w, y);
    }
    g.stroke();
    g.strokeStyle = t.scopeText;
    g.globalAlpha = 0.5;
    g.beginPath();
    g.moveTo(r.x, r.y + r.h / 2 + 0.5); g.lineTo(r.x + r.w, r.y + r.h / 2 + 0.5);
    g.moveTo(r.x + r.w / 2 + 0.5, r.y); g.lineTo(r.x + r.w / 2 + 0.5, r.y + r.h);
    g.stroke();
    g.globalAlpha = 1;
    const tSpan = o.tSpan || 1;
    const t0 = o.t0 || 0;
    (o.traces || []).forEach((tr, k) => {
      const vpd = Array.isArray(o.vPerDiv) ? o.vPerDiv[k] : tr.vPerDiv || o.vPerDiv || 1;
      const off = (tr.offsetDiv || 0) * (r.h / divY);
      const toY = (v) => r.y + r.h / 2 - off - (v / vpd) * (r.h / divY);
      g.strokeStyle = tr.color || [t.trace1, t.trace2, t.trace3, t.trace4][k % 4];
      g.lineWidth = tr.width || 2.2;
      g.shadowColor = g.strokeStyle;
      g.shadowBlur = t.dark ? 6 : 3;
      g.beginPath();
      if (tr.fn) {
        const N = Math.max(60, Math.floor(r.w / (tr.res || 1.5)));
        const limit = tr.until == null ? 1 : Math.max(0, Math.min(1, (tr.until - t0) / tSpan));
        for (let i = 0; i <= N * limit; i++) {
          const tt = t0 + (i / N) * tSpan;
          const x = r.x + (i / N) * r.w;
          const y = toY(tr.fn(tt));
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
      } else if (tr.points) {
        tr.points.forEach(([tt, v], i) => {
          const x = r.x + ((tt - t0) / tSpan) * r.w;
          const y = toY(v);
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        });
      }
      g.stroke();
      g.shadowBlur = 0;
      if (tr.label) D.label(g, tr.label, r.x + 8, r.y + 12 + k * 16, { size: 11, color: g.strokeStyle, mono: true, bold: true });
    });
    if (o.cursorT != null) {
      const x = r.x + ((o.cursorT - t0) / tSpan) * r.w;
      g.strokeStyle = t.scopeText;
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(x, r.y); g.lineTo(x, r.y + r.h);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
    if (o.footer) D.label(g, o.footer, r.x + r.w - 8, r.y + r.h - 10, { align: 'right', size: 11, mono: true, color: t.scopeText });
  };

  /**
   * Logic gate symbol. type: AND OR NOT BUF NAND NOR XOR XNOR. (x,y) is the top-left of a w×h box.
   * Returns pin positions {ins:[[x,y]...], out:[x,y]}. o: {inputs, fill, color, out (0/1 to color the output)}
   */
  D.gate = function (g, type, x, y, w = 70, h = 50, o = {}) {
    const t = T();
    type = String(type).toUpperCase();
    const n = o.inputs || (type === 'NOT' || type === 'BUF' ? 1 : 2);
    const inv = /^(NOT|NAND|NOR|XNOR)$/.test(type);
    const base = type.replace(/^N(?=AND|OR)/, '').replace('XNOR', 'XOR').replace('NOT', 'BUF');
    const bw = inv ? w - 10 : w; // body width without bubble
    g.save();
    g.lineWidth = 2.5;
    g.strokeStyle = o.color || t.ink;
    g.fillStyle = o.fill || t.panel;
    g.beginPath();
    if (base === 'AND') {
      g.moveTo(x, y);
      g.lineTo(x + bw - h / 2, y);
      g.arc(x + bw - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2);
      g.lineTo(x, y + h);
      g.closePath();
    } else if (base === 'OR' || base === 'XOR') {
      const xo = base === 'XOR' ? 7 : 0;
      g.moveTo(x + xo, y);
      g.quadraticCurveTo(x + xo + bw * 0.55, y, x + bw, y + h / 2);
      g.quadraticCurveTo(x + xo + bw * 0.55, y + h, x + xo, y + h);
      g.quadraticCurveTo(x + xo + bw * 0.25, y + h / 2, x + xo, y);
      g.closePath();
    } else {
      g.moveTo(x, y);
      g.lineTo(x + bw, y + h / 2);
      g.lineTo(x, y + h);
      g.closePath();
    }
    g.fill();
    g.stroke();
    if (base === 'XOR') {
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + bw * 0.25, y + h / 2, x, y + h);
      g.stroke();
    }
    if (inv) {
      g.beginPath();
      g.arc(x + bw + 5, y + h / 2, 5, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.restore();
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = n === 1 ? y + h / 2 : y + (h * (i + 1)) / (n + 1);
      let xx = x;
      if (base === 'OR' || base === 'XOR') {
        // point on the curved back edge (quadratic Bézier, control at 25 % of the body width)
        const f = (yy - y) / h;
        xx = x + (base === 'XOR' ? 7 : 0) + 2 * f * (1 - f) * bw * 0.25;
      }
      ins.push([xx, yy]);
    }
    if (o.label) D.label(g, o.label, x + w / 2 - 6, y + h + 14, { align: 'center', size: 11, color: t.muted });
    return { ins, out: [x + w, y + h / 2] };
  };

  /** Logic level wire coloring helper: returns color for 0/1/undefined. */
  D.levelColor = (v) => (v === 1 || v === true ? T().high : v === 0 || v === false ? T().low : T().muted);

  /** Small round LED indicator. */
  D.led = function (g, x, y, r, on, color) {
    const t = T();
    const c = color || t.high;
    g.save();
    if (on) {
      g.shadowColor = c;
      g.shadowBlur = 14;
    }
    g.fillStyle = on ? c : t.dark ? '#26303f' : '#d5dae3';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = t.line;
    g.lineWidth = 1;
    g.stroke();
    g.restore();
  };

  /**
   * Timing diagram. signals: [{name, values:[0,1,...] (one per slot) , color, bus: false, raw (name drawn as typed)}]
   * o: {slots, cursor (slot index, fractional ok), labelWidth, clockEdges: true}
   */
  D.timing = function (g, r, signals, o = {}) {
    const t = T();
    const lw = o.labelWidth || 58;
    const slots = o.slots || Math.max(...signals.map((s) => s.values.length));
    const rowH = r.h / signals.length;
    const sw = (r.w - lw) / slots;
    g.save();
    // slot grid
    g.strokeStyle = t.grid;
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= slots; i++) {
      const xx = Math.round(r.x + lw + i * sw) + 0.5;
      g.moveTo(xx, r.y); g.lineTo(xx, r.y + r.h);
    }
    g.stroke();
    signals.forEach((s, k) => {
      const top = r.y + k * rowH + rowH * 0.2;
      const bot = r.y + (k + 1) * rowH - rowH * 0.2;
      D.label(g, s.name, r.x + 4, (top + bot) / 2, { size: 12, bold: true, mono: true, raw: !!s.raw, color: s.color || t.ink });
      g.strokeStyle = s.color || t.trace2;
      g.lineWidth = 2.2;
      if (s.bus) {
        for (let i = 0; i < s.values.length; i++) {
          const x0 = r.x + lw + i * sw, x1 = x0 + sw;
          const changed = i === 0 || s.values[i] !== s.values[i - 1];
          const ends = i === s.values.length - 1 || s.values[i + 1] !== s.values[i];
          g.beginPath();
          g.moveTo(x0 + (changed ? 4 : 0), top);
          g.lineTo(x1 - (ends ? 4 : 0), top);
          if (ends) g.lineTo(x1, (top + bot) / 2);
          g.moveTo(x0 + (changed ? 4 : 0), bot);
          g.lineTo(x1 - (ends ? 4 : 0), bot);
          if (ends) g.lineTo(x1, (top + bot) / 2);
          if (changed) { g.moveTo(x0, (top + bot) / 2); g.lineTo(x0 + 4, top); g.moveTo(x0, (top + bot) / 2); g.lineTo(x0 + 4, bot); }
          g.stroke();
          if (changed && s.values[i] != null) D.label(g, String(s.values[i]), x0 + 7, (top + bot) / 2, { size: 11, mono: true, color: s.color || t.trace2 });
        }
        return;
      }
      g.beginPath();
      s.values.forEach((v, i) => {
        const x0 = r.x + lw + i * sw;
        const yy = v ? top : bot;
        if (v == null) return;
        if (i === 0) g.moveTo(x0, yy);
        else g.lineTo(x0, yy);
        g.lineTo(x0 + sw, yy);
      });
      g.stroke();
    });
    if (o.cursor != null) {
      const xx = r.x + lw + o.cursor * sw;
      g.strokeStyle = t.accent;
      g.lineWidth = 1.5;
      g.setLineDash([4, 3]);
      g.beginPath();
      g.moveTo(xx, r.y); g.lineTo(xx, r.y + r.h);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
    return { slotWidth: sw, labelWidth: lw };
  };

  /**
   * State-diagram bubble centered on (x, y). Returns {x, y, r} for D.transition.
   * o: {r = 26, label ('S_0', 'idle'), sub (second line, e.g. a Moore output 'Z = 1'), raw (label and sub as typed), active (accent
   *    highlight), dim, double (double ring, e.g. a final state), initial (angle in radians of a short
   *    entry arrow, true = from the left), color, fill, size}
   */
  D.state = function (g, x, y, o = {}) {
    const t = T();
    const r = o.r || 26;
    const col = o.active ? t.accent : o.color || t.ink;
    g.save();
    if (o.dim) g.globalAlpha = 0.45;
    if (o.active) {
      g.shadowColor = t.accent;
      g.shadowBlur = 12;
    }
    g.fillStyle = o.fill || t.panel;
    g.strokeStyle = col;
    g.lineWidth = o.active ? 3 : 2;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.stroke();
    if (o.double) {
      g.beginPath();
      g.arc(x, y, r - 5, 0, Math.PI * 2);
      g.stroke();
    }
    if (o.initial != null && o.initial !== false) {
      const a = o.initial === true ? Math.PI : o.initial;
      const L = Math.max(18, r * 0.9);
      D.arrow(g, x + Math.cos(a) * (r + L), y + Math.sin(a) * (r + L), x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1), { color: col, width: 2, head: 8 });
    }
    const size = o.size || Math.max(11, Math.min(15, r * 0.52));
    if (o.label != null) D.label(g, String(o.label), x, o.sub != null ? y - size * 0.45 : y, { align: 'center', size, bold: true, raw: o.raw, color: col });
    if (o.sub != null) D.label(g, String(o.sub), x, y + size * 0.72, { align: 'center', size: size * 0.82, mono: true, raw: o.raw, color: o.active ? t.accent : t.muted });
    g.restore();
    return { x, y, r };
  };

  /**
   * Transition arrow between two bubbles a and b ({x, y, r}, as D.state returns). A self-loop when a === b
   * (or same center). Returns {lx, ly}, the label position.
   * o: {label ('1/0', 'x'; raw: true draws it as typed), bend (0 = straight; ±0.1..0.6 curves to the left/right of a → b),
   *    loop (self-loop direction in radians, default −π/2 = above), active, dim, color, labelColor,
   *    labelSide (±1, straight arrows), size, dash, width}
   */
  D.transition = function (g, a, b, o = {}) {
    const t = T();
    const col = o.active ? t.accent : o.color || t.muted;
    const width = o.width || (o.active ? 3 : 2);
    const size = o.size || 12;
    const lcol = o.labelColor || (o.active ? t.accent : t.ink);
    g.save();
    if (o.dim) g.globalAlpha = 0.45;
    g.strokeStyle = g.fillStyle = col;
    g.lineWidth = width;
    if (o.dash) g.setLineDash(o.dash);
    let lx, ly, tip, dir;
    if (a === b || (a.x === b.x && a.y === b.y)) {
      const ang = o.loop == null ? -Math.PI / 2 : o.loop;
      const s0 = ang - 0.42, s1 = ang + 0.42;
      const p0 = [a.x + Math.cos(s0) * a.r, a.y + Math.sin(s0) * a.r];
      const p3 = [a.x + Math.cos(s1) * a.r, a.y + Math.sin(s1) * a.r];
      const k = a.r * 2.7;
      const c1 = [a.x + Math.cos(ang - 0.62) * k, a.y + Math.sin(ang - 0.62) * k];
      const c2 = [a.x + Math.cos(ang + 0.62) * k, a.y + Math.sin(ang + 0.62) * k];
      g.beginPath();
      g.moveTo(p0[0], p0[1]);
      g.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p3[0], p3[1]);
      g.stroke();
      tip = p3;
      dir = Math.atan2(p3[1] - c2[1], p3[0] - c2[0]);
      const apex = (2 * a.r * Math.cos(0.42) + 6 * k * Math.cos(0.62)) / 8; // distance of the loop's tip
      const far = apex + size * 0.75 + 2;
      lx = a.x + Math.cos(ang) * far;
      ly = a.y + Math.sin(ang) * far;
    } else {
      const dx = b.x - a.x, dy = b.y - a.y;
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L; // left normal of a → b (screen coordinates)
      const bend = o.bend || 0;
      const cx = (a.x + b.x) / 2 + nx * bend * L, cy = (a.y + b.y) / 2 + ny * bend * L;
      const aa = Math.atan2(cy - a.y, cx - a.x), ab = Math.atan2(cy - b.y, cx - b.x);
      const p0 = [a.x + Math.cos(aa) * a.r, a.y + Math.sin(aa) * a.r];
      const p2 = [b.x + Math.cos(ab) * b.r, b.y + Math.sin(ab) * b.r];
      dir = Math.atan2(p2[1] - cy, p2[0] - cx);
      const head = 9;
      const end = [p2[0] - Math.cos(dir) * head * 0.8, p2[1] - Math.sin(dir) * head * 0.8];
      g.beginPath();
      g.moveTo(p0[0], p0[1]);
      if (bend) g.quadraticCurveTo(cx, cy, end[0], end[1]);
      else g.lineTo(end[0], end[1]);
      g.stroke();
      tip = p2;
      const mx = 0.25 * p0[0] + 0.5 * cx + 0.25 * p2[0], my = 0.25 * p0[1] + 0.5 * cy + 0.25 * p2[1];
      const side = bend ? Math.sign(bend) : o.labelSide || 1;
      const off = size * 0.9 + 4;
      lx = mx + nx * off * side;
      ly = my + ny * off * side;
    }
    g.setLineDash([]);
    const head = 9;
    g.beginPath();
    g.moveTo(tip[0], tip[1]);
    g.lineTo(tip[0] - head * Math.cos(dir - 0.42), tip[1] - head * Math.sin(dir - 0.42));
    g.lineTo(tip[0] - head * Math.cos(dir + 0.42), tip[1] - head * Math.sin(dir + 0.42));
    g.closePath();
    g.fill();
    if (o.label != null && o.label !== '') {
      D.label(g, String(o.label), lx, ly, { align: 'center', size, mono: true, raw: o.raw, bold: !!o.active, color: lcol, bg: t.simBg || t.panel, pad: 2 });
    }
    g.restore();
    return { lx, ly };
  };

  /** Plot axes with ticks; returns mapping functions. o: {x: [min, max], y: [min, max], ticksX, ticksY, fmtX, fmtY,
   * xLabel, yLabel, grid, tickLabels, crossX, crossY, tickPad (gap between the y tick labels and the plot, default 5)}. */
  D.axes = function (g, r, o = {}) {
    const t = T();
    const [x0, x1] = o.x || [0, 1];
    const [y0, y1] = o.y || [0, 1];
    const X = (v) => r.x + ((v - x0) / (x1 - x0)) * r.w;
    const Y = (v) => r.y + r.h - ((v - y0) / (y1 - y0)) * r.h;
    g.save();
    if (o.grid !== false) {
      g.strokeStyle = t.grid;
      g.lineWidth = 1;
      g.beginPath();
      const nx = o.ticksX || 5, ny = o.ticksY || 4;
      for (let i = 0; i <= nx; i++) { const xx = Math.round(r.x + (i * r.w) / nx) + 0.5; g.moveTo(xx, r.y); g.lineTo(xx, r.y + r.h); }
      for (let j = 0; j <= ny; j++) { const yy = Math.round(r.y + (j * r.h) / ny) + 0.5; g.moveTo(r.x, yy); g.lineTo(r.x + r.w, yy); }
      g.stroke();
    }
    g.strokeStyle = t.muted;
    g.lineWidth = 1.5;
    g.beginPath();
    // the axes cross at (0, 0) unless o.crossX / o.crossY say otherwise (a log axis has no zero)
    const ax = Math.max(r.x, Math.min(r.x + r.w, X(o.crossX != null ? o.crossX : 0)));
    const ay = Math.max(r.y, Math.min(r.y + r.h, Y(o.crossY != null ? o.crossY : 0)));
    g.moveTo(r.x, ay); g.lineTo(r.x + r.w, ay);
    g.moveTo(ax, r.y); g.lineTo(ax, r.y + r.h);
    g.stroke();
    g.restore();
    const nx = o.ticksX || 5, ny = o.ticksY || 4;
    if (o.tickLabels !== false) {
      for (let i = 0; i <= nx; i++) {
        const v = x0 + ((x1 - x0) * i) / nx;
        D.label(g, o.fmtX ? o.fmtX(v) : EL.util.sig(v, 3), r.x + (i * r.w) / nx, r.y + r.h + 12, { align: 'center', size: 10.5, color: t.muted, mono: true });
      }
      for (let j = 0; j <= ny; j++) {
        const v = y0 + ((y1 - y0) * j) / ny;
        D.label(g, o.fmtY ? o.fmtY(v) : EL.util.sig(v, 3), r.x - (o.tickPad == null ? 5 : o.tickPad), r.y + r.h - (j * r.h) / ny, { align: 'right', size: 10.5, color: t.muted, mono: true });
      }
    }
    if (o.xLabel) D.label(g, o.xLabel, r.x + r.w, r.y + r.h + 27, { align: 'right', size: 12, color: t.muted });
    if (o.yLabel) D.label(g, o.yLabel, r.x + 2, r.y - 10, { size: 12, color: t.muted });
    return { X, Y };
  };

  /** Plot a function or point list inside axes mapping. */
  D.plot = function (g, map, pts, o = {}) {
    g.save();
    g.strokeStyle = o.color || T().accent;
    g.lineWidth = o.width || 2.2;
    if (o.dash) g.setLineDash(o.dash);
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(map.X(x), map.Y(y)) : g.moveTo(map.X(x), map.Y(y))));
    g.stroke();
    g.restore();
  };
})();
