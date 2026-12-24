/* Connecting batteries — shared kit (EL.batt): drawing of batteries as real parts or symbols, chains of
 * batteries with test points, the two-battery connections, and a small DC solver for wired-up packs.
 *   BT.cell(x, y, o)      one battery centered at (x, y); o: {v, dir: 'r'|'l'|'u'|'d' (where the + points),
 *                         len, th, sym, sel, hot: 0..1, attrs}
 *   BT.levels(cells)      potentials at the test points of a chain, the first point at 0 V
 *   BT.reading(cells, r, k)   what a meter shows with red on point r and black on point k (indexes)
 *   BT.walk(cells, k, r)  the steps from the black lead to the red one
 *   BT.solve(cells, wires)    a wired-up board: node voltages, idle currents, how the batteries share a load
 *   BT.chainFig / BT.pairSvg  drawings for figures, cards and questions */
(function () {
  'use strict';
  const EL = window.EL;
  const BT = (EL.batt = {});
  const O = '#20242c';
  const f = (n) => Math.round(n * 10) / 10;
  const LET = 'ABCDEFGH';
  BT.LET = LET;

  /* Numbers with a real minus sign */
  const num = (v) => { const a = Math.round(Math.abs(v) * 100) / 100; return (v < 0 && a ? '−' : '') + a; };
  BT.num = num;
  BT.signed = (v) => { const a = Math.round(Math.abs(v) * 100) / 100; return a ? (v > 0 ? '+' : '−') + a : '0'; };
  BT.volt = (v) => num(v) + ' V';
  BT.svolt = (v) => BT.signed(v) + ' V';

  const T = (x, y, s, o = {}) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${o.a || 'middle'}" font-size="${o.sz || 15}" font-weight="${o.w || 600}" style="fill:${o.c || 'var(--c-ink)'}"${o.x || ''}>${s}</text>`;
  BT.text = T;
  BT.path = (d, c, w = 3, x = '') => `<path d="${d}" style="fill:none;stroke:${c || 'var(--c-wire)'};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round" ${x}/>`;
  BT.wrap = (w, h, label, inner, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${EL.util.esc(label)}" style="max-width:100%;height:auto;font-family:var(--font-body)">${inner}</svg>`;

  /* ---------------------------------------------------------------- one battery */
  const ROT = { r: 0, l: 180, u: -90, d: 90 };
  BT.cell = (x, y, o) => {
    const L = o.len || 112, th = o.th || 42, h = th / 2, a = L / 2, dir = o.dir || 'r', ver = dir === 'u' || dir === 'd';
    const ux = dir === 'r' ? 1 : dir === 'l' ? -1 : 0, uy = dir === 'd' ? 1 : dir === 'u' ? -1 : 0;
    const hot = o.hot || 0;
    let s = `<g ${o.attrs || ''}>`;
    if (o.sel) s += `<rect x="${f(x - (ver ? h : a) - 6)}" y="${f(y - (ver ? a : h) - 6)}" width="${f((ver ? th : L) + 12)}" height="${f((ver ? L : th) + 12)}" rx="12" style="fill:none;stroke:var(--c-accent);stroke-width:2.5;stroke-dasharray:6 5"/>`;
    if (o.sym) {
      const p = h * 0.95, q = h * 0.5, C = hot > 0.3 ? 'var(--c-bad)' : 'var(--c-ink)';
      s += `<rect x="${f(x - (ver ? h : a))}" y="${f(y - (ver ? a : h))}" width="${ver ? th : L}" height="${ver ? L : th}" fill="transparent"/>`;
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${ROT[dir]})" style="stroke:${C};fill:none;stroke-linecap:round"><path d="M${-a} 0H-6M6 0H${a}" stroke-width="3"/><path d="M6 ${-p}V${p}" stroke-width="3"/><path d="M-6 ${-q}V${q}" stroke-width="7" stroke-linecap="butt"/></g>`;
      s += ver
        ? T(x + 15, y + uy * 14 + 6, '+', { sz: 18, w: 700, c: 'var(--c-pos)' }) + T(x + h + 6, y + (uy < 0 ? 16 : -6), BT.volt(o.v), { a: 'start', sz: 15, w: 700 })
        : T(x + ux * 20, y - 10, '+', { sz: 18, w: 700, c: 'var(--c-pos)' }) + T(x, y + h + 16, BT.volt(o.v), { sz: 15, w: 700 });
    } else {
      const nub = 7, neg = '#34435a', pos = '#c9402f', B = L * (ver ? 0.27 : L < 100 ? 0.23 : 0.25), D = L * (ver ? 0.22 : 0.18), cut = a - nub - B;
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${ROT[dir]})"><rect x="${a - nub - 1}" y="${-h * 0.42}" width="${nub + 1}" height="${h * 0.84}" rx="2.5" fill="#c4cbd6" stroke="${O}" stroke-width="2"/>` +
        `<rect x="${-a}" y="${-h}" width="${L - nub}" height="${th}" rx="7" fill="${neg}"/><path d="M${f(cut)} ${-h}H${a - nub - 7}Q${a - nub} ${-h} ${a - nub} ${-h + 7}V${h - 7}Q${a - nub} ${h} ${a - nub - 7} ${h}H${f(cut)}Z" fill="${pos}"/>` +
        `<path d="M${f(-a + D)} ${-h}H${-a + 7}Q${-a} ${-h} ${-a} ${-h + 7}V${h - 7}Q${-a} ${h} ${-a + 7} ${h}H${f(-a + D)}Z" fill="#c9d0da"/>` +
        (hot ? `<rect x="${-a}" y="${-h}" width="${L - nub}" height="${th}" rx="7" fill="#ff7a1a" opacity="${f(Math.min(1, hot) * 10) / 14}"/>` : '') +
        `<rect x="${-a + 7}" y="${(ROT[dir] === 180 ? h - 10 : -h + 5)}" width="${L - nub - 14}" height="5" rx="2.5" fill="#fff" opacity=".22"/>` +
        `<rect x="${-a}" y="${-h}" width="${L - nub}" height="${th}" rx="7" fill="none" stroke="${O}" stroke-width="2.4"/></g>`;
      const e = a - nub - B / 2, m = a - D / 2, k = (D - B - nub) / 2;
      const W = (tx, ty, t, z, q = '#fff') => `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" font-size="${z}" font-weight="700" fill="${q}">${t}</text>`;
      s += W(x + ux * e, y + uy * e + 7, '+', 21) + W(x - ux * m, y - uy * m + 7, '−', 21, '#1c2230') + W(x + ux * k, y + uy * k + 5.5, BT.volt(o.v), ver || L < 100 ? 14 : 16);
    }
    return s + '</g>';
  };

  /* ---------------------------------------------------------------- chains */
  BT.levels = (cells) => { const P = [0]; cells.forEach((c, i) => P.push(P[i] + (c.rev ? -c.v : c.v))); return P; };
  BT.reading = (cells, r, k) => { const P = BT.levels(cells); return P[r] - P[k]; };
  BT.walk = (cells, k, r) => {
    const st = [], d = r > k ? 1 : -1;
    let sum = 0;
    for (let i = k; i !== r; i += d) {
      const j = d > 0 ? i : i - 1, c = cells[j], up = (d > 0) !== !!c.rev, dv = up ? c.v : -c.v;
      sum += dv;
      st.push({ cell: j, v: c.v, from: LET[i], to: LET[i + d], up, dv, sum });
    }
    return st;
  };
  BT.walkText = (cells, k, r) => BT.walk(cells, k, r).map((s) => `${s.from} → ${s.to}: in at **${s.up ? '−' : '+'}**, out at **${s.up ? '+' : '−'}** of the ${BT.volt(s.v)} battery: **${BT.svolt(s.dv)}**`);
  BT.sumText = (cells, k, r) => { const w = BT.walk(cells, k, r); return w.length === 1 ? num(w[0].sum) : w.length ? w.map((s, i) => (i ? (s.dv < 0 ? ' − ' : ' + ') + num(Math.abs(s.dv)) : num(s.dv))).join('') + ' = ' + num(w[w.length - 1].sum) : '0'; };

  BT.xs = (n, W, pad = 56) => Array.from({ length: n + 1 }, (_, i) => pad + (i * (W - 2 * pad)) / n);
  BT.ground = (x, y) => BT.path(`M${x} ${y}V${y + 20}M${x - 15} ${y + 20}H${x + 15}M${x - 9.5} ${y + 26.5}H${x + 9.5}M${x - 4} ${y + 33}H${x + 4}`, 'var(--c-good)', 3);
  /* The chain itself: wire, batteries, test points with their letters. o: {W, y, sym, sel, gnd, pad, attrs(i)} */
  BT.chain = (cells, o) => {
    const xs = BT.xs(cells.length, o.W, o.pad), y = o.y, seg = xs[1] - xs[0];
    let s = BT.path(`M${xs[0]} ${y}H${xs[xs.length - 1]}`, 'var(--c-wire)', 3.4);
    cells.forEach((c, i) => {
      s += o.sym ? `<rect x="${f((xs[i] + xs[i + 1]) / 2 - 6)}" y="${y - 4}" width="12" height="8" style="fill:var(--c-sim-bg)"/>` : '';
      s += BT.cell((xs[i] + xs[i + 1]) / 2, y, { v: c.v, dir: c.rev ? 'l' : 'r', len: Math.min(124, seg - (seg < 130 ? 34 : 54)), sym: o.sym, sel: o.sel === i, attrs: o.attrs ? o.attrs(i) : '' });
    });
    if (o.gnd != null) s += BT.ground(xs[o.gnd], y);
    xs.forEach((x, i) => { s += `<circle cx="${f(x)}" cy="${y}" r="6.5" style="fill:var(--c-sim-bg);stroke:var(--c-ink);stroke-width:3"/>` + T(x, y - 18, LET[i], { sz: 19, w: 700 }); });
    return s;
  };
  BT.chainFig = (cells, o = {}) => {
    const W = o.W || 760, gnd = o.gnd, H = gnd != null || o.sym ? 122 : 92;
    let s = BT.chain(cells, { W, y: 58, sym: o.sym, gnd });
    const xs = BT.xs(cells.length, W);
    if (gnd != null) s += T(xs[gnd] + 21, 58 + 37, 'GND', { a: 'start', sz: 13, c: 'var(--c-good)', w: 700 });
    return BT.wrap(W, H, 'A chain of ' + cells.length + ' batteries: ' + cells.map((c, i) => BT.volt(c.v) + ' between ' + LET[i] + ' and ' + LET[i + 1] + ' with the plus toward ' + LET[c.rev ? i : i + 1]).join(', ') + (gnd != null ? '; ground at ' + LET[gnd] : ''), s);
  };

  /* A drawing that has a wide and a narrow form: calls fn(narrow) when its box crosses the limit */
  BT.fit = (el, fn, lim = 580) => { let last = null; const go = () => { const w = el.clientWidth; if (!w) return; const n = w < lim; if (n !== last) { last = n; fn(n); } }; if (window.ResizeObserver) new ResizeObserver(go).observe(el); else setTimeout(go, 0); };

  /* ---------------------------------------------------------------- small meter */
  BT.meter = (x, y, txt, o = {}) => {
    const w = o.w || 150, h = o.h || 74;
    return `<g><rect x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${w}" height="${h}" rx="12" fill="#2f6f8f" stroke="${O}" stroke-width="2.4"/><rect x="${f(x - w / 2 + 11)}" y="${f(y - h / 2 + (o.jacks ? 20 : 11))}" width="${w - 22}" height="${o.jacks ? h - 31 : h - 22}" rx="6" fill="#dbe6cf" stroke="${O}" stroke-width="2"/>` +
      `<text x="${f(x)}" y="${f(y + (o.jacks ? 13 : 9))}" text-anchor="middle" font-size="${o.sz || 25}" font-weight="700" fill="#1d2a1c" style="font-family:var(--font-mono)">${txt}</text>` +
      (o.jacks ? `<circle cx="${f(x - w / 4)}" cy="${f(y - h / 2 + 9)}" r="6" fill="#1c1f26" stroke="#e8ecf4" stroke-width="1.6"/><circle cx="${f(x + w / 4)}" cy="${f(y - h / 2 + 9)}" r="6" fill="#d03a2b" stroke="#e8ecf4" stroke-width="1.6"/>` : '') + '</g>';
  };
  /* A lead drawn over any background: a pale edge under the color */
  BT.lead = (d, red, x = '') => BT.path(d, red ? 'transparent' : 'var(--c-muted)', 6, x) + BT.path(d, red ? '#d03a2b' : '#20242c', 4, x);

  /* ---------------------------------------------------------------- two-battery connections
   * spec: {t: 's', c: [{v, rev}…]} in series, {t: 'p', b: [[{v, dn}…], […]]} branches in parallel (dn: + down),
   * {t: 'ring', c: […]} a chain joined to itself, {t: 'short', v} one battery with a wire across it. */
  BT.pairSvg = (sp, o = {}) => {
    const sym = o.sym;
    let s = '', W = (sp.c && sp.c.length > 2) ? 288 : 230, H = 190, say = '';
    if (sp.t === 's') {
      const n = sp.c.length, L = n > 2 ? 80 : 84, y = 86, st = (W - 24) / n;
      s += BT.path(`M8 ${y}H${W - 8}`);
      sp.c.forEach((c, i) => { const x = 12 + st * (i + 0.5); if (sym) s += `<rect x="${x - 6}" y="${y - 4}" width="12" height="8" style="fill:var(--c-sim-bg)"/>`; s += BT.cell(x, y, { v: c.v, dir: c.rev ? 'l' : 'r', len: L, th: 38, sym }); });
      s += [8, W - 8].map((x) => `<circle cx="${x}" cy="${y}" r="5" style="fill:var(--c-sim-bg);stroke:var(--c-ink);stroke-width:2.6"/>`).join('');
      say = 'In series: ' + sp.c.map((c) => BT.volt(c.v) + ' with + to the ' + (c.rev ? 'left' : 'right')).join(', then ');
    } else if (sp.t === 'p') {
      const n = sp.b.length, k = Math.max(...sp.b.map((b) => b.length)), L = k > 1 ? 68 : 96, top = 20, bot = H - 20, gap = sym ? 96 : 84, x0 = W / 2 - (gap * (n - 1)) / 2 - (sym ? 16 : 0);
      s += BT.path(`M${x0} ${top}H${x0 + gap * (n - 1)}M${x0} ${bot}H${x0 + gap * (n - 1)}`);
      sp.b.forEach((b, i) => {
        const x = x0 + gap * i;
        s += BT.path(`M${x} ${top}V${bot}`);
        b.forEach((c, j) => { const y = b.length > 1 ? H / 2 + (j - (b.length - 1) / 2) * (L + 4) : H / 2; if (sym) s += `<rect x="${x - 4}" y="${y - 6}" width="8" height="12" style="fill:var(--c-sim-bg)"/>`; s += BT.cell(x, y, { v: c.v, dir: c.dn ? 'd' : 'u', len: L, th: k > 1 ? 42 : 44, sym }); });
      });
      const mx = x0 + (gap * (n - 1)) / 2;
      s += [top, bot].map((y) => `<circle cx="${mx}" cy="${y}" r="5" style="fill:var(--c-sim-bg);stroke:var(--c-ink);stroke-width:2.6"/>`).join('');
      say = 'In parallel: ' + sp.b.map((b) => b.map((c) => BT.volt(c.v) + ' with + ' + (c.dn ? 'down' : 'up')).join(' in series with ')).join(', beside ');
    } else if (sp.t === 'ring') {
      const n = sp.c.length, L = n > 2 ? 80 : 84, y = 66, st = (W - 24) / n;
      s += BT.path(`M12 ${y}V148H${W - 12}V${y}Z`);
      sp.c.forEach((c, i) => { const x = 12 + st * (i + 0.5); if (sym) s += `<rect x="${x - 6}" y="${y - 4}" width="12" height="8" style="fill:var(--c-sim-bg)"/>`; s += BT.cell(x, y, { v: c.v, dir: c.rev ? 'l' : 'r', len: L, th: 38, sym }); });
      say = 'A closed ring: ' + sp.c.map((c) => BT.volt(c.v) + ' with + to the ' + (c.rev ? 'left' : 'right')).join(', then ') + ', and a wire back to the start';
    } else {
      const y = 66;
      s += BT.path(`M36 ${y}V148H${W - 36}V${y}Z`) + (sym ? `<rect x="${W / 2 - 6}" y="${y - 4}" width="12" height="8" style="fill:var(--c-sim-bg)"/>` : '') + BT.cell(W / 2, y, { v: sp.v, len: 104, th: 40, sym });
      say = 'One ' + BT.volt(sp.v) + ' battery with a wire from its + straight to its −';
    }
    return BT.wrap(W, H, say, s);
  };
  /* The verdict on such a connection, from the numbers: {ok, V, I (circulating), why} — each battery 0.15 Ω */
  BT.r = 0.15;
  const net = (c, k) => c.reduce((a, b) => a + (b[k] ? -b.v : b.v), 0);
  BT.judge = (sp) => {
    const r = BT.r, A = (i) => (i >= 10 ? Math.round(i) : Math.round(i * 10) / 10) + ' A';
    if (sp.t === 's') {
      const V = Math.abs(net(sp.c, 'rev')), op = sp.c.some((c) => c.rev !== sp.c[0].rev && !!c.rev !== !!sp.c[0].rev);
      return { ok: true, V, I: 0, name: op ? 'Series-opposing' : 'Series-aiding', why: op
        ? 'The batteries push against each other: ' + BT.sumSpec(sp.c) + ' = **' + BT.volt(V) + '**. It is allowed, because there is no closed loop, so no current flows until you connect a load. ' + (V ? 'With a load, though, the weaker side is driven backward.' : 'It is also useless: nothing is left over for a load.')
        : 'Each + joins the next −, so the voltages add: ' + BT.sumSpec(sp.c) + ' = **' + BT.volt(V) + '**.' };
    }
    if (sp.t === 'p') {
      const E = sp.b.map((b) => net(b, 'dn')), I = Math.abs(E[0] - E[1]) / (r * (sp.b[0].length + sp.b[1].length));
      if (I < 1e-9) return { ok: true, V: Math.abs(E[0]), I: 0, name: 'Parallel, same voltage', why: 'Same voltage on both sides, + to + and − to −. Around the loop the two cancel exactly, so no current circulates. Output **' + BT.volt(Math.abs(E[0])) + '**, and both can feed the load.' };
      const op = E[0] * E[1] < 0;
      return { ok: false, V: Math.abs((E[0] / sp.b[0].length + E[1] / sp.b[1].length) / (1 / sp.b[0].length + 1 / sp.b[1].length)), I, name: op ? 'Parallel, one reversed' : 'Parallel, unequal voltages', why: op
        ? 'One battery is upside down: + is wired to −. Around the loop the voltages **add**, ' + num(Math.abs(E[0])) + ' + ' + num(Math.abs(E[1])) + ' = ' + BT.volt(Math.abs(E[0]) + Math.abs(E[1])) + ', and only the internal resistance limits the current: about **' + A(I) + '**. A short circuit through both.'
        : 'The voltages differ: ' + num(Math.max(...E)) + ' − ' + num(Math.min(...E)) + ' = ' + BT.volt(Math.abs(E[0] - E[1])) + ' is left over and drives about **' + A(I) + '** from the stronger battery backward through the weaker one.' };
    }
    if (sp.t === 'ring') {
      const V = Math.abs(net(sp.c, 'rev')), I = V / (r * sp.c.length);
      return { ok: V < 1e-9, V: 0, I, name: V < 1e-9 ? 'Parallel, same voltage' : 'A closed ring', why: V < 1e-9 ? 'Look again: this is two equal batteries + to + and − to −, which is a normal parallel connection. The voltages cancel around the ring.' : 'The chain adds up to ' + BT.volt(V) + ' and the wire joins its two ends: a short circuit of about **' + A(I) + '**.' };
    }
    return { ok: false, V: 0, I: sp.v / r, name: 'Short circuit', why: 'A plain wire from + to −. Only the internal resistance is left: ' + num(sp.v) + ' V / ' + r + ' Ω = about **' + A(sp.v / r) + '**. The wire and the battery both get hot.' };
  };
  BT.sumSpec = (c) => { const s = net(c, 'rev') < 0 ? -1 : 1, a = c.map((q) => (q.rev ? -q.v : q.v) * s).sort((p, q) => q - p); return a.map((v, i) => (i ? (v < 0 ? ' − ' : ' + ') : '') + num(Math.abs(v))).join(''); };

  /* ---------------------------------------------------------------- the wiring board's solver
   * cells: [{v, r, a}] (EMF, internal resistance, rated current); wires: pairs of terminals 'b0+', 'b0-', 'P', 'N', 'M'. */
  BT.solve = (cells, wires) => {
    const id = {}, par = [];
    const add = (t) => { if (id[t] == null) { id[t] = par.length; par.push(par.length); } return id[t]; };
    const root = (i) => { while (par[i] !== i) i = par[i]; return i; };
    ['P', 'N', 'M'].forEach(add);
    cells.forEach((c, i) => { add('b' + i + '+'); add('b' + i + '-'); });
    wires.forEach(([a, b]) => { par[root(add(a))] = root(add(b)); });
    const node = {}, n0 = {};
    let n = 0;
    Object.keys(id).forEach((t) => { const r = root(id[t]); if (n0[r] == null) n0[r] = n++; node[t] = n0[r]; });
    const G = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1e-9 : 0))), J = new Array(n).fill(0), K = new Array(n).fill(0);
    const grp = Array.from({ length: n }, (_, i) => i), gr = (i) => { while (grp[i] !== i) i = grp[i]; return i; };
    cells.forEach((c, i) => {
      const a = node['b' + i + '+'], b = node['b' + i + '-'], g = 1 / c.r;
      if (a === b) return;
      G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; J[a] += g * c.v; J[b] -= g * c.v; grp[gr(a)] = gr(b);
    });
    const joined = gr(node.P) === gr(node.N) && node.P !== node.N;
    if (joined) { K[node.P] -= 1; K[node.N] += 1; }
    // Gaussian elimination, both right-hand sides at once
    const M = G.map((r, i) => r.concat(J[i], K[i]));
    for (let k = 0; k < n; k++) {
      let p = k;
      for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
      [M[k], M[p]] = [M[p], M[k]];
      for (let i = k + 1; i < n; i++) { const q = M[i][k] / M[k][k]; if (q) for (let j = k; j < n + 2; j++) M[i][j] -= q * M[k][j]; }
    }
    const V = new Array(n).fill(0), U = new Array(n).fill(0);
    for (let k = n - 1; k >= 0; k--) { let s = M[k][n], u = M[k][n + 1]; for (let j = k + 1; j < n; j++) { s -= M[k][j] * V[j]; u -= M[k][j] * U[j]; } V[k] = s / M[k][k]; U[k] = u / M[k][k]; }
    const idle = [], share = [];
    cells.forEach((c, i) => {
      const a = node['b' + i + '+'], b = node['b' + i + '-'];
      idle.push(a === b ? c.v / c.r : (c.v - V[a] + V[b]) / c.r);
      share.push(a === b || !joined ? 0 : (U[b] - U[a]) / c.r);
    });
    const vb = (a, b) => (gr(node[a]) === gr(node[b]) ? V[node[a]] - V[node[b]] : null);
    let Imax = Infinity;
    if (joined) share.forEach((s, i) => { if (Math.abs(s) > 1e-6) Imax = Math.min(Imax, cells[i].a / Math.abs(s)); });
    const at = (t) => node[t];
    return {
      joined, shortOut: node.P === node.N, V: joined ? vb('P', 'N') : null, between: vb, at, idle, share,
      worst: Math.max(0, ...idle.map(Math.abs)), Imax: joined && isFinite(Imax) ? Imax : 0, Rout: joined ? U[node.N] - U[node.P] : null,
      used: share.filter((s) => Math.abs(s) > 1e-6).length,
    };
  };

  /* ---------------------------------------------------------------- the circuits of the two worksheets */
  const c = (v, rev) => ({ v, rev: !!rev });
  BT.chains = {
    w1: { n: 'Circuit 1', cells: [c(10), c(8), c(5, 1), c(12)], gnd: null, rows: ['AB', 'AC', 'AD', 'AE', 'BD', 'CE', 'BA', 'CA', 'DA', 'EA', 'DB', 'EC'] },
    w2: { n: 'Circuit 2, with ground', cells: [c(2), c(4), c(6, 1), c(8)], gnd: 2, rows: ['AG', 'DG', 'GE', 'GB', 'BG', 'EG', 'AD', 'DB'] },
    w3: { n: 'Circuit 3', cells: [c(6), c(12), c(4, 1), c(7)], gnd: null, rows: ['BA', 'DB', 'EC', 'AB', 'EA', 'AD'] },
  };
  BT.randomChain = (rng) => {
    const P = [1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12], n = 4;
    const k = rng.int(0, n - 1), cells = Array.from({ length: n }, (_, i) => c(rng.pick(P), i === k || rng.int(0, 3) === 0));
    if (cells.every((q) => q.rev)) cells[(k + 1) % n].rev = false;
    return cells;
  };
})();
