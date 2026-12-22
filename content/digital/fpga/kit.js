/* Digital → HDL & FPGA design: FPGA architecture, synthesis and timing, clock-domain crossing.
 * Shared helpers for this folder (namespace EL.fpgaKit, F).
 *
 *   F.svg            theme-aware SVG builders for the lesson figures of this folder: text, wires, blocks, arrows,
 *                    flip-flops, multiplexers, waveforms, plot axes (listed above their definitions; colors are CSS variables)
 *   F.PLL            the example PLL used in the lesson, the sim, the lab and the exercises
 *   F.pll(fin, N, M, O)            frequencies and range checks
 *   F.BRAM           width × depth configurations of one 18 Kbit block RAM
 *   F.bramCount(words, width)      fewest blocks for a memory, with the best configuration
 *   F.lutTree(n, k)  LUTs and levels for an n-input AND/OR/XOR tree in k-input LUTs
 *   F.mapLuts(net, k)              depth-optimal k-LUT cover of a small 2-input gate network (cut enumeration)
 *   F.mtbf(o)        synchronizer MTBF; F.trSync(n, T, tcq, tsu, tlogic) resolution time for n stages
 *   F.gray / F.grayToBin / F.bin, F.sci (text) and F.sciTex (formula), F.rng(seed) seeded random numbers
 * Builds on EL.blocksKit and EL.regKit (used read-only by the sims).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const F = (EL.fpgaKit = EL.fpgaKit || {});

  /* ------------------------------------------------------------ numbers */
  F.bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  F.gray = (n) => (n ^ (n >>> 1)) >>> 0;
  F.grayToBin = (g) => {
    let b = g >>> 0;
    for (let s = g >>> 1; s; s >>>= 1) b ^= s;
    return b >>> 0;
  };
  /** Small seeded random generator (mulberry32): same seed, same sequence — so lab results repeat. */
  F.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  F.popcount = (x) => {
    let c = 0;
    for (x >>>= 0; x; x >>>= 1) c += x & 1;
    return c;
  };
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  /** 1.23e8 → "1.2 × 10⁸" (plain text, for canvases and readouts). */
  F.sci = function (x, digits = 2) {
    if (!isFinite(x)) return '∞';
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e <= 3) return String(Number(x.toPrecision(Math.max(digits, 1) + (e > 1 ? 1 : 0))));
    let m = Number((x / Math.pow(10, e)).toPrecision(digits));
    let ee = e;
    if (Math.abs(m) >= 10) {
      m /= 10;
      ee += 1;
    }
    return m + ' × 10' + String(ee).split('').map((c) => SUP[c] || c).join('');
  };
  /** Same, as a formula: "1.2 \times 10^{8}". */
  F.sciTex = function (x, digits = 2) {
    if (!isFinite(x)) return '\\infty';
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e <= 3) return String(Number(x.toPrecision(Math.max(digits, 1) + (e > 1 ? 1 : 0))));
    let m = Number((x / Math.pow(10, e)).toPrecision(digits));
    let ee = e;
    if (Math.abs(m) >= 10) {
      m /= 10;
      ee += 1;
    }
    return m + ' \\times 10^{' + ee + '}';
  };
  /** Round to 2 decimals and print without trailing zeros. */
  F.r2 = (v) => Math.round(v * 100) / 100;
  F.ns = (v) => {
    const r = F.r2(v);
    return (Math.abs(r) < 0.005 ? '0.00' : r.toFixed(2)).replace('-', '−') + ' ns';
  };

  /* ------------------------------------------------------------ PLL */
  /** The example PLL of this course (realistic ranges for a mid-range FPGA, rounded). */
  F.PLL = { N: [1, 8], M: [2, 64], O: [1, 128], pfd: [10, 100], vco: [600, 1200] };
  /** Frequencies in MHz and whether the setting is legal. */
  F.pll = function (fin, N, M, O) {
    const P = F.PLL;
    const fpfd = fin / N;
    const fvco = (fin * M) / N;
    const fout = fvco / O;
    let reason = '';
    if (N < P.N[0] || N > P.N[1] || M < P.M[0] || M > P.M[1] || O < P.O[0] || O > P.O[1]) reason = 'divider out of range';
    else if (fpfd < P.pfd[0] || fpfd > P.pfd[1]) reason = 'phase-detector frequency ' + F.mhz(fpfd) + ' is outside ' + P.pfd[0] + '–' + P.pfd[1] + ' MHz';
    else if (fvco < P.vco[0] || fvco > P.vco[1]) reason = 'VCO frequency ' + F.mhz(fvco) + ' is outside ' + P.vco[0] + '–' + P.vco[1] + ' MHz';
    return { fin, N, M, O, fpfd, fvco, fout, valid: !reason, reason };
  };
  F.mhz = (f) => Number(f.toPrecision(5)) + ' MHz';
  /** All legal (N, M, O) that give exactly f_out (within 1 ppm) from f_in, smallest N first. */
  F.pllSolutions = function (fin, fout) {
    const P = F.PLL;
    const out = [];
    for (let N = P.N[0]; N <= P.N[1]; N++) {
      for (let M = P.M[0]; M <= P.M[1]; M++) {
        const fv = (fin * M) / N;
        if (fv < P.vco[0] || fv > P.vco[1]) continue;
        const O = Math.round(fv / fout);
        if (O < P.O[0] || O > P.O[1]) continue;
        const s = F.pll(fin, N, M, O);
        if (s.valid && Math.abs(s.fout - fout) / fout < 1e-6) out.push(s);
      }
    }
    return out;
  };

  /* ------------------------------------------------------------ block RAM */
  /** Width × depth configurations of one 18 Kbit block (16 Kbit + 2 Kbit parity in the ×9/×18/×36 widths). */
  F.BRAM = [
    { w: 1, d: 16384 },
    { w: 2, d: 8192 },
    { w: 4, d: 4096 },
    { w: 9, d: 2048 },
    { w: 18, d: 1024 },
    { w: 36, d: 512 },
  ];
  F.bramLabel = (c) => (c.d >= 1024 ? c.d / 1024 + 'K' : String(c.d)) + ' × ' + c.w;
  /** Fewest 18 Kbit blocks for a words × width memory: {blocks, cfg, cols, rows, all:[{cfg, cols, rows, blocks}]}. */
  F.bramCount = function (words, width) {
    const all = F.BRAM.map((cfg) => {
      const cols = Math.ceil(width / cfg.w);
      const rows = Math.ceil(words / cfg.d);
      return { cfg, cols, rows, blocks: cols * rows };
    });
    let best = all[0];
    all.forEach((a) => {
      if (a.blocks < best.blocks || (a.blocks === best.blocks && a.cols * a.cfg.w - width < best.cols * best.cfg.w - width)) best = a;
    });
    return { blocks: best.blocks, cfg: best.cfg, cols: best.cols, rows: best.rows, all };
  };

  /* ------------------------------------------------------------ LUT counting */
  /** An n-input AND/OR/XOR (any associative function of all n inputs) built from k-input LUTs. */
  F.lutTree = function (n, k) {
    if (n <= 1) return { luts: 0, levels: 0 };
    const luts = Math.ceil((n - 1) / (k - 1));
    let levels = 0;
    let cap = 1;
    while (cap < n) {
      cap *= k;
      levels++;
    }
    return { luts, levels };
  };

  /**
   * Depth-optimal LUT mapping of a small network of 1- and 2-input gates by cut enumeration
   * (ties between equally deep cuts are broken by area flow, so shared logic is not duplicated needlessly).
   * net = { inputs: ['a', …], gates: [{id, op, a, b}], outputs: ['y', …] } (gates in topological order;
   *   op: AND OR XOR XNOR NAND NOR NOT BUF; a/b are input names or gate ids).
   * Returns { luts: [{id, root, leaves:[…], members:[gate ids], level}], levels, depth: {id: level} }.
   */
  F.mapLuts = function (net, k) {
    const isIn = new Set(net.inputs);
    const G = {};
    net.gates.forEach((g) => (G[g.id] = g));
    const cuts = {};
    const depth = {};
    const best = {};
    const af = {}; // area flow: estimated LUTs needed for a signal, shared among its fanouts
    const fan = {};
    net.gates.forEach((g) => [g.a, g.b].forEach((x) => x != null && (fan[x] = (fan[x] || 0) + 1)));
    net.outputs.forEach((x) => (fan[x] = (fan[x] || 0) + 1));
    net.inputs.forEach((x) => {
      cuts[x] = [[x]];
      depth[x] = 0;
      af[x] = 0;
    });
    const key = (c) => c.slice().sort().join(',');
    net.gates.forEach((g) => {
      const fins = [g.a, g.b].filter((x) => x != null);
      let cand = [[]];
      fins.forEach((f) => {
        const next = [];
        cand.forEach((c) => cuts[f].forEach((cf) => {
          const u = Array.from(new Set(c.concat(cf)));
          if (u.length <= k) next.push(u);
        }));
        cand = next;
      });
      // dedupe and drop dominated cuts (a superset of another cut)
      const seen = new Set();
      cand = cand.filter((c) => {
        const kk = key(c);
        if (seen.has(kk)) return false;
        seen.add(kk);
        return true;
      });
      cand = cand.filter((c) => !cand.some((o) => o !== c && o.length < c.length && o.every((x) => c.includes(x))));
      const lvl = (c) => 1 + Math.max(...c.map((x) => depth[x]));
      const flow = (c) => 1 + c.reduce((s, x) => s + af[x], 0);
      cand.sort((p, q) => lvl(p) - lvl(q) || flow(p) - flow(q) || p.length - q.length || key(p).localeCompare(key(q)));
      best[g.id] = cand[0];
      depth[g.id] = lvl(cand[0]);
      af[g.id] = flow(cand[0]) / Math.max(1, fan[g.id] || 1);
      cuts[g.id] = [[g.id]].concat(cand.slice(0, 40));
    });
    // cover from the outputs
    const luts = [];
    const done = {};
    const need = net.outputs.filter((o) => !isIn.has(o));
    while (need.length) {
      const r = need.shift();
      if (done[r]) continue;
      const leaves = best[r];
      // members: gates between the root and the leaves
      const members = [];
      const walk = (x) => {
        if (leaves.includes(x) || isIn.has(x) || members.includes(x)) return;
        members.push(x);
        [G[x].a, G[x].b].filter((y) => y != null).forEach(walk);
      };
      walk(r);
      done[r] = { id: 'L' + (luts.length + 1), root: r, leaves: leaves.slice(), members, level: depth[r] };
      luts.push(done[r]);
      leaves.forEach((l) => !isIn.has(l) && !done[l] && need.push(l));
    }
    return { luts, levels: Math.max(0, ...luts.map((l) => l.level)), depth };
  };

  /* ------------------------------------------------------------ synchronizers */
  /** Resolution time of an n-flip-flop synchronizer (n = 1: the output feeds logic of delay tlogic). */
  F.trSync = (n, T, tcq, tsu, tlogic) => (n <= 1 ? T - tcq - tlogic - tsu : (n - 1) * (T - tcq - tsu));
  /** MTBF in seconds. o: {tr, tau, tw, fclk, fdata} (seconds and hertz). */
  F.mtbf = (o) => Math.exp(o.tr / o.tau) / (o.tw * o.fclk * o.fdata);

  /* ------------------------------------------------------------ SVG figures
   * F.svg: the builders shared by the lesson figures of this folder, so that they have one look (the line weights
   * and label sizes of EL.dlogic.svg, whose gate symbols S.gate reuses). Colors are CSS variables only, so the
   * figures follow the light, dark and sepia themes. Points are [x, y] pairs; text reads "_{…}" as a subscript.
   *   S.open / S.close, S.text, S.title, S.note, S.line, S.wire, S.rect, S.block, S.dot, S.circle,
   *   S.arrow, S.path (polyline ending in an arrow), S.dim (a span with a label), S.divider,
   *   S.ff (D flip-flop), S.mux, S.cfg (configuration bit), S.xor, S.gate (distinctive-shape gate),
   *   S.wave / S.bus (waveforms in slots), S.sig / S.clock / S.span (waveforms on a time axis),
   *   S.axes (plot frame with ticks).
   */
  const S = (F.svg = {});
  const INK = 'var(--c-ink)';
  const WIRE = 'var(--c-wire)';
  const MUT = 'var(--c-muted)';
  const PANEL = 'var(--c-panel)';
  S.C = {
    ink: INK, wire: WIRE, mut: MUT, panel: PANEL, bg: 'var(--c-bg)', line: 'var(--c-line)', grid: 'var(--c-grid)',
    acc: 'var(--c-accent)', dig: 'var(--c-digital)', an: 'var(--c-analog)', good: 'var(--c-good)', bad: 'var(--c-bad)',
    warn: 'var(--c-warn)', field: 'var(--c-field)',
  };
  const n1 = (v) => Math.round(v * 10) / 10;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  S.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">';
  S.close = () => '</svg>';
  /** One line of text; `_{…}` becomes a subscript. o: {anchor, size (13), weight (500), color, mono, italic, raw} */
  S.text = (x, y, s, o = {}) => {
    const size = o.size || 13;
    const sub = Math.min(size, Math.max(11.5, n1(size * 0.8)));
    const d = n1(size * 0.24);
    const body = o.raw ? esc(s) : esc(s).replace(/_\{([^}]*)\}/g, (m, a) => '<tspan dy="' + d + '" style="font-size:' + sub + 'px">' + a + '</tspan><tspan dy="' + -d + '">&#8203;</tspan>');
    return '<text x="' + n1(x) + '" y="' + n1(y) + '"' + (o.anchor && o.anchor !== 'start' ? ' text-anchor="' + o.anchor + '"' : '') +
      ' style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 500) + ' ' + size + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || INK) + '">' + body + '</text>';
  };
  /** Panel title (bold, centered) and a secondary note (muted). */
  S.title = (x, y, s, o = {}) => S.text(x, y, s, Object.assign({ size: 13.5, weight: 700, anchor: 'middle' }, o));
  S.note = (x, y, s, o = {}) => S.text(x, y, s, Object.assign({ size: 12.5, color: MUT }, o));
  const stroke = (o, dflt, w) => 'stroke:' + (o.color || dflt) + ';stroke-width:' + (o.width || w) + (o.dash ? ';stroke-dasharray:' + o.dash : '');
  const poly = (pts) => pts.map((p) => n1(p[0]) + ',' + n1(p[1])).join(' ');
  /** Polyline in the ink color (outlines, axes); o: {color, width (2), dash, cap} */
  S.line = (pts, o = {}) => '<polyline points="' + poly(pts) + '" style="fill:none;' + stroke(o, INK, 2) + ';stroke-linejoin:round;stroke-linecap:' + (o.cap || 'round') + '"/>';
  /** Polyline in the wire color (signal wires). */
  S.wire = (pts, o = {}) => S.line(pts, Object.assign({ color: WIRE }, o));
  /** Rectangle. o: {rx (6), fill, color, width (2), dash, opacity (of the fill), tint: color → pale fill and outline of that color} */
  S.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + (o.rx == null ? 6 : o.rx) + '" style="fill:' + (o.tint || o.fill || PANEL) +
    ';' + stroke({ color: o.color || o.tint, width: o.width, dash: o.dash }, INK, 2) + (o.tint ? ';fill-opacity:' + (o.opacity == null ? 0.13 : o.opacity) : o.opacity != null ? ';fill-opacity:' + o.opacity : '') + '"/>';
  /** A labeled block: title (bold) and an optional second line. o: as S.rect, plus {sub, size, textColor, subSize} */
  S.block = (x, y, w, h, title, o = {}) => {
    const size = o.size || 13;
    const cy = y + h / 2;
    let s = S.rect(x, y, w, h, o);
    s += S.text(x + w / 2, cy + (o.sub ? -3 : size * 0.36), title, { size, weight: 700, anchor: 'middle', color: o.textColor || o.tint || INK });
    if (o.sub) s += S.text(x + w / 2, cy + 14, o.sub, { size: o.subSize || 12, anchor: 'middle', color: MUT });
    return s;
  };
  S.dot = (x, y, o = {}) => '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + (o.r || 3.6) + '" style="fill:' + (o.color || WIRE) + '"/>';
  S.circle = (x, y, r, o = {}) => '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '" style="fill:' + (o.fill || PANEL) + ';' + stroke(o, INK, 2) + '"/>';
  /** Straight arrow. o: {color, width (1.8), head (8), both, dash} */
  S.arrow = (x1, y1, x2, y2, o = {}) => {
    const col = o.color || INK;
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hd = o.head || 8;
    const tip = (x, y, d) =>
      '<polygon points="' + n1(x) + ',' + n1(y) + ' ' + n1(x - d * hd * Math.cos(a - 0.42)) + ',' + n1(y - d * hd * Math.sin(a - 0.42)) + ' ' + n1(x - d * hd * Math.cos(a + 0.42)) + ',' + n1(y - d * hd * Math.sin(a + 0.42)) + '" style="fill:' + col + '"/>';
    const back = hd * 0.7;
    return S.line([[x1 + (o.both ? back * Math.cos(a) : 0), y1 + (o.both ? back * Math.sin(a) : 0)], [x2 - back * Math.cos(a), y2 - back * Math.sin(a)]], { color: col, width: o.width || 1.8, dash: o.dash, cap: 'butt' }) +
      tip(x2, y2, 1) + (o.both ? tip(x1, y1, -1) : '');
  };
  /** Polyline ending in an arrow head. */
  S.path = (pts, o = {}) => {
    const n = pts.length;
    if (n < 2) return '';
    return (n > 2 ? S.line(pts.slice(0, n - 1), { color: o.color || INK, width: o.width || 1.8, dash: o.dash }) : '') + S.arrow(pts[n - 2][0], pts[n - 2][1], pts[n - 1][0], pts[n - 1][1], o);
  };
  /** A span x1…x2 at height y: a double arrow with a label above it (or below with o.below). o: {color, size, weight, dy} */
  S.dim = (x1, x2, y, label, o = {}) => {
    const col = o.color || MUT;
    return S.arrow(x1, y, x2, y, { color: col, width: o.width || 1.6, head: o.head || 7, both: true }) +
      (label ? S.text((x1 + x2) / 2 + (o.dx || 0), y + (o.below ? 16 : -7) + (o.dy || 0), label, { size: o.size || 12.5, weight: o.weight || 600, anchor: 'middle', color: o.textColor || col }) : '');
  };
  S.divider = (x, y1, y2) => S.line([[x, y1], [x, y2]], { color: 'var(--c-line)', width: 1.2 });
  /**
   * A D flip-flop: a box with D and Q and a clock triangle. o: {label (above), labelColor, inside, color, tint, d, q, pin}
   * Returns {svg, d, q, clk (the pins, on the box edge), top, bot, x, y, w, h}.
   */
  S.ff = (x, y, w, h, o = {}) => {
    const col = o.color || INK;
    const py = y + (o.pin || 18);
    const cy = y + h - 17;
    let s = S.rect(x, y, w, h, { rx: 5, color: col, tint: o.tint });
    s += S.text(x + 7, py + 4.5, o.d || 'D', { size: 12, weight: 600, color: MUT });
    s += S.text(x + w - 7, py + 4.5, o.q || 'Q', { size: 12, weight: 600, color: MUT, anchor: 'end' });
    s += S.line([[x, cy - 7], [x + 9, cy], [x, cy + 7]], { color: col, width: 1.8 });
    if (o.label) s += S.text(x + w / 2, y - 8, o.label, { size: 12.5, weight: 600, anchor: 'middle', color: o.labelColor || MUT });
    if (o.inside) s += S.text(x + w / 2, y + h / 2 + 8, o.inside, { size: 12, anchor: 'middle', color: MUT });
    return { svg: s, d: [x, py], q: [x + w, py], clk: [x, cy], top: [x + w / 2, y], bot: [x + w / 2, y + h], x, y, w, h };
  };
  /** A multiplexer trapezoid; the narrow side is the output: o.dir 'right' (default), 'up' or 'down'. o: {color, fill, tint} */
  S.mux = (x, y, w, h, o = {}) => {
    const pts = o.dir === 'up' ? [[x, y + h], [x + w * 0.18, y], [x + w * 0.82, y], [x + w, y + h]]
      : o.dir === 'down' ? [[x, y], [x + w, y], [x + w * 0.82, y + h], [x + w * 0.18, y + h]]
        : [[x, y], [x + w, y + h * 0.2], [x + w, y + h * 0.8], [x, y + h]];
    return '<polygon points="' + poly(pts) + '" style="fill:' + (o.tint || o.fill || PANEL) + (o.tint ? ';fill-opacity:0.13' : '') + ';' + stroke({ color: o.color || o.tint }, INK, 2) + ';stroke-linejoin:round"/>';
  };
  /** A configuration-memory cell: a small square, with its bit if given. */
  S.cfg = (x, y, bit, o = {}) => {
    const r = o.r || 6;
    return S.rect(x - r, y - r, 2 * r, 2 * r, { rx: 2.5, tint: 'var(--c-warn)', width: 1.4, opacity: 0.4 }) + (bit != null ? S.text(x, y + 4.2, String(bit), { size: 11.5, anchor: 'middle', mono: true, weight: 700 }) : '');
  };
  /** XOR drawn as a circled plus (for block diagrams). */
  S.xor = (x, y, r, o = {}) => S.circle(x, y, r, { color: o.color }) + S.line([[x - r, y], [x + r, y]], { width: 1.8, color: o.color }) + S.line([[x, y - r], [x, y + r]], { width: 1.8, color: o.color });
  /** Distinctive-shape gate symbol of the logic lessons (EL.dlogic.svg.gate): type and, or, xor, nand, nor, xnor, not, buf. */
  S.gate = (type, x, y, o) => EL.dlogic.svg.gate(type, x, y, o);

  /* ---- waveforms */
  /** Logic waveform from a list of levels, one per slot of width slotW; (x, y) is the top left, h the height. */
  S.wave = (x, y, h, slotW, levels, o = {}) => {
    const pts = [];
    levels.forEach((v, i) => {
      const yy = v === 1 ? y : y + h;
      if (i > 0 && levels[i - 1] !== v) pts.push([x + i * slotW, levels[i - 1] === 1 ? y : y + h]);
      pts.push([x + i * slotW, yy]);
      pts.push([x + (i + 1) * slotW, yy]);
    });
    return S.line(pts, { color: o.color || 'var(--c-digital)', width: o.width || 2.2 });
  };
  /** Bus waveform: one value per slot (equal neighbors merge; null = unknown, drawn gray). o: {color, size} */
  S.bus = (x, y, h, slotW, vals, o = {}) => {
    let s = '';
    let i = 0;
    while (i < vals.length) {
      let j = i;
      while (j + 1 < vals.length && vals[j + 1] === vals[i]) j++;
      s += S.span(x + i * slotW, x + (j + 1) * slotW, y, h, vals[i], o);
      i = j + 1;
    }
    return s;
  };
  /** One bus value from x1 to x2 (a stretched hexagon with its text; null = unknown, gray). o: {color, size, fill, textColor, plain (body font)} */
  S.span = (x1, x2, y, h, val, o = {}) => {
    const c = Math.min(4, (x2 - x1) / 2);
    const col = val == null ? MUT : o.color || 'var(--c-digital)';
    return '<polygon points="' + poly([[x1, y + h / 2], [x1 + c, y], [x2 - c, y], [x2, y + h / 2], [x2 - c, y + h], [x1 + c, y + h]]) + '" style="fill:' + (val == null ? MUT : o.fill || 'none') +
      ';fill-opacity:' + (val == null ? 0.2 : 0.14) + ';stroke:' + col + ';stroke-width:1.8;stroke-linejoin:round"/>' +
      (val != null && val !== '' ? S.text((x1 + x2) / 2, y + h / 2 + (o.size || 12) * 0.36, val, { size: o.size || 12, anchor: 'middle', mono: !o.plain, weight: 600, color: o.textColor || col }) : '');
  };
  /**
   * Logic waveform on a time axis. X maps a time to an x coordinate; y is the top (level 1) and h the height;
   * v0 is the level at t0 and `times` lists the moments it toggles. o: {color, width, shade (pale fill under the 1 level)}
   */
  S.sig = (X, y, h, v0, times, t0, t1, o = {}) => {
    let v = v0 ? 1 : 0;
    const lv = (q) => (q ? y : y + h);
    const pts = [[X(t0), lv(v)]];
    let fill = '';
    let last = t0;
    times.filter((t) => t > t0 && t < t1).concat([t1]).forEach((t, i, arr) => {
      if (o.shade && v) fill += '<rect x="' + n1(X(last)) + '" y="' + n1(y) + '" width="' + n1(X(t) - X(last)) + '" height="' + n1(h) + '" style="fill:' + (o.color || 'var(--c-digital)') + ';fill-opacity:0.12"/>';
      pts.push([X(t), lv(v)]);
      if (i < arr.length - 1) {
        v = v ? 0 : 1;
        pts.push([X(t), lv(v)]);
      }
      last = t;
    });
    return fill + S.line(pts, { color: o.color || 'var(--c-digital)', width: o.width || 2.2 });
  };
  /** The moments a clock of period T toggles between t0 and t1, its first rising edge at `rise`; S.clock draws it. */
  S.clockEdges = (T, rise, t0, t1) => {
    const out = [];
    for (let k = Math.ceil((t0 - rise) / (T / 2)) ; rise + k * T / 2 < t1; k++) if (rise + k * T / 2 > t0) out.push(rise + k * T / 2);
    return out;
  };
  S.clock = (X, y, h, T, rise, t0, t1, o = {}) => {
    const ph = (((t0 - rise) / T) % 1 + 1) % 1; // position of t0 inside a period that starts with the rising edge
    return S.sig(X, y, h, ph < 0.5 ? 1 : 0, S.clockEdges(T, rise, t0, t1), t0, t1, Object.assign({ color: 'var(--c-field)' }, o));
  };
  /**
   * Plot frame: axes with ticks and labels. o: {x, y, w, h (the plot area), xt: [[value, label]…], yt: [[value, label]…],
   * X, Y (value → coordinate), xl, yl (axis titles), grid}
   */
  S.axes = (o) => {
    let s = '';
    (o.yt || []).forEach(([v, l]) => {
      const yy = o.Y(v);
      if (o.grid !== false) s += S.line([[o.x, yy], [o.x + o.w, yy]], { color: 'var(--c-grid)', width: 1 });
      s += S.line([[o.x - 5, yy], [o.x, yy]], { width: 1.6 });
      s += S.text(o.x - 9, yy + 4.5, l, { size: 12, anchor: 'end', color: MUT });
    });
    (o.xt || []).forEach(([v, l]) => {
      const xx = o.X(v);
      s += S.line([[xx, o.y + o.h], [xx, o.y + o.h + 5]], { width: 1.6 });
      s += S.text(xx, o.y + o.h + 20, l, { size: 12, anchor: 'middle', color: MUT });
    });
    s += S.line([[o.x, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h]], { width: 1.8 });
    if (o.xl) s += S.text(o.x + o.w / 2, o.y + o.h + 40, o.xl, { size: 12.5, anchor: 'middle', color: MUT });
    if (o.yl) s += S.text(o.x - 4, o.y - 10, o.yl, { size: 12.5, color: MUT, anchor: o.ylAnchor || 'start' });
    return s;
  };
})();
