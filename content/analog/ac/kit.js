/* AC & Reactive Circuits — small helpers shared by the sims of this area.
 * Exposed as EL.acKit so the sim files in content/analog/ac/ can share them.
 * Everything here is theme-aware: colours are read from EL.theme() at draw time.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = (EL.acKit = {});

  /** Colour with alpha, from '#rgb', '#rrggbb' or 'rgb(...)' strings. */
  K.alpha = function (col, a) {
    col = String(col || '').trim();
    let m = col.match(/^#([0-9a-f]{3})$/i);
    if (m) col = '#' + m[1].split('').map((ch) => ch + ch).join('');
    m = col.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
    if (m) return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')';
    m = col.match(/^rgba?\(([^)]+)\)/i);
    if (m) {
      const p = m[1].split(',').map((s) => s.trim());
      return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
    }
    return col;
  };

  /** Values of the 1-2-5 sequence between lo and hi (inclusive). */
  K.seq125 = function (lo, hi) {
    const out = [];
    for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)) + 1; e++) {
      [1, 2, 5].forEach((m) => {
        const v = Number((m * Math.pow(10, e)).toPrecision(3));
        if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
      });
    }
    return out;
  };

  /** Smallest 1-2-5 value that is >= x. */
  K.niceCeil = function (x) {
    if (!(x > 0) || !isFinite(x)) return 1;
    const e = Math.floor(Math.log10(x));
    for (const m of [1, 2, 5, 10]) {
      const v = Number((m * Math.pow(10, e)).toPrecision(3));
      if (v >= x * 0.9999) return v;
    }
    return Math.pow(10, e + 1);
  };

  /** Standard E-series values between lo and hi. */
  K.eseries = function (lo, hi, series) {
    const base = EL.util.E[series || 'E12'] || EL.util.E.E12;
    const out = [];
    for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)); e++) {
      base.forEach((b) => {
        const v = Number((b * Math.pow(10, e)).toPrecision(3));
        if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
      });
    }
    return out;
  };

  /** Index of the list entry closest to v (compared on a log scale). */
  K.nearestIndex = function (list, v) {
    let best = 0;
    let bd = Infinity;
    list.forEach((x, i) => {
      const d = Math.abs(Math.log(Math.max(1e-30, x) / Math.max(1e-30, v)));
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };

  /** Rounded instrument panel; o: {title, fill, r} */
  K.panel = function (g, x, y, w, h, o) {
    o = o || {};
    const T = EL.theme();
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

  /** Small label with a translucent background so it stays readable over drawings. */
  K.tag = function (g, text, x, y, o) {
    const T = EL.theme();
    return D.label(g, text, x, y, Object.assign({ size: 11.5, bg: K.alpha(T.simBg, 0.86), pad: 2 }, o || {}));
  };

  /** Dashed line helper. */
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

  /** Double-headed arrow (for brackets such as the period T or Vp-p). */
  K.dim = function (g, x1, y1, x2, y2, color, head) {
    D.arrow(g, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2, { color, width: 1.4, head: head || 7 });
    D.arrow(g, (x1 + x2) / 2, (y1 + y2) / 2, x1, y1, { color, width: 1.4, head: head || 7 });
  };

  /** A jagged glowing spark between two points; k (0..1) = intensity. */
  K.spark = function (g, x1, y1, x2, y2, k) {
    const T = EL.theme();
    if (k <= 0) return;
    const n = 7;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const nx = -(y2 - y1) / (len || 1);
    const ny = (x2 - x1) / (len || 1);
    g.save();
    // halo
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const hr = 46 * k + 14;
    const gr = g.createRadialGradient(cx, cy, 1, cx, cy, hr);
    gr.addColorStop(0, K.alpha('#ffffff', 0.9 * k));
    gr.addColorStop(0.25, K.alpha(T.glow, 0.75 * k));
    gr.addColorStop(1, K.alpha(T.glow, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, hr, 0, Math.PI * 2);
    g.fill();
    for (let pass = 0; pass < 2; pass++) {
      g.strokeStyle = pass ? '#ffffff' : K.alpha(T.glow, 0.95);
      g.lineWidth = pass ? 1.3 : 3.6 * k + 1;
      g.shadowColor = T.glow;
      g.shadowBlur = pass ? 0 : 12;
      g.beginPath();
      g.moveTo(x1, y1);
      for (let i = 1; i < n; i++) {
        const f = i / n;
        const j = (Math.random() - 0.5) * 12 * k;
        g.lineTo(x1 + (x2 - x1) * f + nx * j, y1 + (y2 - y1) * f + ny * j);
      }
      g.lineTo(x2, y2);
      g.stroke();
    }
    g.restore();
  };

  /** Exact first-order step: value relaxing toward `target` with time constant tau. */
  K.relax = (v, target, dt, tau) => target + (v - target) * Math.exp(-dt / Math.max(1e-15, tau));

  /** Format an angle in degrees for display (−180..180 style kept as given). */
  K.deg = (d) => Math.round(d) + '°';

  /** Linear interpolation inside a list of [t, ...values] rows; returns the row values at time t (or null). */
  K.sample = function (rows, t, col) {
    if (!rows || !rows.length) return null;
    if (t < rows[0][0] || t > rows[rows.length - 1][0]) return null;
    let lo = 0;
    let hi = rows.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (rows[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    const a = rows[lo];
    const b = rows[hi];
    if (b[0] === a[0]) return b[col];
    const f = (t - a[0]) / (b[0] - a[0]);
    return a[col] + (b[col] - a[col]) * f;
  };
})();
