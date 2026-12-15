/* Network analysis (DC) — shared helpers for the sims of content/analog/networks/.
 * Exposed as EL.netKit:
 *   colour helpers, fixed-precision engineering labels, E-series sliders, small drawing helpers
 *   (panel, knock-out, tagged label, current-source symbol, meter badge) and a modified-nodal-analysis
 *   solver for resistor networks with voltage and current sources.
 * Everything is theme-aware: colours are read from EL.theme() at draw time.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = (EL.netKit = EL.netKit || {});

  /* ------------------------------------------------------------ colours */
  function rgb(c) {
    c = String(c || '').trim();
    if (c[0] === '#') {
      if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    }
    const m = c.match(/[\d.]+/g);
    return m && m.length >= 3 ? m.slice(0, 3).map(Number) : [128, 128, 128];
  }
  K.alpha = (c, a) => 'rgba(' + rgb(c).join(',') + ',' + a + ')';
  K.mix = (a, b, t) => {
    const A = rgb(a);
    const B = rgb(b);
    t = Math.max(0, Math.min(1, t));
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  };
  K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.ease = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p));

  /* ------------------------------------------------------------ numbers */
  const PFX = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  /** Engineering label with a fixed number of significant digits: eng(0.0048,'A') -> "4.80 mA". */
  K.eng = function (v, unit, digits) {
    digits = digits || 3;
    unit = unit || '';
    if (!isFinite(v)) return (v > 0 ? '∞' : '−∞') + ' ' + unit;
    const a = Math.abs(v);
    if (a < 1e-12) return '0 ' + unit;
    for (const [f, p] of PFX) {
      if (a >= f * 0.9995) {
        let s = (v / f).toPrecision(digits);
        if (s.indexOf('e') >= 0) s = String(Number(s));
        return s.replace('-', '−') + ' ' + p + unit;
      }
    }
    return v.toExponential(2) + ' ' + unit;
  };
  /** Short engineering label that drops trailing zeros: 4.80 mA -> "4.8 mA". */
  K.short = (v, unit, digits) => {
    const s = K.eng(v, unit, digits || 3);
    return s.replace(/^([−\d]+\.\d*?)0+(\s)/, '$1$2').replace(/\.(\s)/, '$1');
  };
  K.ohm = (v) => (v === Infinity ? '∞ Ω' : U.fmt(v, 'Ω', { notation: 'engineering', digits: 3 }));
  K.ohm4 = (v) => (v === Infinity ? '∞ Ω' : U.fmt(v, 'Ω', { notation: 'engineering', digits: 4 }));
  K.par = (a, b) => (a === Infinity ? b : b === Infinity ? a : a + b === 0 ? 0 : (a * b) / (a + b));

  /** Standard E-series values between min and max (ohms). */
  K.eValues = function (min, max, series) {
    const base = U.E[series || 'E12'] || U.E.E12;
    const out = [];
    for (let dec = 1; dec <= 1e7; dec *= 10) {
      base.forEach((b) => {
        const v = Math.round(b * dec * 100) / 100;
        if (v >= min - 1e-9 && v <= max + 1e-9) out.push(v);
      });
    }
    return out;
  };

  /**
   * A slider that steps through a list of values (E-series resistors by default).
   * o: {label, min, max, value, series, values, unit, fmt, onInput}
   * Returns the control element with .snap(v), .setValue(v) -> snapped value.
   */
  K.listSlider = function (ctx, o) {
    const vals = o.values || K.eValues(o.min, o.max, o.series);
    const idx = (v) => {
      let best = 0;
      vals.forEach((x, i) => {
        const d = x > 0 && v > 0 ? Math.abs(Math.log(x / v)) : Math.abs(x - v);
        const db = vals[best] > 0 && v > 0 ? Math.abs(Math.log(vals[best] / v)) : Math.abs(vals[best] - v);
        if (d < db) best = i;
      });
      return best;
    };
    const fmt = o.fmt || ((v) => U.ohm(v));
    const w = ctx.slider({
      label: o.label, min: 0, max: vals.length - 1, step: 1, value: idx(o.value),
      fmt: (i) => fmt(vals[Math.round(i)]),
      onInput: (i) => o.onInput(vals[Math.round(i)]),
    });
    w.snap = (v) => vals[idx(v)];
    w.setValue = (v) => {
      w.set(idx(v));
      return vals[idx(v)];
    };
    w.values = vals;
    return w;
  };

  /* ------------------------------------------------------------ drawing */
  K.panel = function (g, r, T, o) {
    o = o || {};
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, o.radius || 10);
    g.fillStyle = o.fill || T.panel;
    g.fill();
    g.strokeStyle = o.stroke || T.line;
    g.lineWidth = o.width || 1;
    if (o.dash) g.setLineDash(o.dash);
    g.stroke();
    g.restore();
  };
  /** Erase the background under a component so wires and flow marks do not show through. */
  K.knock = function (g, x, y, w, h, T) {
    g.save();
    g.fillStyle = T.simBg;
    g.fillRect(x - w / 2, y - h / 2, w, h);
    g.restore();
  };
  /** Label on a translucent background pill. */
  K.tag = (g, text, x, y, o, T) => D.label(g, text, x, y, Object.assign({ bg: K.alpha(T.simBg, 0.9), pad: 2 }, o || {}));
  /** Width of a label in px (handles _{sub}). */
  K.textW = function (g, text, size, bold, mono) {
    const T = EL.theme();
    let w = 0;
    g.save();
    String(text).replace(/([^_]+)|_\{([^}]*)\}|_(.)/g, (m, a, b, c) => {
      const sub = !a;
      g.font = (bold ? '600 ' : '') + (sub ? size * 0.72 : size) + 'px ' + (mono ? T.mono : T.font);
      w += g.measureText(a || b || c).width;
    });
    g.restore();
    return w;
  };
  /** Flow-marker speed (px/s) for a current in amperes: grows with |I| but compressed. */
  K.speedFor = (I) => {
    const a = Math.abs(I);
    return a > 1e-9 ? Math.min(240, 20 * (1 + Math.log2(1 + a / 0.4e-3))) : 0;
  };

  /**
   * Ideal current source between two terminals: a circle with an arrow pointing from (x1,y1)
   * towards (x2,y2) — the direction the source pushes current. o: {r, color, label, value, v1, v2, amps, v}
   * v1 / v2: potentials of the two terminals above 0 V, given to the lead wires for the multimeter.
   * amps: the source current. With it the source is recorded for the multimeter (it is painted here, so
   * the meter would otherwise see a gap and lose its current); v is then the voltage across it,
   * first terminal minus second.
   */
  K.currentSource = function (g, x1, y1, x2, y2, o) {
    o = o || {};
    const T = EL.theme();
    const r = o.r || 15;
    const L = Math.hypot(x2 - x1, y2 - y1);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const lead = Math.max(0, (L - 2 * r) / 2);
    const col = o.color || T.wire;
    D.wire(g, [[x1, y1], [x1 + Math.cos(ang) * lead, y1 + Math.sin(ang) * lead]], { color: col, v: o.v1 });
    D.wire(g, [[x2 - Math.cos(ang) * lead, y2 - Math.sin(ang) * lead], [x2, y2]], { color: col, v: o.v2 });
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    g.save();
    g.fillStyle = T.simBg;
    g.strokeStyle = col;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
    const dx = Math.cos(ang) * r * 0.62;
    const dy = Math.sin(ang) * r * 0.62;
    D.arrow(g, cx - dx, cy - dy, cx + dx, cy + dy, { color: col, width: 2, head: 7 });
    if (o.amps != null && D.meterPart) D.meterPart(g, 'source', x1, y1, x2, y2, { type: 'current', amps: o.amps, i: o.amps, v: o.v, across: r });
    return { cx, cy };
  };

  /** Round meter symbol (V, A, G, mV…) with an optional reading tag beside it. */
  K.meterBadge = function (g, x, y, letter, o) {
    o = o || {};
    const T = EL.theme();
    D.meterSymbol(g, x, y, letter, { r: o.r || 15, color: o.color || T.accent });
  };

  /** A small digital meter: body, LCD and a caption. Returns its rect. */
  K.dmm = function (g, x, y, w, h, text, o) {
    o = o || {};
    const T = EL.theme();
    g.save();
    D.roundRect(g, x, y, w, h, 8);
    g.fillStyle = T.dark ? '#2a3140' : '#3a4152';
    g.fill();
    g.strokeStyle = T.line;
    g.lineWidth = 1;
    g.stroke();
    g.restore();
    const pad = 6;
    D.lcd(g, x + pad, y + pad, w - pad * 2, h - pad * 2 - (o.caption ? 14 : 0), text, { size: o.size || Math.min(17, (h - 20) * 0.6) });
    if (o.caption) D.label(g, o.caption, x + w / 2, y + h - 10, { align: 'center', size: 10.5, color: '#e6ebf3', bold: true });
    return { x, y, w, h };
  };

  /* ------------------------------------------------------------ circuit solver */
  /**
   * Modified nodal analysis of a DC network.
   *   n     number of nodes (node 0 is ground)
   *   els   [{t:'R', a, b, R}, {t:'V', a, b, V} (V = v_a − v_b), {t:'I', a, b, I} (I flows a → b through the source)]
   * Returns {v:[node voltages], cur:[current of each element]} where the current of an R is a → b
   * through it, of a V source the current it delivers out of its + terminal (a), of an I source I.
   * R = 0 is treated as a 1 µΩ link; R = Infinity as an open. A tiny leak keeps floating nodes defined.
   */
  K.solve = function (n, els) {
    const vs = els.filter((e) => e.t === 'V');
    const N = n - 1 + vs.length;
    const A = Array.from({ length: N }, () => new Float64Array(N));
    const b = new Float64Array(N);
    const row = (node) => node - 1;
    els.forEach((e) => {
      if (e.t === 'R') {
        if (!(e.R < Infinity)) return;
        const gR = 1 / Math.max(e.R, 1e-6);
        if (e.a) A[row(e.a)][row(e.a)] += gR;
        if (e.b) A[row(e.b)][row(e.b)] += gR;
        if (e.a && e.b) {
          A[row(e.a)][row(e.b)] -= gR;
          A[row(e.b)][row(e.a)] -= gR;
        }
      } else if (e.t === 'I') {
        if (e.a) b[row(e.a)] -= e.I;
        if (e.b) b[row(e.b)] += e.I;
      }
    });
    vs.forEach((e, k) => {
      const c = n - 1 + k;
      if (e.a) {
        A[row(e.a)][c] -= 1;
        A[c][row(e.a)] += 1;
      }
      if (e.b) {
        A[row(e.b)][c] += 1;
        A[c][row(e.b)] -= 1;
      }
      b[c] = e.V;
    });
    for (let i = 0; i < n - 1; i++) A[i][i] += 1e-12;
    // Gaussian elimination with partial pivoting
    const x = new Float64Array(N);
    const M = A.map((r) => Array.from(r));
    const B = Array.from(b);
    for (let col = 0; col < N; col++) {
      let piv = col;
      for (let r = col + 1; r < N; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      if (Math.abs(M[piv][col]) < 1e-30) continue;
      [M[col], M[piv]] = [M[piv], M[col]];
      [B[col], B[piv]] = [B[piv], B[col]];
      for (let r = col + 1; r < N; r++) {
        const f = M[r][col] / M[col][col];
        if (!f) continue;
        for (let c = col; c < N; c++) M[r][c] -= f * M[col][c];
        B[r] -= f * B[col];
      }
    }
    for (let r = N - 1; r >= 0; r--) {
      let s = B[r];
      for (let c = r + 1; c < N; c++) s -= M[r][c] * x[c];
      x[r] = Math.abs(M[r][r]) < 1e-30 ? 0 : s / M[r][r];
    }
    const v = [0];
    for (let i = 1; i < n; i++) v.push(x[i - 1]);
    let k = 0;
    const cur = els.map((e) => {
      if (e.t === 'R') return e.R < Infinity ? (v[e.a] - v[e.b]) / Math.max(e.R, 1e-6) : 0;
      if (e.t === 'I') return e.I;
      return x[n - 1 + k++];
    });
    return { v, cur };
  };
})();
