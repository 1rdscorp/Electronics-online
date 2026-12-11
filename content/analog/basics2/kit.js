/* Conductors, sources and meters — shared helpers for the sims and practice generators of
 * content/analog/basics2. Exposed as EL.b2Kit.
 *   colour helpers, a virtual-coordinate fitter, copper wire-gauge data, an analog meter face,
 *   a hand-held DMM, a small bar gauge and label helpers. Everything reads EL.theme() at draw time.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = (EL.b2Kit = {});

  /* ------------------------------------------------------------ colours */
  function rgb(col) {
    const s = String(col || '').trim();
    let m = s.match(/^#([0-9a-f]{3})$/i);
    if (m) return m[1].split('').map((ch) => parseInt(ch + ch, 16));
    m = s.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
    if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
    m = s.match(/^rgba?\(([^)]+)\)/i);
    if (m) return m[1].split(',').slice(0, 3).map((x) => Number(x.trim()) || 0);
    return [128, 128, 128];
  }
  K.rgb = rgb;
  /** Theme colour with alpha. */
  K.alpha = (col, a) => {
    const [r, g, b] = rgb(col);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  };
  /** Blend two colours; t = 0 gives a, 1 gives b. */
  K.mix = (a, b, t) => {
    const A = rgb(a);
    const B = rgb(b);
    t = Math.max(0, Math.min(1, t));
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  };
  /** Colour of hot metal: 0 = cold metal, 1 = white-hot. */
  K.heatColor = function (h, cold) {
    const stops = [
      [0, cold || '#9aa3ad'],
      [0.35, '#a3473a'],
      [0.55, '#d8331c'],
      [0.75, '#ff7a1a'],
      [0.9, '#ffc93d'],
      [1, '#fff6d8'],
    ];
    h = Math.max(0, Math.min(1, h));
    for (let i = 1; i < stops.length; i++) {
      if (h <= stops[i][0]) {
        const f = (h - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
        return K.mix(stops[i - 1][1], stops[i][1], f);
      }
    }
    return stops[stops.length - 1][1];
  };

  /* ------------------------------------------------- virtual coordinates */
  /** Fit a VW × VH drawing into the canvas box c; returns {s, ox, oy, toV(p)}. */
  K.fit = function (c, VW, VH) {
    const s = Math.min(c.W / VW, c.H / VH);
    const ox = (c.W - VW * s) / 2;
    const oy = (c.H - VH * s) / 2;
    return { s, ox, oy, VW, VH, toV: (p) => ({ x: (p.x - ox) / s, y: (p.y - oy) / s }) };
  };

  /* ------------------------------------------------------------ labels */
  /** Small label on a translucent background so it stays readable over drawings. */
  K.tag = function (g, text, x, y, o) {
    const T = EL.theme();
    return D.label(g, text, x, y, Object.assign({ size: 11.5, bg: K.alpha(T.simBg, 0.88), pad: 2 }, o || {}));
  };
  /** Rounded panel with a title in the top-left corner. */
  K.panel = function (g, x, y, w, h, title, o) {
    const T = EL.theme();
    o = o || {};
    g.save();
    D.roundRect(g, x, y, w, h, o.r || 10);
    g.fillStyle = o.fill || K.alpha(T.panel, T.dark ? 0.55 : 0.75);
    g.fill();
    g.strokeStyle = T.line;
    g.lineWidth = 1;
    g.stroke();
    g.restore();
    if (title) D.label(g, title, x + 10, y + 13, { size: 11, bold: true, color: T.muted });
  };
  /** Horizontal bar gauge: value 0..1 (may exceed 1), with an optional limit marker. */
  K.bar = function (g, x, y, w, h, v, o) {
    const T = EL.theme();
    o = o || {};
    g.save();
    D.roundRect(g, x, y, w, h, h / 2);
    g.fillStyle = K.alpha(T.ink, T.dark ? 0.12 : 0.08);
    g.fill();
    const f = Math.max(0, Math.min(1, v));
    if (f > 0.002) {
      D.roundRect(g, x, y, Math.max(h, w * f), h, h / 2);
      g.fillStyle = o.color || T.accent;
      g.fill();
    }
    if (o.mark != null) {
      const mx = x + w * Math.max(0, Math.min(1, o.mark));
      g.strokeStyle = o.markColor || T.bad;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(mx, y - 3);
      g.lineTo(mx, y + h + 3);
      g.stroke();
    }
    g.restore();
    if (o.label) D.label(g, o.label, x, y - 9, { size: 11, color: T.muted, bold: true });
    if (o.value) D.label(g, o.value, x + w, y - 9, { size: 11, color: T.ink, mono: true, align: 'right' });
  };
  /** Dashed outline box (e.g. "inside the battery"). */
  K.dashBox = function (g, x, y, w, h, color, r) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = 1.5;
    g.setLineDash([6, 4]);
    D.roundRect(g, x, y, w, h, r || 8);
    g.stroke();
    g.restore();
  };

  /* ------------------------------------------------------ wire gauges */
  K.RHO_CU = 1.72e-8; // Ω·m at 20 °C (the value used throughout the course)
  /** American Wire Gauge n -> {d (mm), A (mm²), rpm (Ω per metre of copper)}. */
  K.awg = function (n) {
    const d = 0.127 * Math.pow(92, (36 - n) / 39);
    const A = (Math.PI / 4) * d * d;
    return { n, d, A, rpm: K.RHO_CU / (A * 1e-6) };
  };

  /* ------------------------------------------------- analog meter face */
  /** Nice scale divisions for a full-scale value: returns {major:[values], minor: step}. */
  K.scaleMarks = function (fs) {
    const m = fs / Math.pow(10, Math.floor(Math.log10(fs) + 1e-9));
    let n = 5;
    if (Math.abs(m - 2.5) < 1e-6 || Math.abs(m - 1) < 1e-6) n = 5;
    else if (Math.abs(m - 2) < 1e-6) n = 4;
    else if (Math.abs(m - 5) < 1e-6) n = 5;
    else if (Math.abs(m - 3) < 1e-6) n = 3;
    const major = [];
    for (let i = 0; i <= n; i++) major.push((fs * i) / n);
    return { major, minorPerMajor: n === 4 ? 5 : n === 3 ? 10 : 5 };
  };
  const tickText = (v) => {
    const s = U.sig(v, 3);
    return s.replace(/^0\./, '.');
  };

  /**
   * Analog panel meter. o: {frac (pointer position 0..1, overrange allowed), fs (full-scale value),
   *  unit ('V', 'mA', ...), legend (e.g. 'DC V'), sens (e.g. '20 kΩ/V'), mirror (bool), title}
   * Returns the pivot and radius.
   */
  K.meterFace = function (g, x, y, w, h, o) {
    const T = EL.theme();
    o = o || {};
    g.save();
    // case
    D.roundRect(g, x, y, w, h, 12);
    g.fillStyle = T.dark ? '#262b33' : '#3a4049';
    g.fill();
    // face
    const fx = x + 8, fy = y + 8, fw = w - 16, fh = h - 16;
    D.roundRect(g, fx, fy, fw, fh, 8);
    g.fillStyle = T.dark ? '#e6e2d6' : '#fbf9f2';
    g.fill();
    g.restore();
    const cx = fx + fw / 2;
    const cy = fy + fh * 0.97;
    const R = Math.min(fw * 0.47, fh * 0.8);
    const a0 = (-50 * Math.PI) / 180;
    const a1 = (50 * Math.PI) / 180;
    const ang = (f) => -Math.PI / 2 + a0 + (a1 - a0) * f;
    const P = (f, r) => [cx + Math.cos(ang(f)) * r, cy + Math.sin(ang(f)) * r];
    const ink = '#22262c';
    g.save();
    // arc
    g.strokeStyle = ink;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(cx, cy, R * 0.86, ang(0), ang(1));
    g.stroke();
    // mirror band
    if (o.mirror !== false) {
      g.strokeStyle = 'rgba(120,140,160,0.35)';
      g.lineWidth = R * 0.05;
      g.beginPath();
      g.arc(cx, cy, R * 0.72, ang(0), ang(1));
      g.stroke();
    }
    // ticks
    const fs = o.fs || 1;
    const sm = K.scaleMarks(fs);
    const nMaj = sm.major.length - 1;
    const nMin = nMaj * sm.minorPerMajor;
    for (let i = 0; i <= nMin; i++) {
      const f = i / nMin;
      const major = i % sm.minorPerMajor === 0;
      const half = !major && sm.minorPerMajor % 2 === 0 && i % (sm.minorPerMajor / 2) === 0;
      const [x1, y1] = P(f, R * 0.86);
      const [x2, y2] = P(f, R * (major ? 0.97 : half ? 0.93 : 0.91));
      g.strokeStyle = ink;
      g.lineWidth = major ? 1.6 : 1;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    }
    g.restore();
    const fsz = Math.max(9, Math.min(12.5, R * 0.115));
    sm.major.forEach((v, i) => {
      const [lx, ly] = P(i / nMaj, R * 1.07);
      D.label(g, tickText(v), lx, ly, { align: 'center', size: fsz, mono: true, color: ink });
    });
    if (o.legend) D.label(g, o.legend, cx, cy - R * 0.42, { align: 'center', size: Math.max(10, fsz + 1), bold: true, color: ink });
    if (o.sens) D.label(g, o.sens, cx, cy - R * 0.25, { align: 'center', size: Math.max(9, fsz - 1.5), color: '#5a6270' });
    if (o.title) D.label(g, o.title, fx + 8, fy + 11, { size: Math.max(9, fsz - 2), bold: true, color: '#5a6270' });
    // pointer (stops just beyond both ends)
    const f = Math.max(-0.035, Math.min(1.045, o.frac || 0));
    const [px, py] = P(f, R * 0.98);
    g.save();
    g.strokeStyle = o.pointer || '#c62828';
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(px, py);
    g.stroke();
    g.fillStyle = '#2b2f36';
    g.beginPath();
    g.arc(cx, cy, Math.max(4, R * 0.06), 0, Math.PI * 2);
    g.fill();
    g.restore();
    return { cx, cy, R };
  };

  /* --------------------------------------------------- hand-held DMM */
  /**
   * A hand-held digital multimeter. b: {x,y,w,h}. o: {text, unit, mode ('V⎓','A⎓','Ω'...),
   *  modes: [[label, deg]], note (small LCD annunciator), jacks: true, red: 'v'|'ma'|'a'}
   * Returns jack positions {a, ma, com, v}.
   */
  K.dmm = function (g, b, o) {
    const T = EL.theme();
    o = o || {};
    g.save();
    D.roundRect(g, b.x, b.y, b.w, b.h, 14);
    g.fillStyle = T.dark ? '#c99510' : '#f1b51c';
    g.fill();
    g.strokeStyle = T.dark ? '#7d5c08' : '#b88608';
    g.lineWidth = 1.5;
    g.stroke();
    D.roundRect(g, b.x + 8, b.y + 8, b.w - 16, b.h - 16, 9);
    g.fillStyle = '#2b3038';
    g.fill();
    const lx = b.x + 15, ly = b.y + 15, lw = b.w - 30, lh = Math.max(34, Math.min(56, b.h * 0.24));
    D.roundRect(g, lx, ly, lw, lh, 5);
    g.fillStyle = '#c9d6b8';
    g.fill();
    g.strokeStyle = '#11151b';
    g.lineWidth = 1;
    g.stroke();
    g.restore();
    const ds = Math.min(24, lh * 0.56, lw / 6);
    D.label(g, o.text == null ? '' : o.text, lx + lw - 26, ly + lh / 2 + 3, { align: 'right', size: ds, bold: true, mono: true, color: '#1b2a12' });
    D.label(g, o.unit || '', lx + lw - 5, ly + lh / 2 + 5, { align: 'right', size: 10.5, bold: true, color: '#1b2a12' });
    if (o.note) D.label(g, o.note, lx + 5, ly + 8, { size: 8, bold: true, color: '#3b4a2c' });
    if (o.title) D.label(g, o.title, b.x + b.w / 2, ly + lh + 11, { align: 'center', size: 10, bold: true, color: '#f4f6fa' });
    // rotary dial
    const modes = o.modes || [['OFF', -90], ['V⎓', -35], ['mA', 25], ['Ω', 145]];
    const dr = Math.min(b.w * 0.13, (b.h - lh - 70) * 0.28);
    const jy = b.y + b.h - 17;
    const dx = b.x + b.w / 2;
    const dy = Math.min(jy - 26 - dr, Math.max(ly + lh + 24 + dr, b.y + b.h * 0.6));
    if (dr > 6) {
      modes.forEach(([m, deg]) => {
        const a = (deg * Math.PI) / 180;
        D.label(g, m, dx + Math.cos(a) * (dr + 15), dy + Math.sin(a) * (dr + 10), { align: 'center', size: 9, bold: m === o.mode, color: m === o.mode ? '#ffd34d' : '#aab3c2' });
      });
      g.save();
      g.fillStyle = '#14171c';
      g.beginPath();
      g.arc(dx, dy, dr, 0, Math.PI * 2);
      g.fill();
      const sel = modes.find((x) => x[0] === o.mode);
      const sa = ((sel ? sel[1] : -90) * Math.PI) / 180;
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(dx, dy);
      g.lineTo(dx + Math.cos(sa) * dr * 0.85, dy + Math.sin(sa) * dr * 0.85);
      g.stroke();
      g.restore();
    }
    const J = { a: [b.x + b.w * 0.17, jy], ma: [b.x + b.w * 0.39, jy], com: [b.x + b.w * 0.61, jy], v: [b.x + b.w * 0.83, jy] };
    if (o.jacks !== false) {
      [['a', '10A'], ['ma', 'mA'], ['com', 'COM'], ['v', 'VΩ']].forEach(([k, lab]) => {
        const [jx, jyy] = J[k];
        D.label(g, lab, jx, jyy - 13, { align: 'center', size: 8, color: '#aab3c2' });
        const col = k === 'com' ? '#2a2d33' : k === (o.red || 'v') ? '#d33b3b' : '#4a505c';
        g.save();
        g.fillStyle = K.mix(col, '#000000', 0.35);
        g.beginPath();
        g.arc(jx, jyy, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = col;
        g.beginPath();
        g.arc(jx, jyy, 5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#0b0d12';
        g.beginPath();
        g.arc(jx, jyy, 2.1, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
    }
    return J;
  };

  /** A test lead drawn as a smooth cable (uses the basics kit if present). */
  K.lead = function (g, pts, color, width) {
    if (EL.basicsKit && EL.basicsKit.cable && EL.basicsKit.smooth) {
      EL.basicsKit.cable(g, EL.basicsKit.smooth(pts, 10), color, width || 5);
      return;
    }
    D.wire(g, pts, { color, width: width || 4 });
  };

  /* --------------------------------------------------------- numbers */
  /** E-series values between lo and hi. */
  K.eseries = function (lo, hi, series) {
    const base = U.E[series || 'E12'] || U.E.E12;
    const out = [];
    for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)); e++) {
      base.forEach((m) => {
        const v = Number((m * Math.pow(10, e)).toPrecision(3));
        if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
      });
    }
    return out;
  };
  /** Index of the list entry closest to v on a log scale. */
  K.nearest = function (list, v) {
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
  /** Meter display text: four significant figures with trailing zeros kept, like a 4-digit DMM. */
  K.meterText = function (v, unit) {
    if (!isFinite(v)) return 'OL';
    if (v === 0) return '0.000 ' + unit;
    const a = Math.abs(v);
    const [f, p] = a >= 1e3 && unit !== 'V' && unit !== 'A' ? [1e3, 'k'] : a >= 1 ? [1, ''] : a >= 1e-3 ? [1e-3, 'm'] : [1e-6, 'µ'];
    let t = (v / f).toPrecision(4);
    if (/e/.test(t)) t = String(Math.round(v / f));
    return t.replace('-', '−') + ' ' + p + unit;
  };
  /** Parallel combination (Infinity allowed). */
  K.par = (a, b) => (!isFinite(a) ? b : !isFinite(b) ? a : (a * b) / (a + b));
})();
