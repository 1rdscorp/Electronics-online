/* Sim: fpga-lut (interactive) — inside an FPGA.
 *   LUT view:    a 4-input look-up table = 16 SRAM cells + a tree of 2:1 multiplexers steered by
 *                the inputs, with an optional flip-flop on the output.
 *   Fabric view: a 3 × 3 array of logic blocks, routing channels with switch boxes and I/O pads;
 *                click a source and a destination and the router lights the switches it needs.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const L2 = EL.logic2Kit;

  const PRESETS = {
    and4: { label: 'AND of all four', expr: 'Y = A·B·C·D', md: '$Y = A \\cdot B \\cdot C \\cdot D$', f: (a, b, c, d) => a & b & c & d },
    or4: { label: 'OR of all four', expr: 'Y = A + B + C + D', md: '$Y = A + B + C + D$', f: (a, b, c, d) => a | b | c | d },
    xor4: { label: 'Parity (XOR of four)', expr: 'Y = A⊕B⊕C⊕D', md: '$Y = A \\oplus B \\oplus C \\oplus D$', f: (a, b, c, d) => a ^ b ^ c ^ d },
    maj3: { label: 'Majority of A, B, C', expr: 'Y = AB + AC + BC', md: '$Y = AB + AC + BC$ (D is ignored)', f: (a, b, c) => (a & b) | (a & c) | (b & c) },
    mux2: { label: '2:1 multiplexer (C selects)', expr: 'Y = C̄A + CB', md: '$Y = \\overline{C}A + CB$ (D is ignored)', f: (a, b, c) => (c ? b : a) },
    abcd: { label: 'A·B + C·D', expr: 'Y = AB + CD', md: '$Y = AB + CD$', f: (a, b, c, d) => (a & b) | (c & d) },
  };
  const initOf = (f) => {
    let v = 0;
    for (let k = 0; k < 16; k++) if (f(k & 1, (k >> 1) & 1, (k >> 2) & 1, (k >> 3) & 1)) v |= 1 << k;
    return v;
  };
  Object.keys(PRESETS).forEach((k) => (PRESETS[k].init = initOf(PRESETS[k].f)));
  const hex4 = (v) => '0x' + (v >>> 0).toString(16).toUpperCase().padStart(4, '0');

  /* ---------- fabric routing graph: 4 × 4 switch boxes, segments between them */
  const NSB = 4;
  const SEGS = [];
  for (let y = 0; y < NSB; y++) for (let x = 0; x < NSB - 1; x++) SEGS.push({ id: 'h:' + x + ':' + y, o: 'h', x, y, a: [x, y], b: [x + 1, y] });
  for (let x = 0; x < NSB; x++) for (let y = 0; y < NSB - 1; y++) SEGS.push({ id: 'v:' + x + ':' + y, o: 'v', x, y, a: [x, y], b: [x, y + 1] });
  const SEG = {};
  SEGS.forEach((s) => (SEG[s.id] = s));
  const segsAtSb = (x, y) => ['h:' + (x - 1) + ':' + y, 'h:' + x + ':' + y, 'v:' + x + ':' + (y - 1), 'v:' + x + ':' + y].filter((id) => SEG[id]);
  const PADS = { N1: [1, 0, 'N'], N2: [2, 0, 'N'], E1: [3, 1, 'E'], E2: [3, 2, 'E'], S1: [1, 3, 'S'], S2: [2, 3, 'S'], W1: [0, 1, 'W'], W2: [0, 2, 'W'] };
  const TRACKS = 2;
  const endSegs = (id) => {
    const [kind, rest] = id.split(':');
    if (kind === 'pad') {
      const p = PADS[rest];
      return segsAtSb(p[0], p[1]);
    }
    const [i, j] = rest.split(',').map(Number);
    return ['h:' + i + ':' + j, 'h:' + i + ':' + (j + 1), 'v:' + i + ':' + j, 'v:' + (i + 1) + ':' + j];
  };
  const sharedSb = (s1, s2) => {
    const A = SEG[s1];
    const B = SEG[s2];
    for (const p of [A.a, A.b]) for (const q of [B.a, B.b]) if (p[0] === q[0] && p[1] === q[1]) return p;
    return null;
  };
  const NAMES = (id) => (id.startsWith('pad:') ? 'pad ' + id.slice(4) : 'CLB (' + id.slice(4) + ')');

  EL.sim('fpga-lut', {
    title: 'Inside an FPGA: look-up tables and routing',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'A 4-input look-up table is just 16 memory cells and a multiplexer tree: the inputs select which stored bit appears at the output. Then zoom out to the fabric of logic blocks, routing channels and switch boxes, and route some signals.',
    howto:
      '* **LUT view:** the 16 SRAM cells on the left hold the truth table. Click a cell to change it, or pick a preset function. Click the input pads **A–D** at the bottom: the multiplexers pass the selected cell through to **Y** (the highlighted path).\n' +
      '* The **INIT** value is the 16 cells written as a hexadecimal number (cell 15 is the most significant bit) — this is how tools store a LUT in the configuration bitstream.\n' +
      '* Switch on the **flip-flop** to register the output: Q only copies Y on a clock edge.\n' +
      '* **Fabric view:** click a pad or a logic block (CLB) as the source, then another as the destination. The router finds a free path along the channels; every lit switch is one configuration bit. Each channel segment has two tracks — route enough nets through one place and it fills up.',
    defaults: { mode: 'lut', preset: 'and4' },
    create(root, params, ctx) {
      L2.css();
      let mode = params.mode === 'fabric' ? 'fabric' : 'lut';
      let preset = PRESETS[params.preset] ? params.preset : 'and4';
      let init = params.init != null ? Number(params.init) & 0xffff : PRESETS[preset].init;
      const inp = { A: 1, B: 0, C: 1, D: 0 };
      let ff = !!params.ff;
      let q = 0;
      let clkFlash = 0;
      // fabric
      let nets = [];
      const use = {};
      let pending = null;
      let msg = null;
      const say = K.narrator(ctx);
      let hits = [];

      const idx = () => inp.A + 2 * inp.B + 4 * inp.C + 8 * inp.D;
      const cell = (k) => (init >> k) & 1;
      const yOut = () => cell(idx());
      const presetOf = () => {
        for (const k of Object.keys(PRESETS)) if (PRESETS[k].init === init) return k;
        return 'custom';
      };

      /* ---------- geometry */
      const lutGeo = (W) => {
        const nar = W < 600;
        const rh = nar ? 19 : 22;
        const top = 58;
        const cellsW = nar ? 82 : 132;
        const outW = nar ? 96 : 210;
        const colW = nar ? Math.max(38, Math.min(52, (W - 12 - cellsW - outW) / 4)) : 84;
        const total = cellsW + 4 * colW + outW;
        const x0 = Math.max(6, Math.round((W - total) / 2));
        return { nar, rh, top, cellsW, colW, outW, x0, mw: nar ? 15 : 20, bottom: top + 16 * rh };
      };
      const heightFor = (w) => {
        const G = lutGeo(w);
        return G.bottom + 64;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      /* ---------- LUT view */
      function drawLut() {
        const t = ctx.theme();
        const G = lutGeo(c.W);
        const { nar, rh, top, x0, cellsW, colW, mw } = G;
        hits = [];
        const ry = (k) => top + k * rh + rh / 2;
        const sel = idx();
        // node y and value per level
        const ny = [[...Array(16).keys()].map(ry)];
        const nv = [[...Array(16).keys()].map(cell)];
        const selBits = [inp.A, inp.B, inp.C, inp.D];
        for (let L = 1; L <= 4; L++) {
          const n = 16 >> L;
          ny.push([]);
          nv.push([]);
          for (let m = 0; m < n; m++) {
            ny[L].push((ny[L - 1][2 * m] + ny[L - 1][2 * m + 1]) / 2);
            nv[L].push(nv[L - 1][2 * m + selBits[L - 1]]);
          }
        }
        const colX = (L) => x0 + cellsW + (L - 0.5) * colW;
        const outX = (L) => (L === 0 ? x0 + cellsW - 4 : colX(L) + mw / 2);
        // header
        D.label(g, nar ? '4-input LUT' : '4-input look-up table (LUT4)', 8, 16, { size: 13, bold: true });
        D.label(g, 'INIT = ' + hex4(init), c.W - 8, 16, { align: 'right', size: 12.5, bold: true, mono: true, color: t.accent });
        // column headers
        const hy = top - 12;
        const bx = x0 + cellsW - rh;
        D.label(g, '#', x0 + (nar ? 14 : 18), hy, { align: 'right', size: 10.5, color: t.muted });
        D.label(g, 'DCBA', x0 + (nar ? 20 : 30), hy, { size: 10.5, color: t.muted, mono: true });
        D.label(g, nar ? 'bit' : 'SRAM', bx + (rh - 4) / 2, hy, { align: 'center', size: 10.5, color: t.muted });
        if (!nar) D.label(g, 'multiplexer tree', colX(2.5), hy, { align: 'center', size: 10.5, color: t.muted });
        // selected row band
        g.save();
        g.fillStyle = K.rgba(t.accent, t.dark ? 0.2 : 0.1);
        D.roundRect(g, x0, ry(sel) - rh / 2 + 1, cellsW - 2, rh - 2, 4);
        g.fill();
        g.restore();
        // cells
        for (let k = 0; k < 16; k++) {
          const y = ry(k);
          D.label(g, String(k), x0 + (nar ? 14 : 18), y, { align: 'right', size: nar ? 10.5 : 11.5, color: k === sel ? t.accent : t.muted, mono: true, bold: k === sel });
          D.label(g, L2.bits(k, 4), x0 + (nar ? 20 : 30), y, { size: nar ? 10.5 : 12, mono: true, color: k === sel ? t.ink : t.muted, bold: k === sel });
          const s = rh - 4;
          const v = cell(k);
          g.save();
          D.roundRect(g, bx, y - s / 2, s, s, 4);
          g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.25 : 0.16) : t.panel;
          g.fill();
          g.strokeStyle = k === sel ? t.accent : v ? t.high : t.line;
          g.lineWidth = k === sel ? 2 : 1.2;
          g.stroke();
          g.restore();
          D.label(g, String(v), bx + s / 2, y + 0.5, { align: 'center', size: nar ? 11 : 12.5, bold: true, mono: true, color: v ? t.high : t.muted });
          hits.push({ x: x0, y: y - rh / 2, w: cellsW, h: rh, kind: 'cell', k });
        }
        // select buses + pads
        const padY = G.bottom + 26;
        const names = ['A', 'B', 'C', 'D'];
        for (let L = 1; L <= 4; L++) {
          const x = colX(L);
          const v = selBits[L - 1];
          const yTop = ny[L][0];
          D.wire(g, [[x, yTop], [x, padY - 11]], { color: K.lc(v), width: v ? 2.4 : 1.6 });
        }
        // wires between levels
        for (let L = 1; L <= 4; L++) {
          const n = 16 >> L;
          for (let m = 0; m < n; m++) {
            for (let s = 0; s < 2; s++) {
              const src = 2 * m + s;
              const y = ny[L - 1][src];
              const active = src === sel >> (L - 1);
              const v = nv[L - 1][src];
              const x1 = outX(L - 1);
              const x2 = colX(L) - mw / 2;
              g.save();
              g.strokeStyle = active ? t.accent : K.rgba(K.lc(v), v ? 0.75 : 0.55);
              g.lineWidth = active ? 3 : v ? 1.8 : 1.2;
              g.beginPath();
              g.moveTo(x1, y);
              g.lineTo(x2, y);
              g.stroke();
              g.restore();
            }
          }
        }
        // multiplexers
        for (let L = 1; L <= 4; L++) {
          const n = 16 >> L;
          const x = colX(L);
          for (let m = 0; m < n; m++) {
            const ya = ny[L - 1][2 * m];
            const yb = ny[L - 1][2 * m + 1];
            const ym = ny[L][m];
            const h = yb - ya + 12;
            const hr = Math.max(5, h / 2 - mw * 0.45);
            const xl = x - mw / 2;
            const xr = x + mw / 2;
            const active = m === sel >> L;
            g.save();
            g.beginPath();
            g.moveTo(xl, ya - 6);
            g.lineTo(xr, ym - hr);
            g.lineTo(xr, ym + hr);
            g.lineTo(xl, yb + 6);
            g.closePath();
            g.fillStyle = t.panel;
            g.fill();
            g.strokeStyle = active ? t.accent : t.line;
            g.lineWidth = active ? 1.8 : 1.2;
            g.stroke();
            // switch position inside
            const yin = selBits[L - 1] ? yb : ya;
            g.strokeStyle = active ? t.accent : t.muted;
            g.lineWidth = active ? 2.2 : 1.2;
            g.beginPath();
            g.moveTo(xl + 1, yin);
            g.lineTo(xr - 1, ym);
            g.stroke();
            g.restore();
            if (!nar && L === 1) {
              D.label(g, '0', xl + 4, ya, { size: 8.5, color: t.muted });
              D.label(g, '1', xl + 4, yb, { size: 8.5, color: t.muted });
            }
            D.dot(g, x, ym + hr + (h / 2 - hr) * 0.5, 2.6, K.lc(selBits[L - 1]));
          }
        }
        // input pads
        for (let L = 1; L <= 4; L++) {
          const x = colX(L);
          K.pad(g, x, padY, null, selBits[L - 1], { size: nar ? 20 : 22, ring: true });
          D.label(g, names[L - 1], x, padY + (nar ? 20 : 22), { align: 'center', size: 12, bold: true });
          hits.push({ x: x - 13, y: padY - 13, w: 26, h: 40, kind: 'in', name: names[L - 1] });
        }
        // output
        const y4 = ny[4][0];
        const xo = outX(4);
        const y = yOut();
        if (!ff) {
          const xp = xo + (nar ? 30 : 46);
          D.wire(g, [[xo, y4], [xp - 12, y4]], { color: t.accent, width: 3 });
          K.pad(g, xp, y4, null, y, { size: 24 });
          D.label(g, 'Y', xp, y4 - 22, { align: 'center', size: 13, bold: true });
          if (!nar) D.label(g, 'LUT output', xp + 18, y4, { size: 11.5, color: t.muted });
        } else {
          const fw = nar ? 36 : 54;
          const fh = nar ? 54 : 64;
          const fx = xo + (nar ? 18 : 40);
          const fy = y4 - fh / 2 + 10;
          D.wire(g, [[xo, y4], [fx, y4]], { color: t.accent, width: 3 });
          D.dot(g, xo + (nar ? 8 : 18), y4, 3, t.accent);
          D.label(g, nar ? 'Y' : 'Y=' + y, xo + (nar ? 8 : 18), y4 - 12, { align: 'center', size: 11, bold: true, mono: true, color: nar ? t.ink : K.lc(y) });
          g.save();
          D.roundRect(g, fx, fy, fw, fh, 6);
          g.fillStyle = clkFlash > 0 ? K.rgba(t.accent, 0.18) : t.panel;
          g.fill();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.5;
          g.stroke();
          // clock triangle
          const cyk = fy + fh - 14;
          g.beginPath();
          g.moveTo(fx, cyk - 6);
          g.lineTo(fx + 8, cyk);
          g.lineTo(fx, cyk + 6);
          g.stroke();
          g.restore();
          D.label(g, 'D', fx + 5, y4, { size: 10.5, bold: true });
          D.label(g, 'Q', fx + fw - 5, y4, { align: 'right', size: 10.5, bold: true });
          D.label(g, nar ? 'FF' : 'flip-flop', fx + fw / 2, fy - 9, { align: 'center', size: 10, color: t.muted, bold: true });
          // clock pin from below
          D.wire(g, [[fx - 8, cyk], [fx, cyk]], { color: t.ink, width: 1.4 });
          D.wire(g, [[fx - 8, cyk], [fx - 8, fy + fh + 26]], { color: t.ink, width: 1.4 });
          D.label(g, 'clk', fx - 8, fy + fh + 36, { align: 'center', size: 10.5, color: t.muted });
          const xq = fx + fw + (nar ? 20 : 30);
          D.wire(g, [[fx + fw, y4], [xq - 11, y4]], { color: K.lc(q), width: q ? 2.6 : 1.8 });
          K.pad(g, xq, y4, null, q, { size: nar ? 20 : 24 });
          D.label(g, 'Q', xq, y4 - 22, { align: 'center', size: 13, bold: true });
          hits.push({ x: fx - 14, y: fy, w: fw + 14, h: fh + 40, kind: 'clk' });
        }
        if (!nar) {
          const pr = presetOf();
          const ex = pr === 'custom' ? 'custom function' : PRESETS[pr].expr;
          const dy = ff ? 34 : 0; // with the flip-flop drawn, stay clear of its clock pin and "clk" label
          D.label(g, ex, xo + 12, y4 + 70 + dy, { size: 12.5, mono: true, color: t.ink });
          D.label(g, '16 cells = any function of 4 inputs', xo + 12, y4 + 92 + dy, { size: 11, color: t.muted });
          D.label(g, 'same delay whatever the function', xo + 12, y4 + 108 + dy, { size: 11, color: t.muted });
        }
      }

      /* ---------- Fabric view */
      const fabGeo = (W, H) => {
        const nar = W < 600;
        const top = nar ? 56 : 40;
        const pg = 26;
        const S = Math.max(180, Math.min(W - 2 * (pg + 22) - (nar ? 0 : 230), H - top - 2 * pg - 14));
        const cw = S * 0.14;
        const cs = (S - NSB * cw) / 3;
        const ox = nar ? (W - S) / 2 : Math.max(pg + 26, (W - S - 230) / 2);
        const oy = top + pg;
        const sbX = (x) => ox + x * (cs + cw) + cw / 2;
        const sbY = (y) => oy + y * (cs + cw) + cw / 2;
        const clb = (i, j) => ({ x: ox + cw + i * (cs + cw), y: oy + cw + j * (cs + cw), w: cs, h: cs });
        const pad = (name) => {
          const [x, y, side] = PADS[name];
          if (side === 'N') return { x: sbX(x), y: oy - pg + 6 };
          if (side === 'S') return { x: sbX(x), y: oy + S + pg - 6 };
          if (side === 'W') return { x: ox - pg + 6, y: sbY(y) };
          return { x: ox + S + pg - 6, y: sbY(y) };
        };
        return { nar, S, cw, cs, ox, oy, sbX, sbY, clb, pad, pg };
      };
      const netColors = () => {
        const t = ctx.theme();
        return [t.accent, t.analog, t.field, t.good, t.bad, t.warn];
      };

      function route(a, b) {
        if (a === b) return false;
        const starts = endSegs(a).filter((s) => (use[s] || 0) < TRACKS);
        const goals = new Set(endSegs(b));
        const prev = {};
        const seen = new Set(starts);
        const queue = starts.slice();
        let found = null;
        while (queue.length) {
          const s = queue.shift();
          if (goals.has(s)) {
            found = s;
            break;
          }
          const S = SEG[s];
          for (const p of [S.a, S.b]) {
            for (const n of segsAtSb(p[0], p[1])) {
              if (seen.has(n) || (use[n] || 0) >= TRACKS) continue;
              seen.add(n);
              prev[n] = s;
              queue.push(n);
            }
          }
        }
        if (!found) {
          msg = { text: 'No free track — unroutable', t: 3 };
          return false;
        }
        const path = [found];
        while (prev[path[0]]) path.unshift(prev[path[0]]);
        const tracks = path.map((s) => {
          const tr = use[s] || 0;
          use[s] = tr + 1;
          return tr;
        });
        nets.push({ src: a, dst: b, path, tracks, switches: path.length - 1 + 2 });
        msg = null;
        return true;
      }
      function clearRoutes() {
        nets = [];
        Object.keys(use).forEach((k) => delete use[k]);
        pending = null;
        msg = null;
      }
      function example() {
        clearRoutes();
        route('pad:W1', 'clb:0,1');
        route('clb:0,1', 'clb:2,0');
        route('pad:N1', 'clb:2,0');
        route('clb:2,0', 'pad:E2');
      }

      function drawFabric() {
        const t = ctx.theme();
        const F = fabGeo(c.W, c.H);
        const { nar, S, cw, cs, ox, oy, sbX, sbY, clb, pad } = F;
        hits = [];
        const totalSw = nets.reduce((a, n) => a + n.switches, 0);
        D.label(g, nar ? 'FPGA fabric (3 × 3 CLBs)' : 'FPGA fabric: logic blocks, routing channels, switch boxes', 8, 16, { size: 13, bold: true });
        const info = nets.length + ' net' + (nets.length === 1 ? '' : 's') + ' · ' + totalSw + ' switches on';
        if (nar) D.label(g, info, 8, 36, { size: 11.5, color: t.muted });
        else D.label(g, info, c.W - 8, 16, { align: 'right', size: 12, color: t.muted, bold: true });
        if (msg) K.tag(g, msg.text, nar ? c.W - 8 : c.W - 8, nar ? 36 : 38, t.bad, { align: 'right', size: 11 });
        else if (pending) K.tag(g, 'from ' + NAMES(pending) + ' → click the destination', nar ? c.W / 2 : c.W - 8, nar ? 36 : 38, t.accent, { align: nar ? 'center' : 'right', size: 11 });
        // channel tracks (faint)
        const off = (tr) => (tr ? 1 : -1) * cw * 0.17;
        g.save();
        g.strokeStyle = K.rgba(t.muted, 0.35);
        g.lineWidth = 1;
        SEGS.forEach((s) => {
          for (let tr = 0; tr < TRACKS; tr++) {
            g.beginPath();
            if (s.o === 'h') {
              const y = sbY(s.y) + off(tr);
              g.moveTo(sbX(s.a[0]), y);
              g.lineTo(sbX(s.b[0]), y);
            } else {
              const x = sbX(s.x) + off(tr);
              g.moveTo(x, sbY(s.a[1]));
              g.lineTo(x, sbY(s.b[1]));
            }
            g.stroke();
          }
        });
        g.restore();
        // CLBs
        const usedEnds = new Set();
        nets.forEach((n) => {
          usedEnds.add(n.src);
          usedEnds.add(n.dst);
        });
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 3; i++) {
            const r = clb(i, j);
            const id = 'clb:' + i + ',' + j;
            const used = usedEnds.has(id);
            g.save();
            D.roundRect(g, r.x, r.y, r.w, r.h, 6);
            g.fillStyle = used ? K.rgba(t.accent, t.dark ? 0.18 : 0.08) : t.panel;
            g.fill();
            g.strokeStyle = pending === id ? t.accent : used ? K.rgba(t.accent, 0.8) : t.line;
            g.lineWidth = pending === id ? 3 : 1.4;
            g.stroke();
            // LUT + FF inside
            const bw = r.w * 0.36;
            const bh = r.h * 0.3;
            g.strokeStyle = K.rgba(t.ink, 0.5);
            g.lineWidth = 1;
            g.strokeRect(r.x + r.w * 0.1, r.y + r.h * 0.5 - bh / 2, bw, bh);
            g.strokeRect(r.x + r.w * 0.54, r.y + r.h * 0.5 - bh / 2, bw, bh);
            g.restore();
            if (cs > 50) {
              D.label(g, 'LUT', r.x + r.w * 0.1 + bw / 2, r.y + r.h * 0.5, { align: 'center', size: 9.5, color: t.muted, bold: true });
              D.label(g, 'FF', r.x + r.w * 0.54 + bw / 2, r.y + r.h * 0.5, { align: 'center', size: 9.5, color: t.muted, bold: true });
            }
            D.label(g, 'CLB ' + i + ',' + j, r.x + r.w / 2, r.y + r.h * 0.18, { align: 'center', size: cs > 50 ? 10.5 : 9, color: t.muted });
            hits.push({ x: r.x, y: r.y, w: r.w, h: r.h, kind: 'end', id });
          }
        }
        // routed nets
        const cols = netColors();
        const usedSb = {};
        nets.forEach((n, ni) => {
          const col = cols[ni % cols.length];
          const pts = [];
          const segPt = (s, tr, ref) => {
            const S2 = SEG[s];
            if (S2.o === 'h') return [ref[0], sbY(S2.y) + off(tr)];
            return [sbX(S2.x) + off(tr), ref[1]];
          };
          const endPoint = (id, s, tr) => {
            if (id.startsWith('pad:')) {
              const p = pad(id.slice(4));
              const [x, y] = PADS[id.slice(4)];
              const S2 = SEG[s];
              const sp = S2.o === 'h' ? [sbX(x), sbY(y) + off(tr)] : [sbX(x) + off(tr), sbY(y)];
              usedSb[x + ',' + y] = col;
              return [[p.x, p.y], sp];
            }
            const [i, j] = id.slice(4).split(',').map(Number);
            const r = clb(i, j);
            const S2 = SEG[s];
            const cx = r.x + r.w / 2;
            const cy = r.y + r.h / 2;
            let e;
            if (S2.o === 'h') e = [cx, S2.y === j ? r.y : r.y + r.h];
            else e = [S2.x === i ? r.x : r.x + r.w, cy];
            return [e, segPt(s, tr, [cx, cy])];
          };
          const st = endPoint(n.src, n.path[0], n.tracks[0]);
          pts.push(st[0], st[1]);
          for (let k = 1; k < n.path.length; k++) {
            const sb = sharedSb(n.path[k - 1], n.path[k]);
            usedSb[sb[0] + ',' + sb[1]] = col;
            const a = SEG[n.path[k - 1]];
            const b = SEG[n.path[k]];
            const oh = a.o === 'h' ? off(n.tracks[k - 1]) : b.o === 'h' ? off(n.tracks[k]) : 0;
            const ov = a.o === 'v' ? off(n.tracks[k - 1]) : b.o === 'v' ? off(n.tracks[k]) : 0;
            if (a.o === b.o) {
              // straight through: jog between tracks at the switch box
              if (a.o === 'h') {
                pts.push([sbX(sb[0]), sbY(sb[1]) + off(n.tracks[k - 1])], [sbX(sb[0]), sbY(sb[1]) + off(n.tracks[k])]);
              } else {
                pts.push([sbX(sb[0]) + off(n.tracks[k - 1]), sbY(sb[1])], [sbX(sb[0]) + off(n.tracks[k]), sbY(sb[1])]);
              }
            } else pts.push([sbX(sb[0]) + ov, sbY(sb[1]) + oh]);
          }
          const en = endPoint(n.dst, n.path[n.path.length - 1], n.tracks[n.tracks.length - 1]);
          pts.push(en[1], en[0]);
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 3;
          g.lineJoin = 'round';
          g.beginPath();
          pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
          g.stroke();
          g.restore();
          D.dot(g, pts[0][0], pts[0][1], 4, col);
          const pl = pts[pts.length - 2];
          const pe = pts[pts.length - 1];
          D.arrow(g, pl[0], pl[1], pe[0], pe[1], { color: col, width: 3, head: 9 });
        });
        // switch boxes
        for (let y = 0; y < NSB; y++) {
          for (let x = 0; x < NSB; x++) {
            const s = cw * 0.62;
            const col = usedSb[x + ',' + y];
            g.save();
            D.roundRect(g, sbX(x) - s / 2, sbY(y) - s / 2, s, s, 3);
            g.fillStyle = col ? K.rgba(col, t.dark ? 0.3 : 0.18) : K.rgba(t.panel, 0.6);
            g.fill();
            g.strokeStyle = col || K.rgba(t.muted, 0.6);
            g.lineWidth = col ? 1.8 : 1;
            g.setLineDash(col ? [] : [2, 2]);
            g.stroke();
            g.restore();
          }
        }
        // pads
        Object.keys(PADS).forEach((name) => {
          const p = pad(name);
          const id = 'pad:' + name;
          const used = usedEnds.has(id);
          const s = 18;
          g.save();
          D.roundRect(g, p.x - s / 2, p.y - s / 2, s, s, 3);
          g.fillStyle = used ? K.rgba(t.accent, 0.2) : t.panel;
          g.fill();
          g.strokeStyle = pending === id ? t.accent : used ? t.accent : t.ink;
          g.lineWidth = pending === id ? 3 : 1.4;
          g.stroke();
          g.restore();
          const side = PADS[name][2];
          const lo = { size: 10.5, bold: true, color: t.muted };
          if (side === 'N') D.label(g, name, p.x + s / 2 + 4, p.y, lo);
          else if (side === 'S') D.label(g, name, p.x + s / 2 + 4, p.y, lo);
          else if (side === 'W') D.label(g, name, p.x, p.y - s / 2 - 7, Object.assign(lo, { align: 'center' }));
          else D.label(g, name, p.x, p.y - s / 2 - 7, Object.assign(lo, { align: 'center' }));
          hits.push({ x: p.x - 13, y: p.y - 13, w: 26, h: 26, kind: 'end', id });
        });
        // legend (wide)
        if (!nar) {
          const lx = ox + S + F.pg + 40;
          let ly = oy + 8;
          const line = (txt, col, bold) => {
            D.label(g, txt, lx, ly, { size: 12, color: col || t.ink, bold });
            ly += 20;
          };
          line('Legend', null, true);
          line('▢ CLB: LUT4 + flip-flop', t.muted);
          line('▫ I/O pad (N1 … W2)', t.muted);
          line('◇ switch box', t.muted);
          line('— channel: 2 tracks', t.muted);
          ly += 8;
          line('Nets', null, true);
          if (!nets.length) line('none yet', t.muted);
          nets.slice(-6).forEach((n, k) => {
            const ni = nets.length - Math.min(6, nets.length) + k;
            line(NAMES(n.src) + ' → ' + NAMES(n.dst) + ': ' + n.switches, cols[ni % cols.length], true);
          });
        }
      }

      const loop = ctx.loop((dt) => {
        if (clkFlash > 0) clkFlash = Math.max(0, clkFlash - dt);
        if (msg && dt > 0) {
          msg.t -= dt;
          if (msg.t <= 0) msg = null;
        }
        c.clear();
        if (mode === 'lut') drawLut();
        else drawFabric();
        narrate();
        ctx.emit(api.state());
      }, { autoplay: false });

      function narrate() {
        const pr = presetOf();
        if (mode === 'lut') {
          const k = idx();
          roA.set('D C B A = ' + L2.bits(k, 4));
          roB.set('cell ' + k);
          roC.set(ff ? 'Y = ' + yOut() + ', Q = ' + q : 'Y = ' + yOut());
          roD.set(hex4(init));
          let md = 'Inputs $DCBA$ = ' + L2.bits(k, 4) + ' form the address **' + k + '**, so the multiplexers pass cell ' + k + ' through: $Y$ = **' + yOut() + '**. ';
          md += pr === 'custom' ? 'These 16 bits describe your own function — any of the $2^{16}$ = 65,536 possible functions of four inputs fits in one LUT, and all of them have the same delay.' : 'The cells hold the truth table of ' + PRESETS[pr].md + '. Change a cell and the LUT computes a different function — no gates are rewired, only memory changes.';
          if (ff) md += ' With the flip-flop on, $Q$ only takes the value of $Y$ at a clock edge (click the flip-flop or **Clock edge**).';
          say(md);
        } else {
          const tot = nets.reduce((a, n) => a + n.switches, 0);
          roA.set(String(nets.length));
          roB.set(String(tot));
          roC.set(pending ? NAMES(pending) : '—');
          roD.set(String(nets.reduce((a, n) => a + n.path.length, 0)));
          say(nets.length
            ? '**' + nets.length + '** net' + (nets.length === 1 ? '' : 's') + ' routed using **' + tot + '** programmable switches. Each switch is a transistor controlled by one SRAM bit of the configuration; together with all the LUT contents these bits make up the **bitstream**. Long or crowded routes cost delay — in real FPGAs wiring often takes more time than the logic.'
            : 'Nothing is connected yet. Click a pad or a CLB as the source, then a destination — the router searches the channels for a free path.');
        }
      }

      /* ---------- controls */
      const roA = ctx.readout('Inputs');
      const roB = ctx.readout('Selected');
      const roC = ctx.readout('Output', { color: 'var(--accent)' });
      const roD = ctx.readout('INIT');
      const seg = ctx.segmented({ label: 'View', options: [['lut', 'One LUT'], ['fabric', 'Fabric']], value: mode, onChange: (v) => setMode(v) });
      const gL = ctx.group();
      const pSel = EL.ui.select({ label: 'Function', options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].label]).concat([['custom', 'Custom (click cells)']]), value: preset, onChange: (v) => { if (PRESETS[v]) { init = PRESETS[v].init; } loop.redraw(); } });
      gL.appendChild(pSel);
      // INIT text box
      const initWrap = document.createElement('label');
      initWrap.className = 'ctl ctl-select';
      const initLab = document.createElement('span');
      initLab.className = 'ctl-label';
      initLab.textContent = 'INIT (hex)';
      const initIn = document.createElement('input');
      initIn.type = 'text';
      initIn.value = hex4(init);
      initIn.setAttribute('aria-label', 'INIT value in hexadecimal');
      initIn.style.cssText = 'font:500 .95rem var(--font-mono);width:8em;min-height:36px;padding:0 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)';
      initIn.addEventListener('change', () => {
        const v = parseInt(initIn.value.replace(/^0x/i, '').replace(/[^0-9a-f]/gi, ''), 16);
        if (isFinite(v)) init = v & 0xffff;
        loop.redraw();
      });
      initWrap.append(initLab, initIn);
      gL.appendChild(initWrap);
      const ffTg = EL.ui.toggle({ label: 'Flip-flop on the output', value: ff, onChange: (v) => { ff = v; loop.redraw(); } });
      gL.appendChild(ffTg);
      const clkBtn = EL.ui.button('Clock edge', () => clock(), 'small');
      gL.appendChild(clkBtn);
      const gF = ctx.group();
      gF.appendChild(EL.ui.button('Clear routing', () => { clearRoutes(); loop.redraw(); }, 'small'));
      gF.appendChild(EL.ui.button('Example design', () => { example(); loop.redraw(); }, 'small'));

      function clock() {
        q = yOut();
        clkFlash = 0.35;
        if (!loop.running && EL.settings.get('motion') !== 'reduced') {
          loop.play();
          setTimeout(() => loop.running && loop.pause && loop.pause(), 600);
        }
        loop.redraw();
      }
      function syncUi() {
        const pr = presetOf();
        pSel.input.value = pr;
        if (document.activeElement !== initIn) initIn.value = hex4(init);
        K.show(clkBtn, ff);
        ffTg.input.checked = ff;
      }
      function setMode(m) {
        mode = m === 'fabric' ? 'fabric' : 'lut';
        seg.set && seg.set(mode);
        K.show(gL, mode === 'lut');
        K.show(gF, mode === 'fabric');
        const labels = mode === 'lut' ? ['Inputs', 'Selected', 'Output', 'INIT'] : ['Nets routed', 'Switches on', 'Source picked', 'Segments used'];
        [roA, roB, roC, roD].forEach((r, i) => (r.firstChild.textContent = labels[i]));
        pending = null;
        loop.redraw();
      }

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const h = L2.hit(hits, p);
        if (!h) return;
        if (h.kind === 'cell') init ^= 1 << h.k;
        else if (h.kind === 'in') inp[h.name] ^= 1;
        else if (h.kind === 'clk') return clock();
        else if (h.kind === 'end') {
          if (!pending) pending = h.id;
          else if (pending === h.id) pending = null;
          else {
            route(pending, h.id);
            pending = null;
          }
        }
        loop.redraw();
      });
      L2.hover(c, () => hits);

      const api = {
        state: () => {
          const k = idx();
          return {
            mode, init, initHex: hex4(init), preset: presetOf(), A: inp.A, B: inp.B, C: inp.C, D: inp.D, index: k, y: yOut(), ff, q,
            nets: nets.length, switches: nets.reduce((a, n) => a + n.switches, 0), pending,
          };
        },
        set: (p) => {
          if (p.preset && PRESETS[p.preset]) init = PRESETS[p.preset].init;
          if (p.init != null) init = (typeof p.init === 'string' ? parseInt(p.init.replace(/^0x/i, ''), 16) : Number(p.init)) & 0xffff;
          ['A', 'B', 'C', 'D'].forEach((n) => {
            if (p[n] != null) inp[n] = p[n] ? 1 : 0;
          });
          if (p.ff != null) ff = !!p.ff;
          if (p.clock) clock();
          if (p.clearRoutes) clearRoutes();
          if (p.example) example();
          if (p.route) route(p.route[0], p.route[1]);
          if (p.mode) setMode(p.mode);
          loop.redraw();
        },
        destroy: () => {},
      };
      const origRedraw = loop.redraw;
      loop.redraw = function () {
        syncUi();
        return origRedraw.apply(loop, arguments);
      };
      example();
      setMode(mode);
      return api;
    },
  });
})();
