/* Electricity Fundamentals — shared helpers for this area's sims and practice generators.
 * Exposed as EL.basicsKit so every file in content/analog/basics/ can use them.
 *   color code (decode / encode / E-series), DMM number formatting, realistic resistor drawing,
 *   smooth cables, color helpers.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const K = (EL.basicsKit = EL.basicsKit || {});

  /* ------------------------------------------------------------ colors */
  function parseColor(c) {
    const s = String(c || '').trim();
    if (s.startsWith('rgb')) {
      const m = s.match(/[\d.]+/g) || ['128', '128', '128'];
      return [Number(m[0]), Number(m[1]), Number(m[2])];
    }
    let h = s.replace('#', '');
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h.slice(0, 6), 16);
    if (!isFinite(n)) return [128, 128, 128];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  K.parseColor = parseColor;
  /** Any theme color (hex or rgb) with alpha. */
  K.rgba = (c, a) => {
    const [r, g, b] = parseColor(c);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  };
  /** Blend two colors, t = 0 → a, 1 → b. */
  K.mix = (a, b, t) => {
    const A = parseColor(a);
    const B = parseColor(b);
    t = Math.max(0, Math.min(1, t));
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  };

  /* --------------------------------------------------------- notation */
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺' };
  K.sup = (n) => String(n).replace(/[-+0-9]/g, (ch) => SUP[ch]);
  K.PREFIXES = [
    { p: 'T', name: 'tera', exp: 12 },
    { p: 'G', name: 'giga', exp: 9 },
    { p: 'M', name: 'mega', exp: 6 },
    { p: 'k', name: 'kilo', exp: 3 },
    { p: '', name: '(none)', exp: 0 },
    { p: 'm', name: 'milli', exp: -3 },
    { p: 'µ', name: 'micro', exp: -6 },
    { p: 'n', name: 'nano', exp: -9 },
    { p: 'p', name: 'pico', exp: -12 },
  ];
  /** Significant digits and exponent of the leading digit: 0.0047 -> {digits:'47', e:-3}. */
  K.digitsOf = function (v, sig = 6) {
    if (!v) return { digits: '0', e: 0, neg: false };
    const neg = v < 0;
    const s = Math.abs(v).toExponential(sig - 1); // "4.70000e-3"
    const [m, ex] = s.split('e');
    const digits = m.replace('.', '').replace(/0+$/, '') || '0';
    return { digits, e: Number(ex), neg };
  };
  /** Exact decimal text of (digits × 10^e) without floating point noise. Groups long numbers with thin spaces. */
  K.decimalText = function (digits, e, group = true) {
    let intPart;
    let frac = '';
    if (e >= 0) {
      const padded = digits.length < e + 1 ? digits + '0'.repeat(e + 1 - digits.length) : digits;
      intPart = padded.slice(0, e + 1);
      frac = padded.slice(e + 1);
    } else {
      intPart = '0';
      frac = '0'.repeat(-e - 1) + digits;
    }
    // SI style: group digits in threes only when a part has more than four of them
    if (group && intPart.length > 4) intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
    if (group && frac.length > 4) frac = frac.replace(/(\d{3})(?=\d)/g, '$1\u2009');
    return frac ? intPart + '.' + frac : intPart;
  };

  /* --------------------------------------------------------- color code */
  K.COLORS = [
    { name: 'black', hex: '#1d1d20', digit: 0, mult: 0, tol: null },
    { name: 'brown', hex: '#7b4421', digit: 1, mult: 1, tol: 1 },
    { name: 'red', hex: '#d3262b', digit: 2, mult: 2, tol: 2 },
    { name: 'orange', hex: '#f17b10', digit: 3, mult: 3, tol: null },
    { name: 'yellow', hex: '#f5c814', digit: 4, mult: 4, tol: null },
    { name: 'green', hex: '#25984a', digit: 5, mult: 5, tol: 0.5 },
    { name: 'blue', hex: '#2160d2', digit: 6, mult: 6, tol: 0.25 },
    { name: 'violet', hex: '#8a3cc6', digit: 7, mult: 7, tol: 0.1 },
    { name: 'gray', hex: '#8c9199', digit: 8, mult: 8, tol: 0.05 },
    { name: 'white', hex: '#f5f5f2', digit: 9, mult: 9, tol: null },
    { name: 'gold', hex: '#c9a23c', digit: null, mult: -1, tol: 5 },
    { name: 'silver', hex: '#b8bfc8', digit: null, mult: -2, tol: 10 },
    { name: 'none', hex: null, digit: null, mult: null, tol: 20 },
  ];
  K.color = (name) => K.COLORS.find((c) => c.name === (name === 'grey' ? 'gray' : name)) || K.COLORS[0];
  K.digitColor = (d) => K.COLORS.find((c) => c.digit === d);
  K.multColor = (exp) => K.COLORS.find((c) => c.mult === exp);
  K.tolColor = (tol) => K.COLORS.find((c) => c.tol === tol);
  /** Roles of the bands for a 4- or 5-band resistor. */
  K.roles = (n) => (n === 5 ? ['digit', 'digit', 'digit', 'mult', 'tol'] : ['digit', 'digit', 'mult', 'tol']);
  /** Colors allowed in a band of the given role (index matters: the first digit cannot be black). */
  K.allowed = function (role, first) {
    return K.COLORS.filter((c) => {
      if (role === 'digit') return c.digit != null && !(first && c.digit === 0);
      if (role === 'mult') return c.mult != null;
      return c.tol != null;
    });
  };

  /** Decode band names -> {R, tol, digits, multExp}. */
  K.decode = function (bands) {
    const n = bands.length;
    const nd = n === 5 ? 3 : 2;
    let num = 0;
    for (let i = 0; i < nd; i++) num = num * 10 + (K.color(bands[i]).digit || 0);
    const multExp = K.color(bands[nd]).mult;
    const R = Number((num * Math.pow(10, multExp)).toPrecision(6));
    const tol = K.color(bands[nd + 1]).tol;
    return { R, tol, digits: num, multExp };
  };

  /**
   * Encode a resistance as bands. Returns {bands, R (coded value), exact} or {error}.
   * n = 4 (two significant digits) or 5 (three).
   */
  K.encode = function (R, n = 4, tolName) {
    if (!(R > 0) || !isFinite(R)) return { error: 'Enter a resistance greater than zero.' };
    const nd = n === 5 ? 3 : 2;
    let e = Math.floor(Math.log10(R) + 1e-9);
    let multExp = e - nd + 1;
    let sig = Math.round(R / Math.pow(10, multExp));
    if (sig >= Math.pow(10, nd)) {
      multExp += 1;
      sig = Math.round(R / Math.pow(10, multExp));
    }
    if (multExp < -2) return { error: 'That value is too small for a color code (the smallest multiplier is silver, ×0.01).' };
    if (multExp > 9) return { error: 'That value is too large for a color code (the largest multiplier is white, ×10⁹).' };
    const ds = String(sig).padStart(nd, '0').split('').map(Number);
    if (ds[0] === 0) return { error: 'That value cannot be coded with ' + n + ' bands.' };
    const bands = ds.map((d) => K.digitColor(d).name);
    bands.push(K.multColor(multExp).name);
    bands.push(tolName || (n === 5 ? 'brown' : 'gold'));
    const coded = Number((sig * Math.pow(10, multExp)).toPrecision(6));
    return { bands, R: coded, exact: Math.abs(coded - R) <= Math.abs(R) * 1e-9 };
  };

  /* ----------------------------------------------------- E-series values */
  const U = EL.util;
  const E96 = [];
  for (let i = 0; i < 96; i++) E96.push(Math.round(Math.pow(10, i / 96) * 100) / 100);
  K.SERIES = { E6: U.E.E6, E12: U.E.E12, E24: U.E.E24, E96 };
  /** Every standard series that contains R, e.g. ['E6','E12','E24']. */
  K.seriesList = function (R) {
    if (!(R > 0)) return [];
    const m = Number((R / Math.pow(10, Math.floor(Math.log10(R) + 1e-9))).toPrecision(3));
    return ['E6', 'E12', 'E24', 'E96'].filter((name) => K.SERIES[name].some((v) => Math.abs(v - m) < 1e-6));
  };
  /** Smallest standard series that contains R, or null. */
  K.seriesOf = function (R) {
    if (!(R > 0)) return null;
    const m = Number((R / Math.pow(10, Math.floor(Math.log10(R) + 1e-9))).toPrecision(3));
    for (const name of ['E6', 'E12', 'E24', 'E96']) if (K.SERIES[name].some((v) => Math.abs(v - m) < 1e-6)) return name;
    return null;
  };

  /* -------------------------------------------------------- formatting */
  /** Resistance text: 4700 -> "4.7 kΩ" (always engineering prefixes). */
  K.ohm = (R) => U.fmt(R, 'Ω', { notation: 'engineering', digits: 4 });
  /** Watts as a fraction where natural: 0.25 -> "¼ W". */
  K.watts = (w) => ({ 0.125: '⅛ W', 0.25: '¼ W', 0.5: '½ W' }[w] || U.sig(w, 3) + ' W');
  /** Auto-ranging DMM current display -> [digits, unit]. */
  K.dmmAmps = function (I) {
    const a = Math.abs(I);
    if (a < 1e-3) return [(I * 1e6).toFixed(1), 'µA'];
    if (a < 0.1) return [(I * 1e3).toFixed(2), 'mA'];
    if (a < 1) return [(I * 1e3).toFixed(1), 'mA'];
    return [I.toFixed(3), 'A'];
  };
  K.dmmVolts = function (V) {
    const a = Math.abs(V);
    if (a < 10) return [V.toFixed(3), 'V'];
    return [V.toFixed(2), 'V'];
  };

  /* -------------------------------------------------------- geometry */
  /** Rounded-rect sub-path without beginPath (so several can be combined). */
  K.rr = function (g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  /** Catmull-Rom spline through way-points, sampled into a polyline. */
  K.smooth = function (pts, perSeg = 14) {
    if (pts.length < 3) return pts.slice();
    const out = [];
    const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let k = 0; k < perSeg; k++) {
        const t = k / perSeg;
        const t2 = t * t, t3 = t2 * t;
        out.push([
          0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  };
  /** A rubber-insulated test lead along a polyline. */
  K.cable = function (g, pts, color, width = 6) {
    if (pts.length < 2) return;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const path = () => {
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    };
    path();
    g.strokeStyle = K.mix(color, '#000000', 0.45);
    g.lineWidth = width + 2;
    g.stroke();
    path();
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
    g.translate(-width * 0.18, -width * 0.22);
    path();
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = Math.max(1, width * 0.28);
    g.stroke();
    g.restore();
  };
  /** Banana jack on an instrument panel. */
  K.jack = function (g, x, y, r, color, label, t, labelBelow) {
    g.save();
    g.fillStyle = K.mix(color, '#000000', 0.35);
    g.beginPath();
    g.arc(x, y, r + 2.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0b0d12';
    g.beginPath();
    g.arc(x, y, r * 0.42, 0, Math.PI * 2);
    g.fill();
    g.restore();
    if (label) EL.draw.label(g, label, x, labelBelow ? y + r + 10 : y - r - 10, { align: 'center', size: 10.5, bold: true, color: t.muted });
  };

  /**
   * Realistic axial resistor centered on (cx, cy), horizontal.
   * len: body length, dia: body diameter. bands: color names.
   * o: {body (hex), leadTo: [x1, x2] lead end x, heat (0..), burnt, glowColor, alpha}
   */
  function D_roundRect(g, x, y, w, h, r) {
    g.beginPath();
    K.rr(g, x, y, w, h, r);
  }
  K.drawResistor = function (g, cx, cy, len, dia, bands, o = {}) {
    const t = EL.theme();
    const x0 = cx - len / 2;
    const x1 = cx + len / 2;
    const lead = o.leadTo || [x0 - len * 0.35, x1 + len * 0.35];
    // leads
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = t.dark ? '#8f98aa' : '#8a93a3';
    g.lineWidth = Math.max(2, dia * 0.11);
    g.beginPath();
    g.moveTo(lead[0], cy);
    g.lineTo(x0 + 2, cy);
    g.moveTo(x1 - 2, cy);
    g.lineTo(lead[1], cy);
    g.stroke();
    g.restore();
    // heat glow behind the body
    const heat = o.heat || 0;
    if (heat > 0.85 && !o.burnt) {
      const k = Math.min(1, (heat - 0.85) / 2.2);
      const gr = g.createRadialGradient(cx, cy, dia * 0.3, cx, cy, len * (0.7 + 0.5 * k));
      gr.addColorStop(0, 'rgba(255,110,30,' + (0.55 * k) + ')');
      gr.addColorStop(1, 'rgba(255,110,30,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(cx, cy, len * (0.7 + 0.5 * k), 0, Math.PI * 2);
      g.fill();
    }
    // body shape: two end caps + slimmer middle
    const capW = len * 0.2;
    const midH = dia * 0.78;
    const shape = () => {
      g.beginPath();
      K.rr(g, x0, cy - dia / 2, capW, dia, dia * 0.42);
      g.rect(x0 + capW * 0.6, cy - midH / 2, len - capW * 1.2, midH);
      K.rr(g, x1 - capW, cy - dia / 2, capW, dia, dia * 0.42);
    };
    // outline first (each sub-path), then the fill hides the inner edges: only the union's outline stays
    g.save();
    shape();
    g.strokeStyle = t.dark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.38)';
    g.lineWidth = 2.2;
    g.stroke();
    g.restore();
    g.save();
    shape();
    g.fillStyle = o.body || '#e3cc9c';
    g.fill();
    g.clip();
    // bands
    const n = bands.length;
    const pos = n === 5 ? [0.17, 0.29, 0.41, 0.53, 0.82] : [0.2, 0.33, 0.46, 0.79];
    const bw = Math.max(3, len * (n === 5 ? 0.072 : 0.085));
    bands.forEach((name, i) => {
      const c = K.color(name);
      if (!c.hex) return;
      const bx = x0 + len * pos[i];
      g.fillStyle = c.hex;
      g.fillRect(bx - bw / 2, cy - dia, bw, dia * 2);
      if (name === 'gold' || name === 'silver') {
        const mg = g.createLinearGradient(bx - bw / 2, 0, bx + bw / 2, 0);
        mg.addColorStop(0, 'rgba(255,255,255,0)');
        mg.addColorStop(0.5, 'rgba(255,255,255,0.45)');
        mg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = mg;
        g.fillRect(bx - bw / 2, cy - dia, bw, dia * 2);
      }
    });
    // heat tint and scorch
    if (heat > 0.85) {
      const k = Math.min(1, (heat - 0.85) / 2.5);
      g.fillStyle = 'rgba(255,90,20,' + (0.4 * k) + ')';
      g.fillRect(x0, cy - dia, len, dia * 2);
    }
    if (o.scorch) {
      g.fillStyle = 'rgba(40,22,8,' + Math.min(0.75, o.scorch) + ')';
      g.fillRect(x0, cy - dia, len, dia * 2);
    }
    // cylindrical shading
    const sh = g.createLinearGradient(0, cy - dia / 2, 0, cy + dia / 2);
    sh.addColorStop(0, 'rgba(255,255,255,0.55)');
    sh.addColorStop(0.28, 'rgba(255,255,255,0.08)');
    sh.addColorStop(0.62, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.32)');
    g.fillStyle = sh;
    g.fillRect(x0, cy - dia, len, dia * 2);
    g.restore();
    if (o.selected != null && o.selected >= 0 && o.selected < bands.length) {
      const bx = x0 + len * pos[o.selected];
      g.save();
      g.strokeStyle = t.accent;
      g.lineWidth = 2.5;
      D_roundRect(g, bx - bw / 2 - 4, cy - dia / 2 - 7, bw + 8, dia + 14, 5);
      g.stroke();
      g.restore();
    }
    if (o.burnt) {
      g.save();
      g.fillStyle = 'rgba(20,12,6,0.85)';
      g.beginPath();
      g.ellipse(cx, cy, len * 0.16, dia * 0.5, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#000';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx - 3, cy - dia / 2);
      g.lineTo(cx + 4, cy - dia * 0.12);
      g.lineTo(cx - 4, cy + dia * 0.1);
      g.lineTo(cx + 2, cy + dia / 2);
      g.stroke();
      g.restore();
    }
    return { x0, x1, pos: pos.map((p) => x0 + len * p), bw };
  };

  /* ------------------------------------------- static SVG of a resistor */
  /**
   * SVG markup of a banded resistor, for lesson figures and quiz questions.
   * bands: color names, e.g. ['yellow','violet','red','gold']. o.labels adds band captions.
   */
  K.resistorSvg = function (bands, o = {}) {
    const n = bands.length;
    const W = 340, H = o.labels ? 128 : 92, cy = 44;
    const x0 = 70, x1 = 270, bh = 46;
    const pos = n === 5 ? [0.2, 0.31, 0.42, 0.53, 0.8] : [0.22, 0.34, 0.46, 0.78];
    const caps = n === 5 ? ['1st', '2nd', '3rd', '×', '±'] : ['1st', '2nd', '×', '±'];
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + (o.max || 380) + 'px" role="img" aria-label="Resistor with bands ' + bands.join(', ') + '">';
    s += '<line x1="6" y1="' + cy + '" x2="334" y2="' + cy + '" stroke="#9aa1aa" stroke-width="5" stroke-linecap="round"/>';
    // dog-bone body: two end caps and a slimmer middle
    s += '<path d="M' + (x0 + 26) + ' ' + (cy - bh / 2) + ' C' + (x0 - 6) + ' ' + (cy - bh / 2) + ' ' + (x0 - 6) + ' ' + (cy + bh / 2) + ' ' + (x0 + 26) + ' ' + (cy + bh / 2) +
      ' C' + (x0 + 40) + ' ' + (cy + bh / 2) + ' ' + (x0 + 44) + ' ' + (cy + bh / 2 - 7) + ' ' + (x0 + 58) + ' ' + (cy + bh / 2 - 7) +
      ' L' + (x1 - 58) + ' ' + (cy + bh / 2 - 7) + ' C' + (x1 - 44) + ' ' + (cy + bh / 2 - 7) + ' ' + (x1 - 40) + ' ' + (cy + bh / 2) + ' ' + (x1 - 26) + ' ' + (cy + bh / 2) +
      ' C' + (x1 + 6) + ' ' + (cy + bh / 2) + ' ' + (x1 + 6) + ' ' + (cy - bh / 2) + ' ' + (x1 - 26) + ' ' + (cy - bh / 2) +
      ' C' + (x1 - 40) + ' ' + (cy - bh / 2) + ' ' + (x1 - 44) + ' ' + (cy - bh / 2 + 7) + ' ' + (x1 - 58) + ' ' + (cy - bh / 2 + 7) +
      ' L' + (x0 + 58) + ' ' + (cy - bh / 2 + 7) + ' C' + (x0 + 44) + ' ' + (cy - bh / 2 + 7) + ' ' + (x0 + 40) + ' ' + (cy - bh / 2) + ' ' + (x0 + 26) + ' ' + (cy - bh / 2) + 'Z"' +
      ' fill="' + (o.body || '#e7cf9f') + '" stroke="#a88a55" stroke-width="1.5"/>';
    bands.forEach((name, i) => {
      const c = K.color(name);
      if (!c.hex) return;
      const x = x0 + (x1 - x0) * pos[i];
      const end = pos[i] < 0.27 || pos[i] > 0.75;
      const hh = end ? bh - 2 : bh - 16;
      s += '<rect x="' + (x - 6).toFixed(1) + '" y="' + (cy - hh / 2) + '" width="12" height="' + hh + '" fill="' + c.hex + '" stroke="rgba(0,0,0,.25)" stroke-width="0.8"/>';
      if (o.labels) {
        s += '<text x="' + x.toFixed(1) + '" y="' + (cy + bh / 2 + 20) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--c-ink)" font-family="system-ui, sans-serif">' + caps[i] + '</text>';
        // second row: what the band means (digit, multiplier or tolerance) — color names would collide
        let mean = '';
        if (i < n - 2) mean = String(c.digit);
        else if (i === n - 2) mean = '×' + (c.mult < 0 ? String(Math.pow(10, c.mult)) : ['1', '10', '100', '1k', '10k', '100k', '1M', '10M', '100M', '1G'][c.mult]);
        else mean = '±' + c.tol + '%';
        s += '<text x="' + x.toFixed(1) + '" y="' + (cy + bh / 2 + 36) + '" text-anchor="middle" font-size="11.5" fill="var(--c-muted)" font-family="system-ui, sans-serif">' + mean + '</text>';
      }
    });
    // a soft highlight so it looks round
    s += '<rect x="' + (x0 + 8) + '" y="' + (cy - bh / 2 + 5) + '" width="' + (x1 - x0 - 16) + '" height="5" rx="2.5" fill="#fff" opacity=".25"/>';
    return s + '</svg>';
  };
})();
