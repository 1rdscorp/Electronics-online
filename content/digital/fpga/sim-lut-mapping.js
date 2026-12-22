/* Sim: lut-mapping (animation) — from an expression to LUTs.
 *   1 Gates:   the expression after elaboration and optimization, as a network of 1- and 2-input gates
 *   2 Cover:   technology mapping covers the network with k-input LUTs (every colored region is one LUT;
 *              the wires that cross into a region are its inputs — a "cut")
 *   3 LUTs:    the mapped netlist: LUTs by logic level
 *   4 Placed:  LUTs placed on a grid of sites and routed; the critical path and its estimated delay
 * The cover is computed by EL.fpgaKit.mapLuts (depth-optimal cut enumeration with area-flow tie-breaking),
 * so changing k between 4 and 6 really re-maps the network.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const F = EL.fpgaKit;

  const T_LUT = 0.3, T_NET0 = 0.25, T_HOP = 0.1; // ns: LUT delay, net delay = T_NET0 + T_HOP · distance in tiles

  /* ---------- preset networks (gates in topological order) */
  function andTree(names) {
    const gates = [];
    let level = names.slice();
    let n = 0;
    while (level.length > 1) {
      const next = [];
      for (let i = 0; i < level.length; i += 2) {
        if (i + 1 < level.length) {
          const id = level.length === 2 ? 'y' : 'g' + ++n;
          gates.push({ id, op: 'AND', a: level[i], b: level[i + 1] });
          next.push(id);
        } else next.push(level[i]);
      }
      level = next;
    }
    return gates;
  }
  const PRESETS = {
    and12: {
      label: '12-input AND',
      expr: 'y = a·b·c·d·e·f·g·h·i·j·k·l',
      net: () => {
        const ins = 'abcdefghijkl'.split('');
        // ((ab·cd)·(ef·gh)) · ((ij)·(kl)) — the tree a synthesis tool builds for a long AND
        return { inputs: ins, gates: andTree(ins), outputs: ['y'] };
      },
    },
    eq4: {
      label: '4-bit equality (a = b)',
      expr: 'y = (a₃ = b₃)·(a₂ = b₂)·(a₁ = b₁)·(a₀ = b₀)',
      net: () => ({
        inputs: ['a0', 'b0', 'a1', 'b1', 'a2', 'b2', 'a3', 'b3'],
        gates: [
          { id: 'x0', op: 'XNOR', a: 'a0', b: 'b0' }, { id: 'x1', op: 'XNOR', a: 'a1', b: 'b1' },
          { id: 'x2', op: 'XNOR', a: 'a2', b: 'b2' }, { id: 'x3', op: 'XNOR', a: 'a3', b: 'b3' },
          { id: 'e01', op: 'AND', a: 'x0', b: 'x1' }, { id: 'e23', op: 'AND', a: 'x2', b: 'x3' },
          { id: 'y', op: 'AND', a: 'e01', b: 'e23' },
        ],
        outputs: ['y'],
      }),
    },
    mux4: {
      label: '4-to-1 multiplexer',
      expr: 'y = s₁ ? (s₀ ? d₃ : d₂) : (s₀ ? d₁ : d₀)',
      better: { 4: 'A cleverer mapping needs only **2 LUT4s**: the first computes $s_1 ? s_0 : (s_0 ? d_1 : d_0)$, the second picks $d_3$ or $d_2$ with it when $s_1 = 1$. Covering the gate network cannot find that; tools that re-express the function (Boolean matching) can.' },
      net: () => ({
        inputs: ['d0', 'd1', 's0', 'd2', 'd3', 's1'],
        gates: [
          { id: 'n0', op: 'NOT', a: 's0' }, { id: 'n1', op: 'NOT', a: 's1' },
          { id: 'a0', op: 'AND', a: 'n0', b: 'd0' }, { id: 'a1', op: 'AND', a: 's0', b: 'd1' },
          { id: 'a2', op: 'AND', a: 'n0', b: 'd2' }, { id: 'a3', op: 'AND', a: 's0', b: 'd3' },
          { id: 'm01', op: 'OR', a: 'a0', b: 'a1' }, { id: 'm23', op: 'OR', a: 'a2', b: 'a3' },
          { id: 'b0', op: 'AND', a: 'n1', b: 'm01' }, { id: 'b1', op: 'AND', a: 's1', b: 'm23' },
          { id: 'y', op: 'OR', a: 'b0', b: 'b1' },
        ],
        outputs: ['y'],
      }),
    },
    sop8: {
      label: 'Sum of four products',
      expr: 'y = a·b + c·d + e·f + g·h',
      net: () => ({
        inputs: 'abcdefgh'.split(''),
        gates: [
          { id: 'p1', op: 'AND', a: 'a', b: 'b' }, { id: 'p2', op: 'AND', a: 'c', b: 'd' },
          { id: 'p3', op: 'AND', a: 'e', b: 'f' }, { id: 'p4', op: 'AND', a: 'g', b: 'h' },
          { id: 's1', op: 'OR', a: 'p1', b: 'p2' }, { id: 's2', op: 'OR', a: 'p3', b: 'p4' },
          { id: 'y', op: 'OR', a: 's1', b: 's2' },
        ],
        outputs: ['y'],
      }),
    },
    fadd: {
      label: 'Full adder (two outputs)',
      expr: 's = a ⊕ b ⊕ c,  co = a·b + c·(a ⊕ b)',
      net: () => ({
        inputs: ['a', 'b', 'c'],
        gates: [
          { id: 'x', op: 'XOR', a: 'a', b: 'b' }, { id: 's', op: 'XOR', a: 'x', b: 'c' },
          { id: 'g', op: 'AND', a: 'a', b: 'b' }, { id: 'p', op: 'AND', a: 'c', b: 'x' },
          { id: 'co', op: 'OR', a: 'g', b: 'p' },
        ],
        outputs: ['s', 'co'],
      }),
    },
  };
  const STAGES = [['gates', 'Gates'], ['cover', 'LUT cover'], ['luts', 'LUT netlist'], ['placed', 'Placed & routed']];
  const OPS = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, XNOR: (a, b) => 1 ^ a ^ b, NAND: (a, b) => 1 ^ (a & b), NOR: (a, b) => 1 ^ (a | b), NOT: (a) => 1 ^ a, BUF: (a) => a };
  /** The truth table one LUT stores, as hex: bit i is its output when its inputs spell the number i
   *  (first input = least significant bit), written with the highest entry on the left like an INIT value. */
  function lutInit(net, L) {
    let bits = [];
    for (let i = 0; i < 1 << L.leaves.length; i++) {
      const v = {};
      L.leaves.forEach((x, j) => (v[x] = (i >> j) & 1));
      net.gates.forEach((gt) => L.members.includes(gt.id) && (v[gt.id] = OPS[gt.op](v[gt.a], v[gt.b])));
      bits.push(v[L.root]);
    }
    while (bits.length < 4) bits = bits.concat(bits); // an unused input repeats the table
    let hex = '';
    for (let i = bits.length - 4; i >= 0; i -= 4) hex += (bits[i] | (bits[i + 1] << 1) | (bits[i + 2] << 2) | (bits[i + 3] << 3)).toString(16).toUpperCase();
    return hex;
  }
  const lbl = (n) => n.replace(/^([a-z]+)(\d)$/, (m, a, d) => a + '_{' + d + '}');

  EL.sim('lut-mapping', {
    title: 'Technology mapping: from gates to LUTs',
    kind: 'animation',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Follow synthesis as it turns an expression into a gate network, covers the network with 4- or 6-input look-up tables, then places and routes the LUTs. Count LUTs and logic levels and see how the estimated delay follows the number of levels.',
    howto:
      '* Pick a **function** and the LUT size **k** (4 for small or older FPGAs, 6 for most current ones).\n' +
      '* **Gates:** the optimized gate network. **LUT cover:** each colored region becomes one LUT; the wires crossing into it are its inputs (at most k). **LUT netlist:** the LUTs by logic level, with the truth table each one stores (its INIT value) in the text below. **Placed & routed:** the LUTs on a grid of sites, wired up, with the critical path highlighted.\n' +
      '* Press play to step through the stages, or click a stage. Compare k = 4 with k = 6: fewer, bigger LUTs, and often fewer levels.',
    defaults: { preset: 'and12', k: 4 },
    create(root, params, ctx) {
      let preset = PRESETS[params.preset] ? params.preset : 'and12';
      let k = Number(params.k) === 6 ? 6 : 4;
      let stage = 0;
      let prog = 1; // reveal progress of the current stage
      let auto = true;
      let dwell = 0;
      let net, map, lay, place;
      const say = K.narrator(ctx);

      function build() {
        net = PRESETS[preset].net();
        map = F.mapLuts(net, k);
        lay = null;
        place = placeAndRoute();
      }

      /* ---------- placement and routing (simple, deterministic) */
      function placeAndRoute() {
        const byLevel = {};
        map.luts.forEach((L) => (byLevel[L.level] = byLevel[L.level] || []).push(L));
        const levels = map.levels;
        const rows = Math.max(net.inputs.length > 6 ? 3 : 2, ...Object.values(byLevel).map((a) => a.length));
        const site = {};
        Object.keys(byLevel).forEach((lv) => {
          const arr = byLevel[lv];
          const off = Math.floor((rows - arr.length) / 2);
          arr.forEach((L, i) => (site[L.id] = { col: Number(lv), row: off + i }));
        });
        // inputs on pads at column 0, spread over the rows
        const pad = {};
        net.inputs.forEach((x, i) => (pad[x] = { col: 0, row: (i * rows) / net.inputs.length + rows / net.inputs.length / 2 - 0.5 }));
        const lutOf = {};
        map.luts.forEach((L) => (lutOf[L.root] = L));
        const posOf = (x) => (lutOf[x] ? site[lutOf[x].id] : pad[x]);
        const arr = {};
        const from = {};
        net.inputs.forEach((x) => (arr[x] = 0));
        const sorted = map.luts.slice().sort((a, b) => a.level - b.level);
        sorted.forEach((L) => {
          let best = -1, src = null;
          L.leaves.forEach((x) => {
            const a = posOf(x), b = site[L.id];
            const d = Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
            const t = arr[x] + T_NET0 + T_HOP * d;
            if (t > best) {
              best = t;
              src = x;
            }
          });
          arr[L.root] = best + T_LUT;
          from[L.root] = src;
        });
        // output flip-flops one column right of the last level
        let worst = -1, end = null;
        net.outputs.forEach((o) => {
          const a = posOf(o);
          const t = arr[o] + T_NET0 + T_HOP * 1;
          if (t > worst) {
            worst = t;
            end = o;
          }
          void a;
        });
        const crit = [];
        for (let x = end; x != null; x = from[x]) crit.unshift(x);
        return { rows, cols: levels + 2, site, pad, posOf, delay: worst, crit, arr };
      }

      /* ---------- gate layout */
      function layout(W, H, top) {
        const col = {};
        net.inputs.forEach((x) => (col[x] = 0));
        net.gates.forEach((gt) => (col[gt.id] = 1 + Math.max(...[gt.a, gt.b].filter((v) => v != null).map((v) => col[v]))));
        const ncol = 1 + Math.max(...net.gates.map((gt) => col[gt.id]));
        const columns = Array.from({ length: ncol }, () => []);
        net.inputs.forEach((x) => columns[0].push(x));
        const rowOf = {};
        net.inputs.forEach((x, i) => (rowOf[x] = (i + 0.5) / net.inputs.length));
        for (let cI = 1; cI < ncol; cI++) {
          const ids = net.gates.filter((gt) => col[gt.id] === cI);
          ids.forEach((gt) => (gt._bc = [gt.a, gt.b].filter((v) => v != null).reduce((s, v) => s + rowOf[v], 0) / (gt.b != null ? 2 : 1)));
          ids.sort((p, q) => p._bc - q._bc);
          // keep the barycenter where there is room, otherwise spread evenly
          ids.forEach((gt, i) => {
            const even = (i + 0.5) / ids.length;
            rowOf[gt.id] = ids.length > 1 ? 0.5 * even + 0.5 * gt._bc : gt._bc;
            columns[cI].push(gt.id);
          });
          // separate neighbors that came too close
          for (let i = 1; i < ids.length; i++) {
            const minGap = 0.8 / Math.max(net.inputs.length, ids.length + 1);
            if (rowOf[ids[i].id] - rowOf[ids[i - 1].id] < minGap) rowOf[ids[i].id] = rowOf[ids[i - 1].id] + minGap;
          }
        }
        const left = 40, right = 30;
        const cw = (W - left - right) / Math.max(1, ncol - 1 + 0.6);
        const gw = Math.min(40, cw * 0.62), gh = Math.min(26, gw * 0.7);
        const hgt = H - top - 14;
        const P = {};
        Object.keys(col).forEach((id) => {
          const x = left + col[id] * cw;
          const y = top + 8 + rowOf[id] * hgt;
          P[id] = { x, y, c: col[id] };
        });
        return { P, cw, gw, gh, ncol, left };
      }

      /* ---------- canvas */
      const narrow = (w) => w < 640;
      const heightFor = (w) => (narrow(w) ? 470 : 440);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      const palette = (t) => [t.accent, t.analog, t.field, t.good, t.warn, t.bad, t.digital];

      function drawGates(t, L, showCover) {
        const { P, gw, gh } = L;
        const gateOf = {};
        net.gates.forEach((gt) => (gateOf[gt.id] = gt));
        const cols = palette(t);
        // LUT regions: a soft halo around every gate of a LUT, and its name above the root gate
        const shownN = showCover ? Math.ceil(prog * map.luts.length - 1e-9) : 0;
        const lutsOf = (id) => map.luts.slice(0, shownN).map((Lt, i) => (Lt.members.includes(id) ? i : -1)).filter((i) => i >= 0);
        if (showCover) {
          map.luts.slice(0, shownN).forEach((Lt, i) => {
            const col = cols[i % cols.length];
            // internal wires first, thick and soft, so the members read as one region
            Lt.members.forEach((m) => {
              const gt = gateOf[m];
              [gt.a, gt.b].filter((v) => v != null && Lt.members.includes(v)).forEach((src) => {
                const a = P[src], b = P[m];
                g.save();
                g.strokeStyle = K.rgba(col, t.dark ? 0.35 : 0.22);
                g.lineWidth = gh * 0.9;
                g.lineCap = 'round';
                g.beginPath();
                g.moveTo(a.x, a.y);
                g.lineTo(b.x, b.y);
                g.stroke();
                g.restore();
              });
            });
            Lt.members.forEach((m) => {
              const p = P[m];
              g.save();
              D.roundRect(g, p.x - gw / 2 - 7, p.y - gh / 2 - 6, gw + 14, gh + 12, 8);
              g.fillStyle = K.rgba(col, t.dark ? 0.3 : 0.18);
              g.fill();
              g.strokeStyle = col;
              g.lineWidth = 1.4;
              g.setLineDash([4, 3]);
              g.stroke();
              g.restore();
            });
          });
          map.luts.slice(0, shownN).forEach((Lt, i) => {
            const col = cols[i % cols.length];
            const p = P[Lt.root];
            D.label(g, Lt.id + ' · ' + Lt.leaves.length + ' in', p.x, p.y - gh / 2 - 14, { align: 'center', size: 10.5, bold: true, color: col, bg: K.rgba(t.simBg, 0.85), pad: 2 });
          });
        }
        // edges
        const edgeCol = (src, dst) => {
          if (!showCover) return t.muted;
          for (const i of lutsOf(dst)) if (!map.luts[i].members.includes(src)) return cols[i % cols.length];
          return K.rgba(t.muted, 0.6);
        };
        net.gates.forEach((gt) => {
          const p = P[gt.id];
          const ins = gt.b != null ? [gt.a, gt.b] : [gt.a];
          ins.forEach((src, j) => {
            const s = P[src];
            const sx = s.c === 0 ? s.x + 8 : s.x + gw / 2;
            const ty = ins.length === 1 ? p.y : p.y - gh / 2 + (gh * (j + 1)) / 3;
            const tx = p.x - gw / 2;
            const col = edgeCol(src, gt.id);
            g.save();
            g.strokeStyle = col;
            g.lineWidth = col === t.muted || /rgba/.test(col) ? 1.3 : 2.2;
            g.beginPath();
            g.moveTo(sx, s.y);
            const mx = (sx + tx) / 2;
            g.bezierCurveTo(mx, s.y, mx, ty, tx, ty);
            g.stroke();
            g.restore();
          });
        });
        // gates
        net.gates.forEach((gt) => {
          const p = P[gt.id];
          g.save();
          g.translate(p.x - gw / 2, p.y - gh / 2);
          const sc = gw / 40;
          g.scale(sc, sc);
          D.gate(g, gt.op, 0, 0, 40, 40 * (gh / gw), { inputs: gt.b != null ? 2 : 1 });
          g.restore();
        });
        // inputs and outputs
        net.inputs.forEach((x) => {
          const p = P[x];
          D.label(g, lbl(x), p.x, p.y, { align: 'right', size: 12, bold: true, mono: true });
          D.dot(g, p.x + 5, p.y, 2.5, t.ink);
        });
        net.outputs.forEach((o) => {
          const p = P[o];
          D.wire(g, [[p.x + gw / 2, p.y], [p.x + gw / 2 + 12, p.y]], { color: t.ink, width: 1.6 });
          D.label(g, o, p.x + gw / 2 + 15, p.y, { size: 12, bold: true, mono: true, color: t.accent });
        });
      }

      function drawLutNet(t, top) {
        const cols = palette(t);
        const levels = map.levels;
        const left = 44, right = 40;
        const cw = (c.W - left - right) / (levels + 0.6);
        const byLevel = {};
        map.luts.forEach((L) => (byLevel[L.level] = byLevel[L.level] || []).push(L));
        const hgt = c.H - top - 20;
        const pos = {};
        net.inputs.forEach((x, i) => (pos[x] = { x: left, y: top + 8 + ((i + 0.5) / net.inputs.length) * hgt }));
        const bw = Math.min(86, cw * 0.62), bh = 40;
        for (let lv = 1; lv <= levels; lv++) {
          const arr = (byLevel[lv] || []).slice().sort((a, b) => avgY(a) - avgY(b));
          arr.forEach((L, i) => (pos[L.root] = { x: left + lv * cw, y: top + 8 + ((i + 0.5) / arr.length) * hgt, L }));
        }
        function avgY(L) {
          return L.leaves.reduce((s, x) => s + (pos[x] ? pos[x].y : 0), 0) / L.leaves.length;
        }
        // edges
        map.luts.forEach((L, i) => {
          const p = pos[L.root];
          L.leaves.forEach((x, j) => {
            const s = pos[x];
            const sx = s.L ? s.x + bw / 2 : s.x + 6;
            const ty = p.y - bh / 2 + 6 + ((bh - 12) * (j + 0.5)) / L.leaves.length;
            g.save();
            g.strokeStyle = K.rgba(cols[map.luts.indexOf(s.L ? s.L : L) % cols.length], s.L ? 0.9 : 0.45);
            g.lineWidth = s.L ? 2 : 1.2;
            g.beginPath();
            g.moveTo(sx, s.y);
            const mx = (sx + p.x - bw / 2) / 2;
            g.bezierCurveTo(mx, s.y, mx, ty, p.x - bw / 2, ty);
            g.stroke();
            g.restore();
          });
          void i;
        });
        map.luts.forEach((L, i) => {
          const p = pos[L.root];
          const col = cols[i % cols.length];
          K.panel(g, p.x - bw / 2, p.y - bh / 2, bw, bh, { r: 7, fill: K.rgba(col, t.dark ? 0.22 : 0.12), stroke: col, lw: 1.8 });
          D.label(g, L.id + (bw > 60 ? ' (LUT' + k + ')' : ''), p.x, p.y - 7, { align: 'center', size: 11, bold: true, color: col });
          D.label(g, L.leaves.length + ' in → ' + L.root, p.x, p.y + 9, { align: 'center', size: 10, mono: true, color: t.muted });
        });
        net.inputs.forEach((x) => {
          D.label(g, lbl(x), pos[x].x, pos[x].y, { align: 'right', size: 12, bold: true, mono: true });
          D.dot(g, pos[x].x + 5, pos[x].y, 2.5, t.ink);
        });
        for (let lv = 1; lv <= levels; lv++) D.label(g, 'level ' + lv, left + lv * cw, top - 2, { align: 'center', size: 10.5, bold: true, color: t.muted });
      }

      function drawPlaced(t, top) {
        const cols = palette(t);
        const Pl = place;
        const ncols = Pl.cols, nrows = Pl.rows;
        const left = 14, right = 14;
        const tile = Math.min((c.W - left - right) / ncols, (c.H - top - 30) / nrows);
        const ox = (c.W - tile * ncols) / 2, oy = top + 6;
        const cx = (p) => ox + (p.col + 0.5) * tile, cy = (p) => oy + (p.row + 0.5) * tile;
        // tiles
        for (let ci = 0; ci < ncols; ci++) {
          for (let r = 0; r < nrows; r++) {
            const x = ox + ci * tile, y = oy + r * tile;
            g.save();
            g.strokeStyle = K.rgba(t.muted, 0.35);
            g.setLineDash([2, 3]);
            g.strokeRect(x + 3, y + 3, tile - 6, tile - 6);
            g.restore();
          }
        }
        D.label(g, 'pads', ox + tile / 2, oy + nrows * tile + 10, { align: 'center', size: 10, color: t.muted });
        D.label(g, 'FFs', ox + (ncols - 0.5) * tile, oy + nrows * tile + 10, { align: 'center', size: 10, color: t.muted });
        const lutOf = {};
        map.luts.forEach((L) => (lutOf[L.root] = L));
        const crit = new Set(Pl.crit);
        // routes (Manhattan: horizontal, then vertical, then horizontal)
        const route = (a, b, col, wd, frac) => {
          const xa = cx(a) + tile * 0.25, ya = cy(a), xb = cx(b) - tile * 0.28, yb = cy(b);
          const xm = (xa + xb) / 2;
          const pts = [[xa, ya], [xm, ya], [xm, yb], [xb, yb]];
          const len = D.pathLength(pts);
          const pts2 = [];
          let acc = 0;
          for (let i = 0; i < pts.length; i++) {
            if (i === 0) { pts2.push(pts[0]); continue; }
            const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
            if (acc + seg <= len * frac) { pts2.push(pts[i]); acc += seg; } else {
              const f = (len * frac - acc) / Math.max(1e-6, seg);
              pts2.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]);
              break;
            }
          }
          D.wire(g, pts2, { color: col, width: wd });
        };
        map.luts.forEach((L, i) => {
          L.leaves.forEach((x) => {
            const a = Pl.posOf(x), b = Pl.site[L.id];
            const onCrit = crit.has(x) && crit.has(L.root) && Pl.crit.indexOf(L.root) === Pl.crit.indexOf(x) + 1;
            route(a, b, onCrit ? t.bad : K.rgba(cols[i % cols.length], 0.55), onCrit ? 2.6 : 1.4, Math.min(1, prog * 1.4));
          });
        });
        net.outputs.forEach((o) => {
          const a = Pl.posOf(o);
          const b = { col: ncols - 1, row: a.row };
          route(a, b, Pl.crit[Pl.crit.length - 1] === o ? t.bad : t.muted, 2, Math.min(1, prog * 1.4));
          K.panel(g, cx(b) - tile * 0.25, cy(b) - tile * 0.22, tile * 0.5, tile * 0.44, { r: 5, fill: t.panel, stroke: t.ink, lw: 1.4 });
          D.label(g, 'FF', cx(b), cy(b), { align: 'center', size: 10, bold: true, color: t.muted });
        });
        map.luts.forEach((L, i) => {
          const s = Pl.site[L.id];
          const col = cols[i % cols.length];
          K.panel(g, cx(s) - tile * 0.28, cy(s) - tile * 0.25, tile * 0.56, tile * 0.5, { r: 6, fill: K.rgba(col, t.dark ? 0.25 : 0.14), stroke: crit.has(L.root) ? t.bad : col, lw: crit.has(L.root) ? 2.4 : 1.6 });
          D.label(g, L.id, cx(s), cy(s), { align: 'center', size: tile > 70 ? 12 : 10.5, bold: true, color: col });
        });
        net.inputs.forEach((x) => {
          const p = Pl.pad[x];
          g.save();
          g.fillStyle = crit.has(x) ? t.bad : t.warn;
          g.fillRect(cx(p) - 5, cy(p) - 5, 10, 10);
          g.restore();
          if (tile > 54 || net.inputs.length <= 8) D.label(g, lbl(x), cx(p) - 9, cy(p), { align: 'right', size: 10.5, mono: true, bold: true });
        });
      }

      const loop = ctx.loop((dt) => {
        if (prog < 1) prog = Math.min(1, prog + dt * 0.6);
        else if (auto && dt > 0) {
          dwell += dt;
          if (dwell > 2.2) {
            dwell = 0;
            stage = (stage + 1) % STAGES.length;
            prog = 0;
            seg.set(STAGES[stage][0]);
          }
        }
        draw();
      });

      function draw() {
        const t = ctx.theme();
        c.clear();
        const nar = narrow(c.W);
        const P = PRESETS[preset];
        D.label(g, P.expr, 10, 16, { size: nar ? 11.5 : 13, mono: true, bold: true, color: t.ink });
        const info = net.gates.length + ' gates → ' + map.luts.length + ' LUT' + k + (map.luts.length > 1 ? 's' : '') + ', ' + map.levels + ' level' + (map.levels > 1 ? 's' : '');
        D.label(g, info, nar ? 10 : c.W - 10, nar ? 36 : 16, { align: nar ? 'left' : 'right', size: 11.5, bold: true, color: t.accent });
        const top = nar ? 58 : 40;
        const sname = STAGES[stage][0];
        if (sname === 'gates' || sname === 'cover') drawGates(t, layout(c.W, c.H, top), sname === 'cover');
        else if (sname === 'luts') drawLutNet(t, top + 14);
        else drawPlaced(t, top);
        if (sname === 'placed') D.label(g, 'critical path ≈ ' + place.delay.toFixed(2) + ' ns', c.W - 10, c.H - 10, { align: 'right', size: 11.5, bold: true, color: t.bad });
        roG.set(String(net.gates.length));
        roL.set(String(map.luts.length));
        roV.set(String(map.levels));
        roD.set(place.delay.toFixed(2) + ' ns');
        const dup = net.gates.filter((gt) => map.luts.filter((L) => L.members.includes(gt.id)).length > 1).length;
        const texts = {
          gates: 'After elaboration and optimization the expression is a network of ' + net.gates.length + ' simple gates. A gate-level ASIC would build exactly these; an FPGA has no gates — only LUTs.',
          cover: 'Technology mapping covers the network with **' + k + '-input LUTs**. Each colored region becomes one LUT, whatever gates are inside it; the colored wires entering a region are its inputs (a *cut* of at most ' + k + ' signals). Result: **' + map.luts.length + ' LUT' + (map.luts.length > 1 ? 's' : '') + ' in ' + map.levels + ' level' + (map.levels > 1 ? 's' : '') + '**.' + (dup ? ' ' + dup + ' gate' + (dup > 1 ? 's are' : ' is') + ' copied into two LUTs: duplicating a little logic is cheaper than adding a level.' : '') + (P.better && P.better[k] ? ' ' + P.better[k] : ''),
          luts: 'The mapped netlist. Each LUT is a small memory that stores the truth table of its region — $2^m$ bits for the $m$ inputs it uses. As hex INIT values (entry for all inputs 1 on the left): ' + map.luts.map((L) => L.id + ' `' + lutInit(net, L) + '`').join(', ') + '. The number of **logic levels** — LUTs in series on the longest path — matters more for speed than the number of LUTs, because every level adds a LUT delay and a routing delay.',
          placed: 'Placement puts every LUT on a site, routing joins them. Estimated delay = levels × LUT delay (' + T_LUT + ' ns) + the routing on the way (' + T_NET0 + ' ns per net + ' + T_HOP + ' ns per tile crossed): **' + place.delay.toFixed(2) + ' ns** on the critical path (red).',
        };
        say(texts[sname]);
        ctx.emit(api.state());
      }

      /* ---------- controls */
      const fSel = ctx.select({ label: 'Function', options: Object.keys(PRESETS).map((p) => [p, PRESETS[p].label]), value: preset, onChange: (v) => { preset = v; build(); prog = 0; loop.redraw(); } });
      const kSeg = ctx.segmented({ label: 'LUT size k', options: [[4, '4-input'], [6, '6-input']], value: k, onChange: (v) => { k = Number(v); build(); prog = 0; loop.redraw(); } });
      const seg = ctx.segmented({ label: 'Stage', options: STAGES, value: STAGES[stage][0], onChange: (v) => { stage = STAGES.findIndex((s) => s[0] === v); auto = false; prog = 0; if (!loop.running && EL.settings.get('motion') !== 'reduced') loop.play(); loop.redraw(); } });
      const roG = ctx.readout('Gates');
      const roL = ctx.readout('LUTs', { color: 'var(--accent)' });
      const roV = ctx.readout('Logic levels');
      const roD = ctx.readout('Est. delay');
      ctx.playbar(loop, { reset: () => { stage = 0; prog = 0; auto = true; dwell = 0; seg.set('gates'); } });

      const api = {
        state: () => ({ preset, k, stage: STAGES[stage][0], gates: net.gates.length, luts: map.luts.length, levels: map.levels, delay: F.r2(place.delay), inputs: net.inputs.length, inits: map.luts.map((L) => ({ lut: L.id, out: L.root, inputs: L.leaves.slice(), init: lutInit(net, L) })) }),
        set: (p) => {
          if (p.preset && PRESETS[p.preset]) { preset = p.preset; fSel.input.value = preset; }
          if (p.k != null) { k = Number(p.k) === 6 ? 6 : 4; kSeg.set(k); }
          if (p.preset || p.k != null) build();
          if (p.stage) { const i = STAGES.findIndex((s) => s[0] === p.stage); if (i >= 0) { stage = i; seg.set(p.stage); auto = false; } }
          prog = 1;
          loop.redraw();
        },
        destroy: () => {},
      };
      build();
      // first frame: the cover stage says the most, so reduced-motion users start there
      if (EL.settings.get('motion') === 'reduced') { stage = 1; seg.set('cover'); }
      return api;
    },
  });
})();
