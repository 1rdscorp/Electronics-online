/* Sim: factoring-explorer (interactive) — the same function built as a flat sum of products, a
 * factored multilevel circuit or a decomposition. A fan-in limit turns wide gates into trees.
 * A table compares every form: gates, literals, gate inputs, the widest gate, levels and delay
 * (simple model: a gate takes 0.4 ns + 0.3 ns per input, a NOT 0.5 ns, an XOR 1.6 ns).
 * The critical (slowest) path is drawn in the accent colour.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const O = EL.optKit;
  const DL = EL.dlogic;
  const { h } = EL.util;

  const PRESETS = O.FACTOR_PRESETS;
  const LIMITS = [['0', 'none'], ['2', '2'], ['3', '3'], ['4', '4']];

  EL.sim('factoring-explorer', {
    title: 'Factoring explorer',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic',
    autoplay: false,
    description: 'One function, several circuits: flat sum of products, factored, decomposed. Compare gates, literals, levels and delay, and see what a fan-in limit does to wide gates.',
    howto:
      '* Pick a **function**, then switch between its **forms**. Every form computes exactly the same truth table.\n' +
      '* The table counts **gates**, **literals** (input connections from the variables), **gate inputs** (all pins), the **widest gate**, the number of **levels** and the **delay** of the slowest path, drawn in colour.\n' +
      '* **Fan-in limit**: real gates and LUTs have a limited number of inputs. A wider gate becomes a tree of smaller ones — more gates and more levels.\n' +
      '* Delay model: a gate takes 0.4 ns + 0.3 ns per input (NOT 0.5 ns, XOR 1.6 ns). Complemented inputs are free.',
    defaults: { preset: 'shared', form: 'flat', fanin: 0 },
    create(root, params, ctx) {
      O.css();
      let preset = PRESETS[params.preset] ? params.preset : 'shared';
      let form = params.form || PRESETS[preset].forms[0].id;
      if (!PRESETS[preset].forms.some((f) => f.id === form)) form = PRESETS[preset].forms[0].id;
      let fanin = [0, 2, 3, 4].includes(Number(params.fanin)) ? Number(params.fanin) : 0;

      const P = () => PRESETS[preset];
      const F = () => P().forms.find((f) => f.id === form);
      const outName = () => P().outName || (preset === 'parity' ? 'P' : 'F');
      const netOf = (f) => O.limitFanIn(f.net, fanin, { chain: !!f.chain });
      const metrics = (f) => O.netMetrics(netOf(f));

      /* ---------------------------------------------------------- layout */
      const row = h('div.op-row');
      const cvWrap = h('div.op-cv');
      const side = h('div.op-side');
      row.append(cvWrap, side);
      root.appendChild(row);
      const exprCard = h('div.op-card');
      const tabCard = h('div.op-card');
      side.append(exprCard, tabCard);

      let Lo = null;
      let net = null;
      function relayout() {
        net = netOf(F());
        Lo = O.layoutNet(net, { colW: 104, stubW: 40, gateW: 44, pinGap: 15, vGap: 14 });
      }
      relayout();
      const MAXH = 560;
      const scaleFor = (W) => Math.min(1.15, (W - 16) / Lo.W, (MAXH - 52) / Lo.H);
      const c = DL.canvas(ctx, cvWrap, (W) => Math.max(170, Lo.H * scaleFor(W) + 52));
      const g = c.g;

      /** Gates and wires of the slowest path from an input to the output. */
      function criticalPath() {
        const arr = {};
        const t = (x) => {
          if (!O.isGate(net, x)) return 0;
          if (arr[x] != null) return arr[x];
          const G = net.gates[x];
          return (arr[x] = O.gateDelay(G.type, G.ins.length) + Math.max(...G.ins.map(t)));
        };
        t(net.out);
        const gates = new Set();
        const wires = new Set();
        let x = net.out;
        let stub = null;
        for (let guard = 0; guard < 64 && O.isGate(net, x); guard++) {
          gates.add(x);
          const G = net.gates[x];
          let best = null;
          let bt = -1;
          G.ins.forEach((y, pin) => {
            const ty = t(y);
            if (ty > bt) {
              bt = ty;
              best = [y, pin];
            }
          });
          if (O.isGate(net, best[0])) wires.add(best[0] + '>' + x + ':' + best[1]);
          else stub = x + ':' + best[1];
          x = best[0];
        }
        return { gates, wires, stub, delay: t(net.out) };
      }

      /* ---------------------------------------------------------- drawing */
      function draw() {
        const tt = ctx.theme();
        c.clear();
        const W = c.W;
        const s = scaleFor(W);
        const ox = Math.max(6, (W - Lo.W * s) / 2);
        const oy = 30;
        const X = (x) => ox + x * s;
        const Y = (y) => oy + y * s;
        const cp = criticalPath();
        const m = metrics(F());
        D.label(g, F().name + (fanin ? ' — at most ' + fanin + ' inputs per gate' : ''), 8, 12, { size: 12.5, bold: true, color: tt.ink });
        D.label(g, 'slowest path ' + m.delay.toFixed(1) + ' ns', W - 8, 12, { align: 'right', size: 12, bold: true, color: tt.accent });
        // wires
        Lo.wires.forEach((w) => {
          const hot = cp.wires.has(w.from + '>' + w.to + ':' + w.pin);
          D.wire(g, w.pts.map(([x, y]) => [X(x), Y(y)]), { color: hot ? tt.accent : tt.ink, width: hot ? 2.6 : 1.6 });
        });
        Lo.stubs.forEach((st) => {
          const hot = cp.stub === st.gate + ':' + st.pin;
          D.wire(g, [[X(st.x + 12), Y(st.y)], [X(st.x2), Y(st.y)]], { color: hot ? tt.accent : tt.ink, width: hot ? 2.6 : 1.6 });
          K.lbl(g, (st.neg ? '~' : '') + st.label, X(st.x + 9), Y(st.y), { align: 'right', size: Math.max(10, 12 * s), bold: true, mono: true, color: hot ? tt.accent : tt.ink });
        });
        Lo.gates.forEach((G) => {
          const hot = cp.gates.has(G.id);
          g.save();
          if (hot) {
            g.shadowColor = tt.accent;
            g.shadowBlur = 8;
          }
          D.gate(g, G.type, X(G.x), Y(G.y), G.w * s, G.h * s, { inputs: G.n, color: hot ? tt.accent : tt.ink, fill: hot ? O.rgba(tt.accent, tt.dark ? 0.18 : 0.08) : tt.panel });
          g.restore();
          if (G.tag) D.label(g, G.tag, X(G.x + G.w * 0.4), Y(G.y) - 7, { align: 'center', size: Math.max(10, 12 * s), bold: true, color: tt.good });
        });
        const [qx, qy] = Lo.out;
        D.wire(g, [[X(qx), Y(qy)], [X(qx + 20), Y(qy)]], { color: tt.accent, width: 2.6 });
        D.label(g, outName(), X(qx + 24), Y(qy), { size: 13, bold: true, color: tt.ink });
      }

      /* ---------------------------------------------------------- side panel */
      function renderSide() {
        exprCard.innerHTML = '';
        exprCard.append(h('h4', P().name), h('div.op-eq', { html: EL.md('$' + F().tex.replace(/^F =/, outName() + ' =') + '$') }));
        if (preset === 'wide') exprCard.append(h('p.op-small', 'One 8-input AND gate when there is no limit. With a limit it becomes a tree (balanced) or a chain (each gate adds one more input).'));
        if (preset === 'mux' && form === 'decomposed') exprCard.append(h('p.op-small', { html: EL.inline('$g$ depends on only three variables, and $F$ on $g$, $D$, $E$: two small blocks, each fits a 3-input LUT.') }));
        const ok = P().forms.every((f) => O.sameFunction(f.net, P().forms[0].net));
        exprCard.append(h('div.op-msg' + (ok ? '.ok' : '.no'), { style: 'margin-top:8px' }, ok ? 'All forms have the same truth table ✓' : 'Forms differ!'));
        const rows = P().forms.map((f) => [f, metrics(f)]);
        const minOf = (k) => Math.min(...rows.map(([, mm]) => mm[k]));
        const cell = (mm, k, txt) => h('td' + (rows.length > 1 && mm[k] === minOf(k) ? '.best' : ''), txt != null ? txt : String(mm[k]));
        const tb = h('tbody', ...rows.map(([f, mm]) => h('tr' + (f.id === form ? '.on' : ''), h('td', f.name), cell(mm, 'gates'), cell(mm, 'literals'), cell(mm, 'inputs'), cell(mm, 'maxFanIn'), cell(mm, 'levels'), cell(mm, 'delay', mm.delay.toFixed(1)))));
        tabCard.innerHTML = '';
        tabCard.append(
          h('h4', 'Cost and speed' + (fanin ? ' (fan-in ≤ ' + fanin + ')' : '')),
          h('div', { style: 'overflow-x:auto' }, h('table.op-tab.op-tab-c', h('thead', h('tr', h('th', 'form'), h('th', 'gates'), h('th', 'literals'), h('th', 'inputs'), h('th', 'widest'), h('th', 'levels'), h('th', 'ns'))), tb)),
          h('p.op-small', 'Green = best in its column. Literals and gate inputs measure area; levels and ns measure speed.')
        );
      }

      /* ---------------------------------------------------------- controls */
      const presetSel = ctx.select({
        label: 'Function',
        options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].name]),
        value: preset,
        onChange: (v) => {
          preset = v;
          form = P().forms[0].id;
          buildFormSeg();
          update();
        },
      });
      let formSeg = null;
      const formGroup = ctx.group();
      function buildFormSeg() {
        formGroup.innerHTML = '';
        formSeg = EL.ui.segmented({ label: 'Form', options: P().forms.map((f) => [f.id, f.name]), value: form, onChange: (v) => { form = v; update(); } });
        formGroup.appendChild(formSeg);
      }
      buildFormSeg();
      const limSeg = ctx.segmented({ label: 'Fan-in limit', options: LIMITS, value: String(fanin), onChange: (v) => { fanin = Number(v); update(); } });
      const roG = ctx.readout('Gates');
      const roL = ctx.readout('Literals');
      const roV = ctx.readout('Levels');
      const roD = ctx.readout('Delay', { color: 'var(--accent)' });

      const loop = ctx.loop(() => draw(), { autoplay: false });
      function update() {
        relayout();
        c.refit();
        renderSide();
        const m = metrics(F());
        roG.set(String(m.gates));
        roL.set(String(m.literals));
        roV.set(String(m.levels));
        roD.set(m.delay.toFixed(1) + ' ns');
        loop.redraw();
        ctx.emit(api.state());
      }
      const api = {
        state() {
          const m = metrics(F());
          const forms = {};
          P().forms.forEach((f) => {
            const mm = metrics(f);
            forms[f.id] = { gates: mm.gates, literals: mm.literals, inputs: mm.inputs, maxFanIn: mm.maxFanIn, levels: mm.levels, delay: mm.delay };
          });
          return { preset, form, fanin, gates: m.gates, literals: m.literals, inputs: m.inputs, maxFanIn: m.maxFanIn, levels: m.levels, delay: m.delay, forms };
        },
        set(p) {
          if (p.preset && PRESETS[p.preset] && p.preset !== preset) {
            preset = p.preset;
            form = P().forms[0].id;
            if (presetSel.input) presetSel.input.value = preset;
            buildFormSeg();
          }
          if (p.form && P().forms.some((f) => f.id === p.form)) {
            form = p.form;
            if (formSeg && formSeg.set) formSeg.set(form);
          }
          if (p.fanin != null && [0, 2, 3, 4].includes(Number(p.fanin))) {
            fanin = Number(p.fanin);
            limSeg.set(String(fanin));
          }
          update();
        },
        destroy() {},
      };
      setTimeout(update, 0);
      return api;
    },
  });
})();
