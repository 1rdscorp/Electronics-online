/* Semiconductor devices — shared helpers for the sims in this folder.
 * Drawing of carriers / ions / flashes, color mixing, a split-scale I–V axis, and the
 * diode and transistor models used by several sims. Everything hangs off EL.semiKit.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = (EL.semiKit = {});
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------------ color */
  const cache = {};
  function parse(c) {
    if (cache[c]) return cache[c];
    let r = 128, g = 128, b = 128, a = 1;
    const s = String(c || '').trim();
    let m;
    if ((m = s.match(/^#([0-9a-f]{3,8})$/i))) {
      let hx = m[1];
      if (hx.length === 3 || hx.length === 4) hx = hx.split('').map((x) => x + x).join('');
      r = parseInt(hx.slice(0, 2), 16);
      g = parseInt(hx.slice(2, 4), 16);
      b = parseInt(hx.slice(4, 6), 16);
      if (hx.length === 8) a = parseInt(hx.slice(6, 8), 16) / 255;
    } else if ((m = s.match(/^rgba?\(([^)]+)\)$/i))) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      r = p[0]; g = p[1]; b = p[2];
      if (p.length > 3) a = p[3];
    }
    return (cache[c] = [r, g, b, a]);
  }
  K.rgba = (c, a) => {
    const p = parse(c);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
  };
  K.mix = (c1, c2, t) => {
    const A = parse(c1), B = parse(c2);
    const f = (i) => Math.round(A[i] + (B[i] - A[i]) * t);
    return 'rgb(' + f(0) + ',' + f(1) + ',' + f(2) + ')';
  };
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.rand = (a, b) => a + Math.random() * (b - a);

  /** Accumulate a rate (events per second) and return how many events fire this frame. */
  K.events = (state, key, rate, dt) => {
    state[key] = (state[key] || 0) + Math.max(0, rate) * dt;
    let n = 0;
    while (state[key] >= 1) {
      state[key] -= 1;
      n++;
    }
    // a little jitter so events do not look metronomic
    if (n === 0 && rate > 0 && Math.random() < rate * dt * 0.15) n = 1;
    return n;
  };

  /* ---------------------------------------------------------- carriers */
  /** Free electron: filled dot with a minus. */
  K.electron = (g, x, y, r, T, o = {}) => {
    g.save();
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.glow) {
      g.shadowColor = T.electron;
      g.shadowBlur = o.glow;
    }
    g.fillStyle = o.color || T.electron;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.shadowBlur = 0;
    if (r >= 2.8) {
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      g.lineWidth = Math.max(1, r * 0.3);
      g.beginPath();
      g.moveTo(x - r * 0.48, y);
      g.lineTo(x + r * 0.48, y);
      g.stroke();
    }
    g.restore();
  };

  /** Hole: an open ring with a plus — an empty place where an electron is missing. */
  K.hole = (g, x, y, r, T, o = {}) => {
    g.save();
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.glow) {
      g.shadowColor = T.hole;
      g.shadowBlur = o.glow;
    }
    g.fillStyle = K.rgba(T.hole, T.dark ? 0.22 : 0.13);
    g.strokeStyle = T.hole;
    g.lineWidth = Math.max(1.3, r * 0.3);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.stroke();
    g.shadowBlur = 0;
    if (r >= 2.8) {
      g.lineWidth = Math.max(1, r * 0.26);
      g.beginPath();
      g.moveTo(x - r * 0.45, y);
      g.lineTo(x + r * 0.45, y);
      g.moveTo(x, y - r * 0.45);
      g.lineTo(x, y + r * 0.45);
      g.stroke();
    }
    g.restore();
  };

  /** Fixed ion in the lattice: a small rounded square with its sign (+ donor, − acceptor). */
  K.ion = (g, x, y, s, sign, T, o = {}) => {
    const col = sign > 0 ? T.pos : T.neg;
    g.save();
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    D.roundRect(g, x - s / 2, y - s / 2, s, s, Math.max(1.5, s * 0.22));
    g.fillStyle = K.rgba(col, T.dark ? 0.22 : 0.12);
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = Math.max(1, s * 0.12);
    g.stroke();
    g.lineWidth = Math.max(1.1, s * 0.14);
    g.beginPath();
    g.moveTo(x - s * 0.28, y);
    g.lineTo(x + s * 0.28, y);
    if (sign > 0) {
      g.moveTo(x, y - s * 0.28);
      g.lineTo(x, y + s * 0.28);
    }
    g.stroke();
    g.restore();
  };

  /** Recombination / generation flash. k = age 0..1. */
  K.flash = (g, x, y, k, T, color) => {
    const c = color || T.glow;
    const r = 4 + k * 18;
    g.save();
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, K.rgba(c, 0.85 * (1 - k)));
    gr.addColorStop(0.5, K.rgba(c, 0.35 * (1 - k)));
    gr.addColorStop(1, K.rgba(c, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.strokeStyle = K.rgba(c, 0.8 * (1 - k));
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(x, y, r * 0.8, 0, TAU);
    g.stroke();
    g.restore();
  };

  /** Label with a soft background so it stays readable over busy drawings. */
  K.tag = (g, text, x, y, T, o = {}) =>
    D.label(g, text, x, y, Object.assign({ size: 12, bg: K.rgba(T.simBg, 0.86), pad: 3, color: T.ink }, o));

  /** Text width with the theme font. */
  K.textW = (g, text, size, T, bold) => {
    g.save();
    g.font = (bold ? '600 ' : '') + size + 'px ' + T.font;
    const w = g.measureText(String(text).replace(/_\{([^}]*)\}/g, '$1')).width;
    g.restore();
    return w;
  };

  /**
   * Legend row that wraps. items: [{icon:(g,cx,cy)=>void, label}]. Returns the height used.
   * Pass draw=false to only measure.
   */
  K.legend = (g, items, x, y, maxW, T, draw = true) => {
    const size = 11.5;
    const lh = 18;
    let cx = x;
    let cy = y + lh / 2;
    let lines = 1;
    items.forEach((it) => {
      const w = 18 + K.textW(g, it.label, size, T) + 14;
      if (cx + w > x + maxW && cx > x) {
        cx = x;
        cy += lh;
        lines++;
      }
      if (draw) {
        it.icon(g, cx + 7, cy);
        D.label(g, it.label, cx + 17, cy, { size, color: T.muted });
      }
      cx += w;
    });
    return lines * lh;
  };

  /** Shaded region with a light inner edge (crystal / well look). */
  K.block = (g, x, y, w, h, fill, T, o = {}) => {
    g.save();
    if (o.r) D.roundRect(g, x, y, w, h, o.r);
    else {
      g.beginPath();
      g.rect(x, y, w, h);
    }
    g.fillStyle = fill;
    g.fill();
    if (o.shade !== false) {
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, T.dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.35)');
      gr.addColorStop(1, T.dark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)');
      g.fillStyle = gr;
      g.fill();
    }
    if (o.stroke) {
      g.strokeStyle = o.stroke;
      g.lineWidth = o.lw || 1.2;
      g.stroke();
    }
    g.restore();
  };

  /** Metal contact pad. */
  K.metal = (g, x, y, w, h, T, label) => {
    g.save();
    D.roundRect(g, x, y, w, h, 2.5);
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, K.mix(T.metal, '#ffffff', T.dark ? 0.25 : 0.45));
    gr.addColorStop(1, T.metal);
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = K.mix(T.metal, T.ink, 0.35);
    g.lineWidth = 1;
    g.stroke();
    g.restore();
    if (label) D.label(g, label, x + w / 2, y + h / 2 + 0.5, { align: 'center', size: Math.min(12, h * 0.8), bold: true, color: T.dark ? '#f1f4fa' : '#1b2233' });
  };

  /** "Nice" axis maximum: 1, 2, 2.5, 5 × 10^n at or above v. */
  K.niceMax = (v) => {
    if (!(v > 0)) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v)));
    const m = v / e;
    const n = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
    return n * e;
  };

  /** Axis scale with 1-2-2.5-5 steps: returns {top, step, n} with top >= v. */
  K.niceScale = (v, n = 4) => {
    if (!(v > 0)) return { top: 1, step: 0.25, n: 4 };
    const raw = v / n;
    const e = Math.pow(10, Math.floor(Math.log10(raw)));
    const m = raw / e;
    const st = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e;
    const k = Math.max(1, Math.ceil(v / st - 1e-9));
    return { top: k * st, step: st, n: k };
  };

  /** Engineering format for currents on small plots. */
  K.fmtI = (a) => {
    const v = Math.abs(a);
    if (v === 0) return '0';
    if (v >= 1) return EL.util.sig(a, 3) + ' A';
    if (v >= 1e-3) return EL.util.sig(a * 1e3, 3) + ' mA';
    if (v >= 1e-6) return EL.util.sig(a * 1e6, 3) + ' µA';
    if (v >= 1e-9) return EL.util.sig(a * 1e9, 3) + ' nA';
    return EL.util.sig(a * 1e12, 3) + ' pA';
  };

  /**
   * I–V axes with different scales for the reverse (left) and forward (right) halves,
   * as data books draw diode curves. r: {x,y,w,h}; o: {vr, vf, iTop, iBot, split (0..1 where V=0 sits)}
   * Returns {X(v), Y(i), x0 (V=0 px), y0 (I=0 px)}.
   */
  K.splitAxes = (g, r, o, T) => {
    const split = o.split == null ? 0.4 : o.split;
    const x0 = r.x + r.w * split;
    const top = o.iTop;
    const bot = o.iBot || 0;
    const y0 = r.y + (top / (top + bot)) * r.h;
    const X = (v) => (v >= 0 ? x0 + (v / o.vf) * (r.x + r.w - x0) : x0 + (v / o.vr) * (x0 - r.x));
    const Y = (i) => (i >= 0 ? y0 - (i / top) * (y0 - r.y) : y0 + (bot ? (-i / bot) * (r.y + r.h - y0) : 0));
    g.save();
    // grid
    g.strokeStyle = T.grid;
    g.lineWidth = 1;
    g.beginPath();
    const fT = o.fTicks || 5, rT = o.rTicks || 2, iT = o.iTicks || 4;
    for (let k = 1; k <= fT; k++) { const xx = Math.round(X((o.vf * k) / fT)) + 0.5; g.moveTo(xx, r.y); g.lineTo(xx, r.y + r.h); }
    for (let k = 1; k <= rT; k++) { const xx = Math.round(X((-o.vr * k) / rT)) + 0.5; g.moveTo(xx, r.y); g.lineTo(xx, r.y + r.h); }
    for (let k = 1; k <= iT; k++) { const yy = Math.round(Y((top * k) / iT)) + 0.5; g.moveTo(r.x, yy); g.lineTo(r.x + r.w, yy); }
    g.stroke();
    // axes
    g.strokeStyle = T.muted;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(r.x, Math.round(y0) + 0.5);
    g.lineTo(r.x + r.w, Math.round(y0) + 0.5);
    g.moveTo(Math.round(x0) + 0.5, r.y);
    g.lineTo(Math.round(x0) + 0.5, r.y + r.h);
    g.stroke();
    // break marks on the V axis to show the scales differ
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x0 - 9, y0 + 5);
    g.lineTo(x0 - 5, y0 - 5);
    g.moveTo(x0 - 14, y0 + 5);
    g.lineTo(x0 - 10, y0 - 5);
    g.stroke();
    g.restore();
    const lab = { size: 10, color: T.muted, mono: true, align: 'center' };
    for (let k = 1; k <= fT; k++) {
      const v = (o.vf * k) / fT;
      D.label(g, EL.util.sig(v, 2), X(v), y0 + 11, lab);
    }
    for (let k = 1; k <= rT; k++) {
      const v = (-o.vr * k) / rT;
      D.label(g, EL.util.sig(v, 2).replace('-', '−'), X(v), y0 + 11, lab);
    }
    for (let k = 1; k <= iT; k++) {
      const i = (top * k) / iT;
      D.label(g, o.fmtI ? o.fmtI(i) : K.fmtI(i), x0 - 5, Y(i), { size: 10, color: T.muted, mono: true, align: 'right' });
    }
    return { X, Y, x0, y0 };
  };

  /**
   * NPN transistor symbol centered at (x,y), circle radius s.
   * Returns pin positions {b, c, e} (each [x,y]) at the ends of the short leads.
   */
  K.npnSymbol = (g, x, y, s, T, o = {}) => {
    const col = o.color || T.wire;
    const bx = x - s * 0.32;
    const cx = x + s * 0.42;
    g.save();
    g.strokeStyle = col;
    g.fillStyle = T.simBg;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, s, 0, TAU);
    g.fill();
    g.stroke();
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - s - 10, y);
    g.lineTo(bx, y);
    g.moveTo(bx, y - s * 0.22);
    g.lineTo(cx, y - s * 0.62);
    g.lineTo(cx, y - s - 10);
    g.moveTo(bx, y + s * 0.22);
    g.lineTo(cx, y + s * 0.62);
    g.lineTo(cx, y + s + 10);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(bx, y - s * 0.5);
    g.lineTo(bx, y + s * 0.5);
    g.stroke();
    g.restore();
    // emitter arrow (points out, away from the base)
    const ax0 = bx + (cx - bx) * 0.55, ay0 = y + s * 0.22 + (s * 0.4) * 0.55;
    D.arrow(g, bx + (cx - bx) * 0.2, y + s * 0.22 + s * 0.4 * 0.2, ax0 + (cx - bx) * 0.25, ay0 + s * 0.4 * 0.25, { color: col, width: 2.4, head: 8 });
    return { b: [x - s - 10, y], c: [cx, y - s - 10], e: [cx, y + s + 10] };
  };

  /** Bench power-supply box with an LCD; terminals at the right edge (+ at yTop, − at yBot). */
  K.supplyBox = (g, x, yTop, yBot, w, T, title, text) => {
    g.save();
    D.roundRect(g, x, yTop - 16, w, yBot - yTop + 32, 8);
    g.fillStyle = T.panel;
    g.fill();
    g.strokeStyle = T.line;
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
    D.label(g, title, x + w / 2, yTop - 3, { align: 'center', size: 10, bold: true, color: T.muted });
    const lh = 26;
    D.lcd(g, x + 5, (yTop + yBot) / 2 - lh / 2, w - 10, lh, text, { size: 13 });
    const term = (y, col, sign) => {
      D.dot(g, x + w, y, 5.5, col);
      D.dot(g, x + w, y, 2.2, T.simBg);
      D.label(g, sign, x + w - 11, y + 1, { align: 'center', bold: true, size: 12, color: col });
    };
    term(yTop, T.pos, '+');
    term(yBot, T.dark ? '#cbd5e1' : '#1f2937', '−');
    return x + w;
  };

  /** Round meter symbol; the font shrinks for two-letter units such as µA or mA. */
  K.meter = (g, x, y, letter, T, r = 14, color) => {
    const col = color || T.accent;
    g.save();
    g.fillStyle = T.simBg;
    g.strokeStyle = col;
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.stroke();
    g.restore();
    D.label(g, letter, x, y + 0.5, { align: 'center', bold: true, color: col, size: letter.length > 1 ? r * 0.72 : r * 0.95 });
  };

  /** Name and value written beside a vertical component (side −1 left, +1 right). */
  K.sideLabel = (g, x, y, name, value, side, T) => {
    const al = side < 0 ? 'right' : 'left';
    D.label(g, name, x + side * 14, y - 7, { align: al, size: 12.5, bold: true, color: T.ink });
    if (value) D.label(g, value, x + side * 14, y + 9, { align: al, size: 11, mono: true, color: T.muted });
  };

  /* ------------------------------------------------------------ models */
  const VT = 0.025852;
  K.VT = VT;
  /** Diode models used by the curve tracer and the junction animation. */
  K.DIODES = {
    si: { id: 'si', name: 'Silicon', short: 'Si', Is: 8e-12, n: 1.29, rB: 0.5, knee: 0.7, maxI: 0.2 },
    ge: { id: 'ge', name: 'Germanium', short: 'Ge', Is: 1.3e-6, n: 1.29, rB: 1.5, knee: 0.3, maxI: 0.1 },
    led: { id: 'led', name: 'Red LED', short: 'LED', Is: 7.7e-18, n: 2.0, rB: 5, knee: 1.8, maxI: 0.03, maxVr: 5 },
    zener: { id: 'zener', name: 'Zener 5.1 V', short: 'Zener', Is: 8e-12, n: 1.29, rB: 0.8, knee: 0.7, Vz: 5.1, Izs: 1e-3, nz: 0.05, maxI: 0.1 },
  };
  /** Junction current for junction voltage vj (no bulk resistance). */
  K.diodeIj = (m, vj) => {
    let i = m.Is * (Math.exp(Math.min(vj / (m.n * VT), 80)) - 1);
    if (m.Vz) i -= m.Izs * Math.exp(Math.min((-vj - m.Vz) / m.nz, 80));
    return i;
  };
  /** Diode current at terminal voltage v (includes bulk resistance). */
  K.diodeI = (m, v) => {
    // solve v = vj + I(vj) rB by bisection on vj
    let lo = Math.min(v, 0) - 1, hi = Math.max(v, 0) + 1;
    for (let k = 0; k < 70; k++) {
      const mid = (lo + hi) / 2;
      if (v - mid - K.diodeIj(m, mid) * m.rB > 0) lo = mid;
      else hi = mid;
    }
    return K.diodeIj(m, (lo + hi) / 2);
  };
  /** Supply Vs, series resistor R, diode m. Returns {Vd, Id, Vj}. */
  K.solveSeries = (m, Vs, R) => {
    let lo = -Math.abs(Vs) - 1, hi = Math.abs(Vs) + 1;
    for (let k = 0; k < 90; k++) {
      const mid = (lo + hi) / 2;
      if (Vs - mid - K.diodeIj(m, mid) * (R + m.rB) > 0) lo = mid;
      else hi = mid;
    }
    const vj = (lo + hi) / 2;
    const Id = K.diodeIj(m, vj);
    return { Vj: vj, Id, Vd: vj + Id * m.rB };
  };

  /**
   * Simple Ebers–Moll NPN model. o: {Is, n, betaF, betaR, VA}
   * Returns {IC, IB, IE, IF} for VBE and VCE.
   */
  K.npn = (o, VBE, VCE) => {
    const nVt = o.n * VT;
    const IF = o.Is * (Math.exp(Math.min(VBE / nVt, 80)) - 1);
    const IR = o.Is * (Math.exp(Math.min((VBE - VCE) / nVt, 80)) - 1);
    const early = 1 + Math.max(0, VCE) / (o.VA || 1e9);
    const IC = (IF - IR) * early - IR / o.betaR;
    const IB = IF / o.betaF + IR / o.betaR;
    return { IC, IB, IE: IC + IB, IF };
  };
  /* --------------------------------------------------------- lesson figures */
  // Static figures cannot measure the screen, so a figure that would be unreadable when shrunk
  // onto a phone is supplied twice — a wide and a narrow drawing — and a media query picks one.
  let figN = 0;
  K.figPair = (wide, narrow, bp) => {
    const c = 'semi-fig-' + ++figN;
    const w = bp || 560;
    return '<style>.' + c + 'w{display:flex;justify-content:center;width:100%}.' + c + 'n{display:none;width:100%;text-align:center}' +
      '@media (max-width:' + w + 'px){.' + c + 'w{display:none}.' + c + 'n{display:block}}</style>' +
      '<div class="' + c + 'w">' + wide + '</div><div class="' + c + 'n">' + narrow + '</div>';
  };

  /* ------------------------------------------- lesson figures: an inline-SVG builder
   * K.fig(width, height, ariaLabel) -> builder b. Every color is a CSS variable (K.C), so the
   * figures follow the light, dark and sepia themes; the page behind a figure is K.C.bg.
   *   b.wire(points, o), b.line(x1,y1,x2,y2,o)   polyline / line; o: {c, w, dash, op}
   *   b.path(d, o)                               any path; o: {c, w, fill, dash, op, fop}
   *   b.rect(x,y,w,h,o), b.circle(x,y,r,o), b.poly(points,o)   o: {c, w, fill, r, dash, op, fop}
   *   b.text(x, y, s, o)      "_{..}" subscript, "^{..}" superscript; o: {a:'l'|'r', sz, b, c, mono, it, halo}
   *   b.arrow(x1,y1,x2,y2,o)  filled head at (x2,y2); o: {c, w, head, both, dash}
   *   b.dot(x,y), b.term(x,y), b.gnd(x,y)        junction dot, open terminal, ground symbol
   *   b.res, b.bat, b.cap, b.coil, b.diode, b.sw (x1,y1,x2,y2,o)   two-terminal parts between two points
   *       bat: the long (+) plate faces (x1,y1). diode: anode at (x1,y1); o: {kind:'led'|'zener', fill, s, side}
   *       sw: o.open draws the lever lifted
   *   b.bjt(x, y, o) -> {b, c, e}    NPN (o.pnp for PNP), base lead to the left
   *   b.nmos(x, y, o) -> {g, d, s}   n-channel enhancement MOSFET, gate lead to the left
   *   b.meter(x, y, letter, o)       round meter symbol
   *   b.axes(r, a) -> {X, Y}         plot frame r:{x,y,w,h}; a:{x0,x1,y0,y1, xt:[ticks], yt:[ticks], fx, fy, xl, yl, grid}
   *   b.curve(fn, P, v0, v1, o)      y = fn(x) drawn through the scale P from b.axes, clipped to the frame
   *   b.raw(s), b.svg(width)         raw SVG; the finished <svg> string
   */
  const FC = (K.C = {
    ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', line: 'var(--c-line)', grid: 'var(--c-grid)',
    panel: 'var(--c-panel)', bg: 'var(--c-sim-bg)', accent: 'var(--c-accent)', analog: 'var(--c-analog)',
    good: 'var(--c-good)', bad: 'var(--c-bad)', warn: 'var(--c-warn)', pos: 'var(--c-pos)', neg: 'var(--c-neg)',
    electron: 'var(--c-electron)', hole: 'var(--c-hole)', field: 'var(--c-field)', copper: 'var(--c-copper)',
    metal: 'var(--c-metal)', ntype: 'var(--c-ntype)', ptype: 'var(--c-ptype)', oxide: 'var(--c-oxide)',
  });
  const fx = (v) => String(Math.round(v * 10) / 10);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  K.fig = (W, H, aria) => {
    const out = [];
    const b = { C: FC, W, H };
    const shape = (q, dflt) =>
      'fill:' + (q.fill || 'none') + ';stroke:' + (q.c || dflt || FC.ink) + ';stroke-width:' + (q.w == null ? 2.2 : q.w) +
      ';stroke-linejoin:round;stroke-linecap:' + (q.cap || 'round') + (q.dash ? ';stroke-dasharray:' + q.dash : '') +
      (q.op != null ? ';opacity:' + q.op : '') + (q.fop != null ? ';fill-opacity:' + q.fop : '');
    // unit vector along a part and its normal
    const geo = (x1, y1, x2, y2) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      return { L, ux, uy, nx: -uy, ny: ux, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
    };
    b.raw = (s) => out.push(s);
    b.path = (d, q) => out.push('<path d="' + d + '" style="' + shape(q || {}) + '"/>');
    b.wire = (pts, q) => b.path(pts.map((p, i) => (i ? 'L' : 'M') + fx(p[0]) + ',' + fx(p[1])).join(''), Object.assign({ c: FC.wire }, q));
    b.line = (x1, y1, x2, y2, q) => b.wire([[x1, y1], [x2, y2]], q);
    b.poly = (pts, q) => b.path(pts.map((p, i) => (i ? 'L' : 'M') + fx(p[0]) + ',' + fx(p[1])).join('') + 'Z', q);
    b.rect = (x, y, w, h, q) => {
      q = q || {};
      out.push('<rect x="' + fx(x) + '" y="' + fx(y) + '" width="' + fx(w) + '" height="' + fx(h) + '" rx="' + (q.r || 0) + '" style="' + shape(q, FC.line) + '"/>');
    };
    b.circle = (x, y, r, q) => out.push('<circle cx="' + fx(x) + '" cy="' + fx(y) + '" r="' + fx(r) + '" style="' + shape(q || {}) + '"/>');
    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 13;
      let body = '';
      let off = 0;
      String(s).split(/(_\{[^}]*\}|\^\{[^}]*\})/).forEach((p) => {
        if (!p) return;
        const sub = p[0] === '_' && p[1] === '{';
        const sup = p[0] === '^' && p[1] === '{';
        if (sub || sup) {
          const to = sub ? sz * 0.26 : -sz * 0.4;
          body += '<tspan dy="' + fx(to - off) + '" style="font-size:' + fx(sz * 0.76) + 'px">' + esc(p.slice(2, -1)) + '</tspan>';
          off = to;
        } else {
          body += off ? '<tspan dy="' + fx(-off) + '">' + esc(p) + '</tspan>' : esc(p);
          off = 0;
        }
      });
      const font = (q.b === 0 ? '500 ' : q.b === 2 ? '700 ' : '600 ') + (q.it ? 'italic ' : '') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      out.push('<text x="' + fx(x) + '" y="' + fx(y) + '" text-anchor="' + ({ l: 'start', r: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || FC.ink) +
        (q.halo ? ';paint-order:stroke;stroke:' + FC.bg + ';stroke-width:4px;stroke-linejoin:round' : '') + '">' + body + '</text>');
    };
    const head = (x, y, ux, uy, hd, c) =>
      b.poly([[x, y], [x - ux * hd - uy * hd * 0.5, y - uy * hd + ux * hd * 0.5], [x - ux * hd + uy * hd * 0.5, y - uy * hd - ux * hd * 0.5]], { fill: c, c: 'none', w: 0 });
    b.arrow = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const g = geo(x1, y1, x2, y2);
      const hd = q.head || 8;
      b.line(x1 + (q.both ? g.ux * hd * 0.8 : 0), y1 + (q.both ? g.uy * hd * 0.8 : 0), x2 - g.ux * hd * 0.8, y2 - g.uy * hd * 0.8, { c, w: q.w || 2, dash: q.dash, cap: 'butt' });
      head(x2, y2, g.ux, g.uy, hd, c);
      if (q.both) head(x1, y1, -g.ux, -g.uy, hd, c);
    };
    b.dot = (x, y, q) => b.circle(x, y, (q && q.r) || 3.6, { fill: (q && q.c) || FC.wire, c: 'none', w: 0 });
    b.term = (x, y, q) => b.circle(x, y, 4.5, { fill: FC.bg, c: (q && q.c) || FC.wire, w: 2 });
    b.gnd = (x, y, q) => {
      const c = (q && q.c) || FC.wire;
      b.line(x, y, x, y + 9, { c });
      b.line(x - 11, y + 9, x + 11, y + 9, { c });
      b.line(x - 7, y + 14, x + 7, y + 14, { c });
      b.line(x - 3, y + 19, x + 3, y + 19, { c });
    };
    // leads from both ends up to a part of length len in the middle; returns the part's two ends
    const leads = (x1, y1, x2, y2, len, c) => {
      const g = geo(x1, y1, x2, y2);
      const s = Math.max(0, (g.L - len) / 2);
      const A = [x1 + g.ux * s, y1 + g.uy * s];
      const B = [x2 - g.ux * s, y2 - g.uy * s];
      if (s > 0) {
        b.line(x1, y1, A[0], A[1], { c });
        b.line(B[0], B[1], x2, y2, { c });
      }
      return { g, A, B };
    };
    b.res = (x1, y1, x2, y2, q) => {
      q = q || {};
      const len = Math.min(q.len || 44, Math.hypot(x2 - x1, y2 - y1));
      const { g, A, B } = leads(x1, y1, x2, y2, len, q.lead);
      const pts = [A];
      for (let k = 0; k < 6; k++) {
        const t = (len * (k + 0.5)) / 6;
        const a = k % 2 ? 7 : -7;
        pts.push([A[0] + g.ux * t + g.nx * a, A[1] + g.uy * t + g.ny * a]);
      }
      pts.push(B);
      b.wire(pts, { c: q.c || FC.ink });
    };
    b.bat = (x1, y1, x2, y2, q) => {
      q = q || {};
      const { g, A, B } = leads(x1, y1, x2, y2, 9, q.lead);
      const c = q.c || FC.ink;
      b.line(A[0] - g.nx * 14, A[1] - g.ny * 14, A[0] + g.nx * 14, A[1] + g.ny * 14, { c, w: 2.4 });
      b.line(B[0] - g.nx * 8, B[1] - g.ny * 8, B[0] + g.nx * 8, B[1] + g.ny * 8, { c, w: 4.5, cap: 'butt' });
    };
    b.cap = (x1, y1, x2, y2, q) => {
      q = q || {};
      const { g, A, B } = leads(x1, y1, x2, y2, 8, q.lead);
      const c = q.c || FC.ink;
      b.line(A[0] - g.nx * 12, A[1] - g.ny * 12, A[0] + g.nx * 12, A[1] + g.ny * 12, { c, w: 2.6 });
      b.line(B[0] - g.nx * 12, B[1] - g.ny * 12, B[0] + g.nx * 12, B[1] + g.ny * 12, { c, w: 2.6 });
    };
    b.coil = (x1, y1, x2, y2, q) => {
      q = q || {};
      const n = q.n || 4;
      const r = q.r || 7;
      const { g, A } = leads(x1, y1, x2, y2, n * 2 * r, q.lead);
      let d = 'M' + fx(A[0]) + ',' + fx(A[1]);
      for (let k = 1; k <= n; k++) d += 'A' + r + ',' + r + ' 0 0 ' + (q.flip ? 0 : 1) + ' ' + fx(A[0] + g.ux * 2 * r * k) + ',' + fx(A[1] + g.uy * 2 * r * k);
      b.path(d, { c: q.c || FC.ink });
    };
    b.diode = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 10;
      const c = q.c || FC.ink;
      const { g, A, B } = leads(x1, y1, x2, y2, s * 1.8, q.lead);
      b.poly([[A[0] + g.nx * s, A[1] + g.ny * s], [A[0] - g.nx * s, A[1] - g.ny * s], B], { fill: q.fill || FC.bg, c, w: 2 });
      const e1 = [B[0] + g.nx * s, B[1] + g.ny * s];
      const e2 = [B[0] - g.nx * s, B[1] - g.ny * s];
      if (q.kind === 'zener') b.wire([[e1[0] - g.ux * 5, e1[1] - g.uy * 5], e1, e2, [e2[0] + g.ux * 5, e2[1] + g.uy * 5]], { c, w: 2.6 });
      else b.wire([e1, e2], { c, w: 2.8 });
      if (q.kind === 'led') {
        const sd = q.side || 1;
        const ex = g.nx * sd * 0.8 + g.ux * 0.6, ey = g.ny * sd * 0.8 + g.uy * 0.6;
        [-6, 5].forEach((t) => {
          const px = g.mx + g.nx * sd * (s + 4) + g.ux * t, py = g.my + g.ny * sd * (s + 4) + g.uy * t;
          b.arrow(px, py, px + ex * 15, py + ey * 15, { c: q.glow || c, w: 1.8, head: 6.5 });
        });
      }
    };
    b.sw = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const { g, A, B } = leads(x1, y1, x2, y2, 30, q.lead);
      const a = q.open ? -0.5 : 0;
      const ex = g.ux * Math.cos(a) - g.uy * Math.sin(a), ey = g.ux * Math.sin(a) + g.uy * Math.cos(a);
      b.line(A[0], A[1], A[0] + ex * 30, A[1] + ey * 30, { c, w: 2.4 });
      b.circle(A[0], A[1], 3.2, { fill: FC.bg, c, w: 1.8 });
      b.circle(B[0], B[1], 3.2, { fill: FC.bg, c, w: 1.8 });
    };
    b.meter = (x, y, letter, q) => {
      q = q || {};
      b.circle(x, y, q.r || 14, { fill: FC.bg, c: q.c || FC.accent, w: 2 });
      b.text(x, y + 4.5, letter, { sz: 13, c: q.c || FC.accent });
    };
    b.bjt = (x, y, q) => {
      q = q || {};
      const s = q.s || 22;
      const c = q.c || FC.ink;
      const bx = x - s * 0.3, cx = x + s * 0.45, ld = q.lead == null ? 12 : q.lead;
      b.circle(x, y, s, { fill: FC.bg, c: FC.line, w: 1.5 });
      b.line(x - s - ld, y, bx, y);
      b.line(bx, y - s * 0.55, bx, y + s * 0.55, { c, w: 4, cap: 'butt' });
      b.wire([[bx, y - s * 0.2], [cx, y - s * 0.68]], { c });
      b.line(cx, y - s * 0.68, cx, y - s - ld);
      b.line(cx, y + s * 0.68, cx, y + s + ld);
      const g = geo(bx, y + s * 0.2, cx, y + s * 0.68);
      if (q.pnp) {
        b.wire([[bx, y + s * 0.2], [cx, y + s * 0.68]], { c });
        head(bx + g.ux * 3, y + s * 0.2 + g.uy * 3, -g.ux, -g.uy, 9, c);
      } else b.arrow(bx, y + s * 0.2, cx, y + s * 0.68, { c, w: 2.2, head: 9 });
      return { b: [x - s - ld, y], c: [cx, y - s - ld], e: [cx, y + s + ld] };
    };
    b.nmos = (x, y, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const ld = q.lead == null ? 22 : q.lead;
      b.line(x - 9, y - 19, x - 9, y + 19, { c, w: 2.6 }); // gate plate
      b.line(x - 9 - ld, y, x - 9, y);
      [[-25, -13], [-6, 6], [13, 25]].forEach((sg) => b.line(x, y + sg[0], x, y + sg[1], { c, w: 3.6, cap: 'butt' })); // broken channel: enhancement
      b.wire([[x, y - 19], [x + 24, y - 19]], { c });
      b.line(x + 24, y - 19, x + 24, y - 40);
      b.wire([[x, y + 19], [x + 24, y + 19]], { c });
      b.line(x + 24, y + 19, x + 24, y + 40);
      b.wire([[x + 11, y], [x + 24, y], [x + 24, y + 19]], { c }); // body tied to the source
      head(x + 2, y, -1, 0, 10, c); // arrow into the channel: n-channel
      b.dot(x + 24, y + 19, { r: 2.8, c });
      return { g: [x - 9 - ld, y], d: [x + 24, y - 40], s: [x + 24, y + 40] };
    };
    b.axes = (r, a) => {
      const X = (v) => r.x + ((v - a.x0) / (a.x1 - a.x0)) * r.w;
      const Y = (v) => r.y + r.h - ((v - a.y0) / (a.y1 - a.y0)) * r.h;
      const ax = X(Math.max(a.x0, Math.min(0, a.x1)));
      const ay = Y(Math.max(a.y0, Math.min(0, a.y1)));
      if (a.grid !== false) {
        (a.xt || []).forEach((v) => b.line(X(v), r.y, X(v), r.y + r.h, { c: FC.grid, w: 1 }));
        (a.yt || []).forEach((v) => b.line(r.x, Y(v), r.x + r.w, Y(v), { c: FC.grid, w: 1 }));
      }
      b.line(r.x, ay, r.x + r.w, ay, { c: FC.muted, w: 1.5 });
      b.line(ax, r.y, ax, r.y + r.h, { c: FC.muted, w: 1.5 });
      const lab = (v, f) => (f ? f(v) : String(v)).replace('-', '−');
      (a.xt || []).forEach((v) => {
        b.line(X(v), ay, X(v), ay + 4, { c: FC.muted, w: 1.5 });
        b.text(X(v), ay + 17, lab(v, a.fx), { sz: 11.5, c: FC.muted, mono: 1, b: 0 });
      });
      (a.yt || []).forEach((v) => {
        b.line(ax - 4, Y(v), ax, Y(v), { c: FC.muted, w: 1.5 });
        b.text(ax - 7, Y(v) + 4, lab(v, a.fy), { sz: 11.5, c: FC.muted, mono: 1, b: 0, a: 'r' });
      });
      if (a.xl) b.text(r.x + r.w, ay + (a.xt && a.xt.length ? 34 : 18), a.xl, { sz: 12.5, a: 'r' });
      if (a.yl) b.text(ax + (a.ylx || 0), r.y - 8, a.yl, { sz: 12.5, a: a.yla || 'l' });
      return { X, Y, r, a };
    };
    b.curve = (fn, P, v0, v1, q) => {
      q = q || {};
      const n = q.n || 160;
      const lo = P.r.y - 0.5, hi = P.r.y + P.r.h + 0.5;
      let d = '';
      let pen = false;
      for (let k = 0; k <= n; k++) {
        const v = v0 + ((v1 - v0) * k) / n;
        const y = P.Y(fn(v));
        if (!(y >= lo && y <= hi)) {
          pen = false;
          continue;
        }
        d += (pen ? 'L' : 'M') + fx(P.X(v)) + ',' + (Math.round(y * 100) / 100);
        pen = true;
      }
      b.path(d, Object.assign({ c: FC.analog, w: 2.5 }, q));
    };
    b.svg = (width) =>
      '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + (width || W) + '" role="img" aria-label="' + esc(aria || 'figure') + '">' + out.join('') + '</svg>';
    return b;
  };
})();
