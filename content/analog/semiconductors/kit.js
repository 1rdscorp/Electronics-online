/* Semiconductor devices — shared helpers for the sims in this folder.
 * Drawing of carriers / ions / flashes, colour mixing, a split-scale I–V axis, and the
 * diode and transistor models used by several sims. Everything hangs off EL.semiKit.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = (EL.semiKit = {});
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------------ colour */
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
   * NPN transistor symbol centred at (x,y), circle radius s.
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
})();
