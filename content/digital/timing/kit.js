/* Timing circuits (multivibrators, the 555, one-shots, clock oscillators, power-on reset, counter ICs):
 * helpers shared by the sims of content/digital/timing, exposed as EL.timingKit.
 * Colors are read from the theme at draw time, so everything follows light, dark and sepia.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const OK = EL.oa3Kit;
  const BK = EL.blocksKit;
  const K = (EL.timingKit = {});

  K.alpha = OK.alpha;
  K.eseries = OK.eseries;
  K.nearestIndex = OK.nearestIndex;
  K.num = OK.num;
  K.eng = OK.eng;
  K.clamp = OK.clamp;
  K.timeDiv = OK.timeDiv;
  K.dashed = OK.dashed;
  K.svg = OK.svg;
  K.seg7 = BK.seg7;
  K.SEG = BK.SEG;
  K.panel = BK.panel;
  K.pill = BK.tag;
  K.lbl = BK.lbl;
  K.narrator = BK.narrator;

  /**
   * A trace color made dark enough to read as text (or a thin line) on the light and sepia sim backgrounds.
   * The scope colors are chosen for a dark screen; on a light panel yellow and cyan are too pale. In the dark
   * theme the color is returned unchanged. f = how far to move toward black (default 0.5).
   */
  K.pen = function (color, f) {
    const T = EL.theme();
    if (T.dark || !color) return color;
    let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color).trim());
    let rgb = null;
    let a = 1;
    if (m) {
      const hx = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
      rgb = [0, 2, 4].map((i) => parseInt(hx.slice(i, i + 2), 16));
    } else if ((m = /^rgba?\(([^)]+)\)$/i.exec(String(color).trim()))) {
      const parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
      if (parts.length >= 3 && parts.every((v) => isFinite(v))) {
        rgb = parts.slice(0, 3);
        if (parts.length > 3) a = parts[3];
      }
    }
    if (!rgb) return T.ink;
    const k = 1 - (f == null ? 0.5 : f);
    const c = rgb.map((v) => Math.round(v * k));
    return a < 1 ? 'rgba(' + c.join(', ') + ', ' + a + ')' : 'rgb(' + c.join(', ') + ')';
  };

  /** Small label on a translucent background, readable over drawings. */
  K.tag = function (g, text, x, y, o) {
    const T = EL.theme();
    return D.label(g, text, x, y, Object.assign({ size: 11, bg: K.alpha(T.simBg, 0.86), pad: 2 }, o || {}));
  };

  /* ------------------------------------------------------------------ timing formulas */
  const LN2 = Math.log(2);
  const LN3 = Math.log(3);
  K.LN2 = LN2;
  K.LN3 = LN3;

  /**
   * Steady-state timing of a 555 astable (R_A from V_CC to DISCH, R_B from DISCH to THRES/TRIG, C to ground).
   * p: {RA, RB, C, vcc, cv (control-pin voltage, null = internal 2/3 V_CC), diode (diode across R_B), vd (its drop),
   *     td (extra delay per transition, s)}
   * Charging runs from the lower threshold V_CV/2 toward V_CC through R_A + R_B (or through R_A and the diode),
   * discharging from V_CV toward 0 V through R_B.
   */
  K.astable = function (p) {
    const vcc = p.vcc || 5;
    const vUp = p.cv != null ? p.cv : (2 * vcc) / 3;
    const vLo = vUp / 2;
    const vd = p.diode ? (p.vd == null ? 0.65 : p.vd) : 0;
    const Rch = p.diode ? p.RA : p.RA + p.RB;
    const top = vcc - vd; // what the capacitor charges toward
    const ok = top > vUp && vUp > 0;
    const td = p.td || 0;
    const tH = ok ? Rch * p.C * Math.log((top - vLo) / (top - vUp)) + td : Infinity;
    const tL = p.RB * p.C * Math.log(vUp / vLo) + td;
    const T = tH + tL;
    // the very first high time after switch-on: C starts from 0 V
    const tFirst = ok ? Rch * p.C * Math.log(top / (top - vUp)) + td : Infinity;
    return { vUp, vLo, tH, tL, T, f: 1 / T, duty: tH / T, tFirst, ok, Rch, top };
  };

  /** The textbook (0.693) astable figures, for comparison. */
  K.astableIdeal = function (RA, RB, C, diode) {
    const tH = LN2 * (diode ? RA : RA + RB) * C;
    const tL = LN2 * RB * C;
    return { tH, tL, T: tH + tL, f: 1 / (tH + tL), duty: tH / (tH + tL) };
  };

  /** 555 monostable pulse width: C charges from 0 to 2/3 V_CC through R, t = RC ln 3 ≈ 1.1RC. */
  K.mono555 = (R, C) => R * C * LN3;

  /**
   * Schmitt-inverter RC oscillator: R from the output back to the input, C from the input to ground.
   * The output is V_OH while C charges from V_T− to V_T+, and V_OL while it falls back.
   */
  K.schmittOsc = function (R, C, vtp, vtm, voh, vol) {
    vol = vol || 0;
    const tH = R * C * Math.log((voh - vtm) / (voh - vtp));
    const tL = R * C * Math.log((vtp - vol) / (vtm - vol));
    return { tH, tL, T: tH + tL, f: 1 / (tH + tL), duty: tH / (tH + tL) };
  };

  /** Time for an RC node to move from v0 toward vf until it reaches v1. */
  K.rcTime = (tau, v0, vf, v1) => tau * Math.log((vf - v0) / (vf - v1));

  /* ------------------------------------------------------------------ signal rows (a logic-analyzer view) */
  /**
   * K.rows(g, r, rows, o): one strip per signal over the window o.t0…o.t1.
   * rows: [{name, color, fn(t) → value, kind: 'd' (0/1, or null for unknown) | 'a' (analog), lo, hi,
   *         levels:[{v, label}] (dashed lines on analog rows), hl(t) → true where the trace is to be marked}]
   * o: {t0, t1, labelW, cursor (time), grid (time step), shade:[{a, b, color}], hlColor, gap}
   * Returns {X(t), x0, w, rowY(i), rh}.
   */
  K.rows = function (g, r, rows, o) {
    const T = EL.theme();
    const lw = o.labelW == null ? 64 : o.labelW;
    const x0 = r.x + lw;
    const w = Math.max(20, r.w - lw - 8);
    const t0 = o.t0, t1 = o.t1;
    const X = (t) => x0 + ((t - t0) / (t1 - t0)) * w;
    const rh = r.h / rows.length;
    K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.alpha(T.panel, T.dark ? 0.55 : 0.6) });
    g.save();
    g.beginPath();
    g.rect(x0, r.y + 1, w, r.h - 2);
    g.clip();
    (o.shade || []).forEach((s) => {
      g.fillStyle = s.color;
      g.fillRect(X(s.a), r.y, X(s.b) - X(s.a), r.h);
    });
    if (o.grid) {
      g.strokeStyle = T.grid;
      g.lineWidth = 1;
      g.beginPath();
      for (let tt = Math.ceil(t0 / o.grid) * o.grid; tt <= t1; tt += o.grid) {
        const x = Math.round(X(tt)) + 0.5;
        g.moveTo(x, r.y);
        g.lineTo(x, r.y + r.h);
      }
      g.stroke();
    }
    const N = Math.max(100, Math.round(w));
    rows.forEach((row, i) => {
      const yTop = r.y + i * rh + rh * 0.22;
      const yBot = r.y + (i + 1) * rh - rh * 0.2;
      const col = row.color ? K.pen(row.color, 0.28) : T.digital; // a little darker on light backgrounds
      if (i) {
        g.strokeStyle = K.alpha(T.line, 0.6);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x0, Math.round(r.y + i * rh) + 0.5);
        g.lineTo(x0 + w, Math.round(r.y + i * rh) + 0.5);
        g.stroke();
      }
      const lo = row.lo == null ? 0 : row.lo;
      const hi = row.hi == null ? 1 : row.hi;
      const Y = (v) => yBot - ((v - lo) / (hi - lo)) * (yBot - yTop);
      if (row.levels) {
        row.levels.forEach((L) => {
          K.dashed(g, x0, Y(L.v), x0 + w, Y(L.v), K.alpha(T.warn, 0.85), [5, 4], 1.1);
          if (L.label) D.label(g, L.label, x0 + w - 4, Y(L.v) + (L.below ? 8 : -7), { align: 'right', size: 9.5, bold: true, color: T.warn, bg: K.alpha(T.simBg, 0.7), pad: 1 });
        });
      }
      // highlighted stretches (spikes, glitches)
      if (row.hl) {
        g.fillStyle = K.alpha(o.hlColor || T.bad, T.dark ? 0.32 : 0.22);
        let a = null;
        for (let k = 0; k <= N; k++) {
          const tt = t0 + ((t1 - t0) * k) / N;
          const on = !!row.hl(tt);
          if (on && a == null) a = tt;
          if ((!on || k === N) && a != null) {
            const xa = X(a) - 2, xb = X(tt) + 2;
            g.fillRect(xa, yTop - 4, Math.max(4, xb - xa), yBot - yTop + 8);
            a = null;
          }
        }
      }
      g.strokeStyle = col;
      g.lineWidth = row.width || 2;
      g.beginPath();
      let prev = null;
      let started = false;
      for (let k = 0; k <= N; k++) {
        const tt = t0 + ((t1 - t0) * k) / N;
        const v = row.fn(tt);
        const x = x0 + (w * k) / N;
        if (v == null) {
          started = false;
          prev = null;
          continue;
        }
        const y = row.kind === 'a' ? Y(K.clamp(v, lo, hi)) : v ? yTop : yBot;
        if (!started) {
          g.moveTo(x, y);
          started = true;
        } else if (row.kind !== 'a' && prev != null && prev !== y) {
          g.lineTo(x, prev);
          g.lineTo(x, y);
        } else g.lineTo(x, y);
        prev = y;
      }
      g.stroke();
      // unknown stretches: hatched band
      if (row.kind !== 'a') {
        g.fillStyle = K.alpha(T.muted, 0.18);
        for (let k = 0; k < N; k++) {
          const tt = t0 + ((t1 - t0) * k) / N;
          if (row.fn(tt) == null) g.fillRect(x0 + (w * k) / N, yTop, w / N + 0.5, yBot - yTop);
        }
      }
    });
    if (o.cursor != null && o.cursor >= t0 && o.cursor <= t1) {
      g.strokeStyle = T.accent;
      g.lineWidth = 1.5;
      g.setLineDash([4, 3]);
      g.beginPath();
      g.moveTo(X(o.cursor), r.y);
      g.lineTo(X(o.cursor), r.y + r.h);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
    rows.forEach((row, i) => {
      const yc = r.y + (i + 0.5) * rh;
      K.lbl(g, row.name, r.x + 8, yc, { size: row.nameSize || 11.5, bold: true, color: row.color ? K.pen(row.color) : T.ink });
    });
    return { X, x0, w, rh, rowY: (i) => r.y + (i + 0.5) * rh };
  };

  /** Rolling record of samples [t, ...values], trimmed to the last `span` seconds. */
  K.history = function (span) {
    const H = { pts: [], span };
    H.push = (row) => {
      H.pts.push(row);
      const lim = row[0] - H.span * 1.05;
      let cut = 0;
      while (cut < H.pts.length - 2 && H.pts[cut][0] < lim) cut++;
      if (cut > 200) H.pts.splice(0, cut);
    };
    H.clear = () => (H.pts.length = 0);
    return H;
  };

  /** Value of column k of history H at time t (step-wise; null before the record starts). */
  K.histAt = function (H, t, k) {
    const P = H.pts;
    if (!P.length || t < P[0][0]) return null;
    let lo = 0, hi = P.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (P[m][0] <= t) lo = m;
      else hi = m;
    }
    return P[hi][0] <= t ? P[hi][k] : P[lo][k];
  };

  /** A painted (meter-invisible) polyline: wiring inside a chip. */
  K.line = function (g, pts, color, width, dash) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = width || 1.6;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  };

  /** Painted zig-zag resistor between two points (inside a chip). */
  K.zig = function (g, x1, y1, x2, y2, color, len) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const b = Math.min(L, len || 26);
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const nx = -uy, ny = ux;
    const a = (L - b) / 2;
    const pts = [[x1, y1], [x1 + ux * a, y1 + uy * a]];
    const n = 6;
    for (let k = 1; k < n * 2; k += 2) {
      const s = a + (b * k) / (n * 2);
      const side = (k >> 1) % 2 ? -1 : 1;
      pts.push([x1 + ux * s + nx * 4.5 * side, y1 + uy * s + ny * 4.5 * side]);
    }
    pts.push([x1 + ux * (a + b), y1 + uy * (a + b)], [x2, y2]);
    K.line(g, pts, color, 1.6);
  };

  /** Painted comparator triangle pointing right; returns its pins {p (+ in), m (− in), out}. */
  K.comp = function (g, x, y, w, h, o) {
    const T = EL.theme();
    o = o || {};
    g.save();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y + h / 2);
    g.lineTo(x, y + h);
    g.closePath();
    g.fillStyle = o.fill || T.panel;
    g.fill();
    g.strokeStyle = o.color || T.ink;
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();
    const yA = y + h * 0.28, yB = y + h * 0.72;
    const topPlus = o.plusTop !== false;
    D.label(g, topPlus ? '+' : '−', x + 7, yA, { align: 'center', size: 11, bold: true, color: T.ink });
    D.label(g, topPlus ? '−' : '+', x + 7, yB, { align: 'center', size: 11, bold: true, color: T.ink });
    return topPlus ? { p: [x, yA], m: [x, yB], out: [x + w, y + h / 2] } : { m: [x, yA], p: [x, yB], out: [x + w, y + h / 2] };
  };

  /** Logic-level color for a painted wire: high, low or neutral. */
  K.lvl = (v) => {
    const T = EL.theme();
    return v == null ? T.wire : v ? T.high : T.low;
  };

  /** Format a time with an engineering prefix. */
  K.fs = (t) => (isFinite(t) ? EL.util.fmt(t, 's', { notation: 'engineering', digits: 3 }) : '—');
  K.fhz = (f) => (isFinite(f) && f > 0 ? EL.util.fmt(f, 'Hz', { notation: 'engineering', digits: 3 }) : '—');
})();
