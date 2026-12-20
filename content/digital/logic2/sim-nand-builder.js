/* Sim: nand-builder (interactive) — wire up to five NAND (or NOR) gates to make NOT, AND, OR,
 * XOR … and check the result against the target truth table, wire by wire.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const DL = EL.dlogic;
  const L2 = EL.logic2Kit;
  const { h } = EL.util;

  const NG = 5;
  const TARGETS = {
    NOT: { f: (a) => 1 - a, label: 'NOT (Y = not A)', tex: '\\overline{A}' },
    AND: { f: (a, b) => a & b, label: 'AND', tex: 'A \\cdot B' },
    OR: { f: (a, b) => a | b, label: 'OR', tex: 'A + B' },
    NAND: { f: (a, b) => 1 - (a & b), label: 'NAND', tex: '\\overline{A \\cdot B}' },
    NOR: { f: (a, b) => 1 - (a | b), label: 'NOR', tex: '\\overline{A + B}' },
    XOR: { f: (a, b) => a ^ b, label: 'XOR', tex: 'A \\oplus B' },
    XNOR: { f: (a, b) => 1 - (a ^ b), label: 'XNOR', tex: '\\overline{A \\oplus B}' },
  };
  const MIN = {
    NAND: { NOT: 1, AND: 2, OR: 3, NOR: 4, XOR: 4, XNOR: 5 },
    NOR: { NOT: 1, OR: 2, AND: 3, NAND: 4, XNOR: 4, XOR: 5 },
  };
  // reference circuits: [[in1, in2] per gate], output
  const SOL = {
    NAND: {
      NOT: [[['A', 'A']], 'G1'],
      AND: [[['A', 'B'], ['G1', 'G1']], 'G2'],
      OR: [[['A', 'A'], ['B', 'B'], ['G1', 'G2']], 'G3'],
      NOR: [[['A', 'A'], ['B', 'B'], ['G1', 'G2'], ['G3', 'G3']], 'G4'],
      XOR: [[['A', 'B'], ['A', 'G1'], ['B', 'G1'], ['G2', 'G3']], 'G4'],
      XNOR: [[['A', 'B'], ['A', 'G1'], ['B', 'G1'], ['G2', 'G3'], ['G4', 'G4']], 'G5'],
    },
    NOR: {
      NOT: [[['A', 'A']], 'G1'],
      OR: [[['A', 'B'], ['G1', 'G1']], 'G2'],
      AND: [[['A', 'A'], ['B', 'B'], ['G1', 'G2']], 'G3'],
      NAND: [[['A', 'A'], ['B', 'B'], ['G1', 'G2'], ['G3', 'G3']], 'G4'],
      XNOR: [[['A', 'B'], ['A', 'G1'], ['B', 'G1'], ['G2', 'G3']], 'G4'],
      XOR: [[['A', 'B'], ['A', 'G1'], ['B', 'G1'], ['G2', 'G3'], ['G4', 'G4']], 'G5'],
    },
  };
  const targetsFor = (mode) => Object.keys(MIN[mode]);

  EL.sim('nand-builder', {
    title: 'NAND / NOR builder',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic',
    description: 'Wire up to five NAND (or NOR) gates to build NOT, AND, OR, XOR and more. A wire-level truth table shows every gate’s output and checks your circuit row by row.',
    howto:
      '* Choose the **gate type** you may use (NAND or NOR) and a **target** function.\n' +
      '* In the wiring panel, pick what drives each input of gates G1–G5: input **A**, input **B** or the output of an earlier gate. Then choose which gate drives the output **Y**.\n' +
      '* Click **A** or **B** in the drawing (or a row of the truth table) to try an input combination; wires carrying a 1 light up.\n' +
      '* The truth table lists every gate output. When the Y column matches the target in all four rows, the circuit is correct — then try to use as few gates as possible.',
    defaults: { mode: 'NAND', target: 'AND', solved: false },
    create(root, params, ctx) {
      L2.css();
      let mode = params.mode === 'NOR' ? 'NOR' : 'NAND';
      let target = targetsFor(mode).includes(params.target) ? params.target : targetsFor(mode)[1];
      let net = Array.from({ length: NG }, () => ['', '']);
      let out = '';
      let A = 0, B = 0;
      let hits = [];

      /* ---------------------------------------------------------- logic */
      const gf = (x, y) => (mode === 'NAND' ? 1 - (x & y) : 1 - (x | y));
      function evalNet(a, b) {
        const v = { A: a, B: b };
        for (let i = 0; i < NG; i++) {
          const [p, q] = net[i];
          const x = p ? v[p] : null;
          const y = q ? v[q] : null;
          v['G' + (i + 1)] = x == null || y == null ? null : gf(x, y);
        }
        return v;
      }
      function cone() {
        const used = new Set();
        const visit = (s) => {
          if (!s || s === 'A' || s === 'B' || used.has(s)) return;
          used.add(s);
          const i = Number(s.slice(1)) - 1;
          visit(net[i][0]);
          visit(net[i][1]);
        };
        visit(out);
        return used;
      }
      function levels() {
        const lv = { A: 0, B: 0, '': 0 };
        for (let i = 0; i < NG; i++) lv['G' + (i + 1)] = 1 + Math.max(lv[net[i][0]] || 0, lv[net[i][1]] || 0);
        return lv;
      }
      function analyse() {
        const used = cone();
        const rows = [];
        let ok = !!out;
        let complete = !!out;
        for (let r = 0; r < 4; r++) {
          const a = r >> 1, b = r & 1;
          const v = evalNet(a, b);
          const y = out ? v[out] : null;
          const want = TARGETS[target].f(a, b);
          if (y == null) complete = false;
          if (y !== want) ok = false;
          rows.push({ a, b, v, y, want });
        }
        const lv = levels();
        const depth = out ? lv[out] : 0;
        const usesB = Array.from(used).some((s) => net[Number(s.slice(1)) - 1].includes('B')) || out === 'B';
        return { used, rows, ok: ok && complete, complete, depth, usesB };
      }

      /* ---------------------------------------------------------- layout: canvas + panel */
      const row = h('div.dl-row');
      const cvWrap = h('div.dl-cv');
      const side = h('div.dl-side.l2-panel');
      row.append(cvWrap, side);
      root.appendChild(row);
      const c = DL.canvas(ctx, cvWrap, (w) => (w < 420 ? 360 : 372));
      const g = c.g;

      // wiring editor
      const netBox = h('div.l2-net');
      const outSel = h('select', { 'aria-label': 'Source of output Y' });
      const selects = [];
      const verdict = h('div.l2-verdict');
      const ttHost = h('div');
      side.appendChild(h('div.dl-card', h('h4', 'Wiring'), netBox, h('div.l2-out', h('span', h('b', 'Output Y'), ' comes from'), outSel)));
      side.appendChild(h('div.dl-card', h('h4', 'Wire-level truth table'), ttHost, verdict));
      const btns = h('div.l2-btns');
      btns.append(EL.ui.button('Clear', () => { api.set({ clear: true }); }, 'small'), EL.ui.button('Show a solution', () => { api.set({ solution: true }); }, 'small'));
      side.appendChild(btns);

      function sourceOptions(i) {
        const o = [['', '—'], ['A', 'A'], ['B', 'B']];
        for (let k = 0; k < i; k++) o.push(['G' + (k + 1), 'G' + (k + 1)]);
        return o;
      }
      function fillSelect(sel, opts, val) {
        sel.innerHTML = '';
        opts.forEach(([v, l]) => {
          const op = h('option', { value: v }, l);
          if (v === val) op.selected = true;
          sel.appendChild(op);
        });
      }
      function buildEditor() {
        netBox.innerHTML = '';
        selects.length = 0;
        netBox.append(h('span.hdr', 'Gate'), h('span.hdr', 'Input 1'), h('span.hdr', 'Input 2'));
        const used = cone();
        for (let i = 0; i < NG; i++) {
          const name = h('span.gname' + (used.has('G' + (i + 1)) ? '' : '.dim'), 'G' + (i + 1));
          const pair = [0, 1].map((p) => {
            const sel = h('select', { 'aria-label': 'Input ' + (p + 1) + ' of gate G' + (i + 1) });
            fillSelect(sel, sourceOptions(i), net[i][p]);
            sel.addEventListener('change', () => {
              net[i][p] = sel.value;
              // a gate input may not come from a later gate; nothing else to repair
              changed(true);
            });
            return sel;
          });
          selects.push(pair);
          netBox.append(name, pair[0], pair[1]);
        }
        const yo = [['', '—'], ['A', 'A'], ['B', 'B']].concat(Array.from({ length: NG }, (_, k) => ['G' + (k + 1), 'G' + (k + 1)]));
        fillSelect(outSel, yo, out);
      }
      outSel.addEventListener('change', () => {
        out = outSel.value;
        changed(true);
      });

      function buildTable(an) {
        const used = Array.from(an.used).sort((p, q) => Number(p.slice(1)) - Number(q.slice(1)));
        const tb = h('table.dl-tt.l2-tt' + (used.length >= 4 ? '.many' : '')); // 9 or 10 columns: closer together, to fit the card
        const tgt = target === 'NOT' ? 'Ā' : target;
        tb.appendChild(h('thead', h('tr', h('th', 'A'), h('th', 'B'), used.map((s, k) => h('th' + (k === 0 ? '.sep' : ''), s)), h('th.y', 'Y'), h('th', tgt), h('th', ''))));
        const body = h('tbody');
        an.rows.forEach((r, i) => {
          const tr = h('tr.row' + (r.a === A && r.b === B ? '.on' : ''), { tabindex: '0', 'aria-label': 'A ' + r.a + ', B ' + r.b + ', Y ' + (r.y == null ? 'unknown' : r.y) });
          const fmt = (x) => (x == null ? '?' : String(x));
          tr.append(h('td', String(r.a)), h('td', String(r.b)));
          used.forEach((s, k) => tr.appendChild(h('td.g' + (k === 0 ? '.sep' : ''), fmt(r.v[s]))));
          tr.append(h('td.y' + (r.y ? '.y1' : ''), fmt(r.y)), h('td', String(r.want)), h('td.' + (r.y === r.want ? 'ok' : 'no'), r.y === r.want ? '✓' : '✗'));
          const pick = () => {
            A = r.a;
            B = r.b;
            changed(false);
          };
          tr.addEventListener('click', pick);
          tr.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pick();
            }
          });
          body.appendChild(tr);
        });
        tb.appendChild(body);
        ttHost.innerHTML = '';
        ttHost.appendChild(tb);
        const n = an.used.size;
        const min = MIN[mode][target];
        verdict.className = 'l2-verdict ' + (an.ok ? 'ok' : 'no');
        if (!out) verdict.textContent = 'Choose which gate drives the output Y.';
        else if (!an.complete) verdict.textContent = 'Some gate on the way to Y has an unconnected input.';
        else if (an.ok) verdict.textContent = '✓ Correct with ' + n + ' ' + mode + ' gate' + (n === 1 ? '' : 's') + (n === min ? ' — the minimum!' : ' (it can be done with ' + min + ')');
        else verdict.textContent = '✗ ' + an.rows.filter((r) => r.y !== r.want).length + ' of 4 rows differ from ' + target + '.';
      }

      /* ---------------------------------------------------------- drawing */
      const GW = 58, GH = 38;
      function draw() {
        const t = ctx.theme();
        c.clear();
        hits = [];
        const an = analyse();
        const lv = levels();
        const W = c.W, H = c.H;
        const nar = W < 420;
        const v = evalNet(A, B);
        const drawn = [];
        for (let i = 0; i < NG; i++) {
          const s = 'G' + (i + 1);
          const refd = out === s || net.some((p) => p.includes(s));
          if (net[i][0] || net[i][1] || refd) drawn.push(i);
        }
        const nCols = Math.max(1, ...drawn.map((i) => lv['G' + (i + 1)]));
        const railA = nar ? 26 : 34, railB = railA + (nar ? 24 : 30);
        const top = 56;
        const bh = (H - top - 14) / NG;
        const left = railB + 30;
        const right = nar ? 46 : 70;
        const colW = Math.min(170, (W - left - right) / nCols);
        const gw = Math.min(GW, colW * 0.52), gh = Math.min(GH, bh * 0.7);
        const colX = (cIdx) => left + (cIdx - 1) * colW + (colW - gw) * 0.62;
        const bandY = (i) => top + i * bh + bh / 2;
        const pos = {};
        drawn.forEach((i) => {
          const s = 'G' + (i + 1);
          const x = colX(lv[s]);
          const y = bandY(i) - gh / 2;
          pos[s] = { x, y, pins: K.pins(mode, x, y, gw, gh, 2) };
        });
        // rails
        const railTop = 40, railBot = H - 10;
        [[railA, 'A', A], [railB, 'B', B]].forEach(([x, name, val]) => {
          D.wire(g, [[x, railTop], [x, railBot]], { color: K.lc(val), width: val ? 3 : 2 });
        });
        // wires
        const chanUse = {};
        const lvl = (s) => (s === 'A' || s === 'B' ? 0 : lv[s]);
        const srcPt = (s, y) => (s === 'A' ? [railA, y] : s === 'B' ? [railB, y] : pos[s].pins.out);
        const fanout = {};
        drawn.forEach((i) => net[i].forEach((s) => s && s !== 'A' && s !== 'B' && (fanout[s] = (fanout[s] || 0) + 1)));
        if (out && out !== 'A' && out !== 'B') fanout[out] = (fanout[out] || 0) + 1;
        const dots = [];
        drawn.forEach((i) => {
          const s = 'G' + (i + 1);
          const P = pos[s];
          const same = net[i][0] && net[i][0] === net[i][1];
          let chan = null;
          net[i].forEach((src, p) => {
            const [px, py] = P.pins.ins[p];
            if (!src) {
              D.wire(g, [[px - 16, py], [px, py]], { color: t.warn, width: 2, dash: [3, 3] });
              D.label(g, '?', px - 22, py, { align: 'center', size: 12, bold: true, color: t.warn });
              return;
            }
            const val = v[src];
            const col = K.lc(val);
            const wdt = val ? 3 : 2.2;
            if (src === 'A' || src === 'B') {
              const sx = src === 'A' ? railA : railB;
              D.wire(g, [[sx, py], [px, py]], { color: col, width: wdt });
              dots.push([sx, py, val]);
              return;
            }
            const [ox, oy] = srcPt(src);
            if (Math.abs(oy - py) < 0.5 && lvl(src) === lv[s] - 1 && !same) {
              D.wire(g, [[ox, oy], [px, py]], { color: col, width: wdt });
              return;
            }
            if (chan == null || !same) {
              const key = lv[s];
              chanUse[key] = (chanUse[key] || 0) + 1;
              chan = colX(lv[s]) - 12 - (chanUse[key] - 1) * 7;
            }
            D.wire(g, [[ox, oy], [chan, oy], [chan, py], [px, py]], { color: col, width: wdt });
            if (fanout[src] > 1) dots.push([chan, oy, val]);
            if (same && p === 1) dots.push([chan, P.pins.ins[0][1], val]);
          });
        });
        // output
        const ox2 = W - (nar ? 22 : 34);
        let yOut = null;
        if (out) {
          const val = v[out];
          const col = K.lc(val);
          if (out === 'A' || out === 'B') {
            yOut = bandY(0);
            const sx = out === 'A' ? railA : railB;
            D.wire(g, [[sx, yOut], [ox2 - 12, yOut]], { color: col, width: val ? 3 : 2.2 });
            dots.push([sx, yOut, val]);
          } else if (pos[out]) {
            const [px, py] = pos[out].pins.out;
            yOut = py;
            D.wire(g, [[px, py], [ox2 - 12, py]], { color: col, width: val ? 3 : 2.2 });
          }
        }
        dots.forEach(([x, y, val]) => D.dot(g, x, y, 3.6, K.lc(val)));
        // gates
        drawn.forEach((i) => {
          const s = 'G' + (i + 1);
          const P = pos[s];
          const live = an.used.has(s);
          K.gate(g, mode, P.x, P.y, gw, gh, { inputs: 2, dim: !live, active: live && an.ok });
          D.label(g, s, P.x + gw * 0.4, P.y - 9, { align: 'center', size: 11, bold: true, color: live ? t.ink : t.muted });
          const val = v[s];
          D.label(g, val == null ? '?' : String(val), P.pins.out[0] + 5, P.pins.out[1] - 10, { size: 11.5, bold: true, mono: true, color: val ? t.high : t.muted });
        });
        // input pads
        [[railA, 'A', A], [railB, 'B', B]].forEach(([x, name, val]) => {
          K.pad(g, x, 24, name, val, { side: 'above', size: 22, labelSize: 12 });
          hits.push({ x: x - 16, y: 0, w: 32, h: 40, name });
        });
        // output pad
        if (yOut != null) {
          const yv = v[out];
          K.pad(g, ox2, yOut, '', yv);
          D.label(g, 'Y', ox2, yOut - 22, { align: 'center', size: 13, bold: true, color: t.ink });
        } else {
          D.label(g, 'Y: choose its source', W - 10, H - 18, { align: 'right', size: 11.5, color: t.warn });
        }
        if (!drawn.length) {
          D.label(g, 'Pick the inputs of G1 in the wiring panel to start.', (left + W) / 2 - 10, H / 2, { align: 'center', size: 13, color: t.muted });
        }
        // header
        D.label(g, mode + ' gates only · target ' + target, W - 10, 14, { align: 'right', size: 11.5, bold: true, color: t.muted });
        return an;
      }

      const say = K.narrator(ctx);
      const loop = ctx.loop(() => {
        const an = draw();
        const n = an.used.size;
        let md;
        if (!out || !an.complete) md = 'Build **' + target + '** from **' + mode + '** gates only. Tip: a ' + mode + ' with both inputs tied together is an inverter: ' + (mode === 'NAND' ? '$\\overline{A \\cdot A} = \\overline{A}$' : '$\\overline{A + A} = \\overline{A}$') + '.';
        else if (an.ok) md = '**It works.** Y matches ' + target + ' in all four rows, using ' + n + ' ' + mode + ' gate' + (n === 1 ? '' : 's') + ' and **' + an.depth + '** gate delay' + (an.depth === 1 ? '' : 's') + ' from input to output (the longest path). ' + (n > MIN[mode][target] ? 'Can you remove a gate?' : '');
        else md = 'Not yet: compare the Y column with the target column. Follow the wire values in the drawing to find the first gate that does something you did not expect.';
        say(md);
        roN.set(String(n));
        roD.set(an.depth ? String(an.depth) : '—');
        roOk.set(an.ok ? 'correct' : an.complete ? 'not yet' : 'incomplete');
        buildTable(an);
        ctx.emit(api.state());
      }, { autoplay: false });

      function changed(rebuild) {
        if (rebuild) buildEditor();
        loop.redraw();
      }

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = L2.hit(hits, p);
        if (!hit) return;
        if (hit.name === 'A') A ^= 1;
        if (hit.name === 'B') B ^= 1;
        loop.redraw();
      });
      L2.hover(c, () => hits);

      /* ---------- controls */
      const roN = ctx.readout('Gates used');
      const roD = ctx.readout('Gate delays (levels)');
      const roOk = ctx.readout('Check', { color: 'var(--good)' });
      const modeSeg = ctx.segmented({ label: 'Gate type', options: [['NAND', 'NAND'], ['NOR', 'NOR']], value: mode, onChange: (m) => api.set({ mode: m }) });
      const tSel = ctx.select({ label: 'Target', options: targetsFor(mode).map((k) => [k, TARGETS[k].label]), value: target, onChange: (v) => api.set({ target: v }) });
      function syncTargets() {
        fillSelect(tSel.input, targetsFor(mode).map((k) => [k, TARGETS[k].label]), target);
      }

      const api = {
        state: () => {
          const an = analyse();
          const yrows = an.rows.map((r) => (r.y == null ? '?' : r.y)).join('');
          return { mode, target, used: an.used.size, gates: an.used.size, levels: an.depth, correct: an.ok, complete: an.complete, rows: yrows, minimum: MIN[mode][target], A, B, Y: out ? evalNet(A, B)[out] : null };
        },
        set: (p) => {
          if (p.mode && p.mode !== mode) {
            mode = p.mode === 'NOR' ? 'NOR' : 'NAND';
            modeSeg.set(mode);
            if (!targetsFor(mode).includes(target)) target = mode === 'NAND' ? 'NOR' : 'NAND';
            syncTargets();
          }
          if (p.target && targetsFor(mode).includes(p.target)) {
            target = p.target;
            tSel.input.value = target;
          }
          if (p.clear) {
            net = Array.from({ length: NG }, () => ['', '']);
            out = '';
          }
          if (p.solution) {
            const [gs, o] = SOL[mode][target];
            net = Array.from({ length: NG }, (_, i) => (gs[i] ? gs[i].slice() : ['', '']));
            out = o;
          }
          if (p.net) {
            net = Array.from({ length: NG }, (_, i) => (p.net[i] ? p.net[i].slice() : ['', '']));
            out = p.out || '';
          }
          if (p.A != null) A = p.A ? 1 : 0;
          if (p.B != null) B = p.B ? 1 : 0;
          changed(true);
        },
        destroy: () => {},
      };
      if (params.solved) {
        const [gs, o] = SOL[mode][target];
        net = Array.from({ length: NG }, (_, i) => (gs[i] ? gs[i].slice() : ['', '']));
        out = o;
      }
      buildEditor();
      return api;
    },
  });
})();
