/* Digital → HDL & FPGA design: FPGA architecture, synthesis and timing, clock-domain crossing.
 * Shared helpers for this folder (namespace EL.fpgaKit, F).
 *
 *   F.svg            small theme-aware SVG helpers for the lesson figures (colours are CSS variables)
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

  /* ------------------------------------------------------------ SVG figures */
  const S = (F.svg = {});
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  S.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">';
  S.close = () => '</svg>';
  /** Text; `_{…}` becomes a subscript. o: {anchor, size, weight, color, mono, italic} */
  S.text = (x, y, s, o = {}) =>
    '<text x="' + x + '" y="' + y + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    ' style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + (o.size || 12) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || 'var(--c-ink)') + '">' +
    esc(s).replace(/_\{([^}]*)\}/g, '<tspan dy="0.3em" style="font-size:72%">$1</tspan><tspan dy="-0.3em">​</tspan>') + '</text>';
  S.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.rx == null ? 6 : o.rx) + '" style="fill:' + (o.fill || 'var(--c-panel)') +
    ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.opacity != null ? ';fill-opacity:' + o.opacity : '') + '"/>';
  S.line = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => p[0] + ',' + p[1]).join(' ') + '" style="fill:none;stroke:' + (o.color || 'var(--c-ink)') +
    ';stroke-width:' + (o.width || 1.6) + ';stroke-linejoin:round;stroke-linecap:round' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  S.dot = (x, y, o = {}) => '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 3) + '" style="fill:' + (o.color || 'var(--c-ink)') + '"/>';
  S.circle = (x, y, r, o = {}) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:' + (o.width || 1.6) + '"/>';
  S.arrow = (x1, y1, x2, y2, o = {}) => {
    const col = o.color || 'var(--c-ink)';
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hl = o.head || 7;
    const p1 = [x2 - hl * Math.cos(a - 0.42), y2 - hl * Math.sin(a - 0.42)];
    const p2 = [x2 - hl * Math.cos(a + 0.42), y2 - hl * Math.sin(a + 0.42)];
    return S.line([[x1, y1], [x2 - (hl * 0.6) * Math.cos(a), y2 - (hl * 0.6) * Math.sin(a)]], o) +
      '<polygon points="' + x2 + ',' + y2 + ' ' + p1.map((v) => v.toFixed(1)).join(',') + ' ' + p2.map((v) => v.toFixed(1)).join(',') + '" style="fill:' + col + '"/>';
  };
  /** Polyline ending in an arrow head. */
  S.path = (pts, o = {}) => {
    if (pts.length < 2) return '';
    const n = pts.length;
    return (n > 2 ? S.line(pts.slice(0, n - 1), o) : '') + S.arrow(pts[n - 2][0], pts[n - 2][1], pts[n - 1][0], pts[n - 1][1], o);
  };
  /** A D flip-flop box with D / Q labels and a clock triangle; returns {svg, d, q, clk}. o: {label, sub, color} */
  S.ff = (x, y, w, h, o = {}) => {
    const col = o.color || 'var(--c-ink)';
    let s = S.rect(x, y, w, h, { rx: 5, color: col });
    s += S.text(x + 5, y + 15, o.dLabel || 'D', { size: 10, color: 'var(--c-muted)' });
    s += S.text(x + w - 5, y + 15, o.qLabel || 'Q', { size: 10, anchor: 'end', color: 'var(--c-muted)' });
    s += S.line([[x, y + h - 14], [x + 7, y + h - 9], [x, y + h - 4]], { color: col, width: 1.3 });
    if (o.label) s += S.text(x + w / 2, y - 5, o.label, { size: 10.5, anchor: 'middle', color: o.labelColor || 'var(--c-muted)' });
    if (o.inside) s += S.text(x + w / 2, y + h / 2 + 8, o.inside, { size: 10, anchor: 'middle', color: 'var(--c-muted)', weight: 500 });
    return { svg: s, d: [x, y + 11], q: [x + w, y + 11], clk: [x, y + h - 9] };
  };
  /** A multiplexer trapezoid (inputs left, output right). */
  S.mux = (x, y, w, h, o = {}) =>
    '<polygon points="' + x + ',' + y + ' ' + (x + w) + ',' + (y + h * 0.2) + ' ' + (x + w) + ',' + (y + h * 0.8) + ' ' + x + ',' + (y + h) + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.color || 'var(--c-ink)') + ';stroke-width:1.5"/>';
  /** A small configuration-memory cell (a square with a bit). */
  S.cfg = (x, y, bit) => S.rect(x - 5, y - 5, 10, 10, { rx: 2, fill: 'var(--c-warn)', color: 'var(--c-warn)', width: 1, opacity: 0.35 }) + (bit != null ? S.text(x, y + 3.5, String(bit), { size: 8.5, anchor: 'middle', mono: true, weight: 700 }) : '');
  /** Clock / logic waveform from a list of levels per half-slot, for timing figures. */
  S.wave = (x, y, h, slotW, levels, o = {}) => {
    const pts = [];
    levels.forEach((v, i) => {
      const yy = v === 1 ? y : y + h;
      if (i > 0 && levels[i - 1] !== v) pts.push([x + i * slotW, levels[i - 1] === 1 ? y : y + h]);
      pts.push([x + i * slotW, yy]);
      pts.push([x + (i + 1) * slotW, yy]);
    });
    return S.line(pts, { color: o.color || 'var(--c-digital)', width: o.width || 1.8 });
  };
  /** Bus waveform: values per slot (null = invalid / hatched). */
  S.bus = (x, y, h, slotW, vals, o = {}) => {
    let s = '';
    let i = 0;
    while (i < vals.length) {
      let j = i;
      while (j + 1 < vals.length && vals[j + 1] === vals[i]) j++;
      const xa = x + i * slotW;
      const xb = x + (j + 1) * slotW;
      const c = 3;
      const col = vals[i] == null ? 'var(--c-muted)' : o.color || 'var(--c-digital)';
      s += '<polygon points="' + xa + ',' + (y + h / 2) + ' ' + (xa + c) + ',' + y + ' ' + (xb - c) + ',' + y + ' ' + xb + ',' + (y + h / 2) + ' ' + (xb - c) + ',' + (y + h) + ' ' + (xa + c) + ',' + (y + h) + '" style="fill:' + (vals[i] == null ? 'var(--c-muted)' : 'none') + ';fill-opacity:0.18;stroke:' + col + ';stroke-width:1.5"/>';
      if (vals[i] != null) s += S.text((xa + xb) / 2, y + h / 2 + 4, vals[i], { size: o.size || 10.5, anchor: 'middle', mono: true, color: col });
      i = j + 1;
    }
    return s;
  };
})();
