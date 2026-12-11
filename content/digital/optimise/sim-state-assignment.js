/* Sim: state-assignment-explorer (interactive) — the same five-state machine encoded in
 * different ways (binary, Gray, one-hot or codes you choose). For each encoding the sim derives the
 * minimal next-state and output equations (unused codes are don't-cares) and counts the cost:
 * flip-flops, AND and OR gates, literals. A search tries all 6720 three-bit assignments.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const DL = EL.dlogic;
  const O = EL.optKit;
  const { h } = EL.util;

  const MA = O.ASSIGN;
  const NAMES = { binary: 'Binary', gray: 'Gray', onehot: 'One-hot', custom: 'Custom' };
  const bits = (n, w) => (n >>> 0).toString(2).padStart(w, '0');

  EL.sim('state-assignment-explorer', {
    title: 'State assignment explorer',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'state-machines',
    autoplay: false,
    description: 'Encode one five-state machine in binary, Gray, one-hot or your own codes and compare the next-state equations and their cost: flip-flops, gates and literals. A search tries every possible three-bit assignment.',
    howto:
      '* The machine outputs $z = 1$ when the last two inputs $w$ were equal (it is the minimised equal-pair detector).\n' +
      '* Choose an **encoding**. The equations are minimal sums of products for D flip-flops; codes that no state uses are treated as don’t-cares.\n' +
      '* With **Custom**, pick a 3-bit code for each state (all different). Try to beat binary: give states that behave alike codes that differ in one bit.\n' +
      '* **Search all** tries all 6720 assignments of distinct 3-bit codes and reports the cheapest.',
    defaults: { encoding: 'binary' },
    create(root, params, ctx) {
      O.css();
      let enc = NAMES[params.encoding] ? params.encoding : 'binary';
      let custom = Object.assign({}, O.ENCODINGS.binary, params.codes || {});
      let best = null;

      const costOf = (e) => (e === 'onehot' ? O.oneHot(MA) : O.assignCost(e === 'custom' ? custom : O.ENCODINGS[e], MA));
      const codeText = (e, s) => {
        if (e === 'onehot') return bits(1 << (MA.states.length - 1 - MA.states.indexOf(s)), MA.states.length);
        const c = e === 'custom' ? custom : e === 'best' ? best.code : O.ENCODINGS[e];
        return bits(c[s], 3);
      };

      /* ---------------------------------------------------------- layout */
      const row = h('div.op-row');
      const cvWrap = h('div.op-cv');
      const side = h('div.op-side');
      row.append(cvWrap, side);
      root.appendChild(row);
      const codesCard = h('div.op-card');
      const eqCard = h('div.op-card');
      const costCard = h('div.op-card');
      side.append(codesCard, eqCard, costCard);
      const selects = {};
      const grid = h('div.op-codes');
      MA.states.forEach((s) => {
        const sel = h('select', { 'aria-label': 'Code of state ' + s });
        for (let v = 0; v < 8; v++) sel.appendChild(h('option', { value: v }, bits(v, 3)));
        sel.value = custom[s];
        sel.addEventListener('change', () => {
          custom[s] = Number(sel.value);
          enc = 'custom';
          encSeg.set('custom');
          update();
        });
        selects[s] = sel;
        grid.appendChild(h('label', s, sel));
      });
      const searchBtn = EL.ui.button('Search all assignments', () => runSearch(), 'small');
      const useBtn = EL.ui.button('Use the best', () => {
        if (!best) return;
        custom = Object.assign({}, best.code);
        enc = 'custom';
        encSeg.set('custom');
        update();
      }, 'small');
      const searchMsg = h('p.op-small');
      codesCard.append(h('h4', 'Custom codes ', h('span', { style: 'text-transform:none' }, '(y₂y₁y₀)')), grid, h('div.op-btns', { style: 'margin-top:8px' }, searchBtn, useBtn), searchMsg);

      // narrow canvases stack the diagram vertically so the labels keep apart
      const POS_N = { A: [0.5, 0], B: [0, 0.42], C: [1, 0.42], D: [0, 1], E: [1, 1] };
      const BEND = { 'D>C': 0.12, 'E>B': -0.12 };
      const geom = (W) => (W < 520 ? { dH: 300, bH: 150, narrow: true } : { dH: Math.max(210, Math.min(270, W * 0.5)), bH: 150 });
      const c = DL.canvas(ctx, cvWrap, (W) => {
        const G = geom(W);
        return G.dH + G.bH + 18;
      });
      const g = c.g;

      function runSearch() {
        searchMsg.textContent = 'Searching…';
        setTimeout(() => {
          best = O.bestAssignment(MA);
          searchMsg.innerHTML = EL.inline('Tried **' + best.count + '** assignments. Cheapest: **' + best.cost.literals + ' literals**, ' + best.cost.gates + ' gates with ' + MA.states.map((s) => s + ' = ' + bits(best.code[s], 3)).join(', ') + '.');
          update();
        }, 20);
      }

      /* ---------------------------------------------------------- side panel */
      function renderEq(cost) {
        eqCard.innerHTML = '';
        eqCard.append(h('h4', NAMES[enc] + ' — equations'));
        if (!cost.valid) {
          eqCard.append(h('div.op-msg.no', 'Two states have the same code. Every state needs its own code.'));
          return;
        }
        const md = cost.eqs.map((e) => '$' + e.name + ' = ' + e.tex + '$').join('\n\n');
        eqCard.append(h('div.op-eq', { html: EL.md(md) }));
        if (enc === 'onehot') eqCard.append(h('p.op-small', { html: EL.inline('Written by inspection: $Y_X$ is the OR of (previous state · input) over every arrow into $X$. Only one flip-flop is 1 at a time.') }));
      }
      function renderCosts(cur) {
        const list = ['binary', 'gray', 'onehot', 'custom'].map((e) => [e, NAMES[e], e === enc ? cur : costOf(e)]);
        if (best) list.push(['best', 'Best found', best.cost]);
        const min = Math.min(...list.filter((x) => x[2].valid).map((x) => x[2].literals));
        const tb = h('tbody', ...list.map(([e, name, k]) => h('tr' + (e === enc ? '.on' : ''), h('td', name), h('td', k.valid ? String(k.ff) : '—'), h('td', k.valid ? String(k.ands) : '—'), h('td', k.valid ? String(k.ors) : '—'), h('td' + (k.valid && k.literals === min ? '.best' : ''), k.valid ? String(k.literals) : '—'))));
        costCard.innerHTML = '';
        costCard.append(h('h4', 'Cost of each encoding'), h('table.op-tab', h('thead', h('tr', h('th', 'encoding'), h('th', 'FFs'), h('th', 'AND'), h('th', 'OR'), h('th', 'literals'))), tb), h('p.op-small', 'AND = distinct product terms with two or more literals; complemented inputs are assumed to be available.'));
      }

      /* ---------------------------------------------------------- drawing */
      function draw(cost) {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const G = geom(W);
        // state diagram with codes
        const R = 24;
        const mx = R + 46;
        const my = R + 26;
        const pos = G.narrow ? POS_N : MA.pos;
        const P = (s) => [mx + pos[s][0] * (W - 2 * mx), my + pos[s][1] * (G.dH - 2 * my)];
        const bub = {};
        MA.states.forEach((s) => {
          const [x, y] = P(s);
          bub[s] = { x, y, r: R };
        });
        const centre = [W / 2, G.dH / 2];
        const edges = {};
        MA.states.forEach((a) => MA.next[a].forEach((b, w) => {
          const k = a + '>' + b;
          (edges[k] = edges[k] || { a, b, l: [] }).l.push(String(w));
        }));
        Object.values(edges).forEach((e) => {
          const A = bub[e.a];
          const B = bub[e.b];
          if (e.a === e.b) {
            D.transition(g, A, A, { label: e.l.join(','), loop: Math.atan2(A.y - centre[1], A.x - centre[0]), size: 11 });
            return;
          }
          D.transition(g, A, B, { label: e.l.join(','), bend: edges[e.b + '>' + e.a] ? 0.16 : BEND[e.a + '>' + e.b] || 0, size: 11 });
        });
        MA.states.forEach((s) => {
          const code = cost.valid ? codeText(enc, s) : '???';
          const dup = cost.valid ? false : enc === 'custom' && MA.states.some((q) => q !== s && custom[q] === custom[s]);
          D.state(g, bub[s].x, bub[s].y, { r: R, label: s, sub: code, double: !!MA.out[s], initial: s === 'A' ? Math.PI : false, color: dup ? t.bad : t.ink, size: 13 });
        });
        if (G.narrow) D.label(g, 'z = 1 in the double circles', W - 8, 12, { align: 'right', size: 11, color: t.muted });
        else D.label(g, 'z = 1 in the double circles', W - 8, G.dH - 4, { align: 'right', size: 11, color: t.muted });
        // bar chart: literals per encoding
        const list = ['binary', 'gray', 'onehot', 'custom'].map((e) => [e, NAMES[e], e === enc ? cost : costOf(e)]);
        if (best) list.push(['best', 'best', best.cost]);
        const y0 = G.dH + 22;
        const bh = (G.bH - 26) / list.length;
        const lw = 70;
        const maxL = Math.max(26, ...list.map((x) => (x[2].valid ? x[2].literals : 0)));
        D.label(g, 'Literals in the next-state and output logic', 8, y0 - 8, { size: 11.5, bold: true, color: t.muted });
        list.forEach(([e, name, k], i) => {
          const yy = y0 + i * bh;
          const on = e === enc;
          D.label(g, name, lw - 6, yy + bh / 2, { align: 'right', size: 12, bold: on, color: on ? t.accent : t.ink });
          if (!k.valid) {
            D.label(g, 'codes not distinct', lw + 4, yy + bh / 2, { size: 11.5, color: t.bad });
            return;
          }
          const bw = ((W - lw - 70) * k.literals) / maxL;
          g.save();
          g.fillStyle = on ? t.accent : O.rgba(t.digital, t.dark ? 0.55 : 0.4);
          D.roundRect(g, lw, yy + 3, Math.max(2, bw), bh - 6, 4);
          g.fill();
          g.restore();
          D.label(g, k.literals + (k.ff !== 3 ? '  (' + k.ff + ' FFs)' : ''), lw + bw + 6, yy + bh / 2, { size: 12, bold: true, mono: true, color: on ? t.accent : t.ink });
        });
      }

      /* ---------------------------------------------------------- controls */
      const encSeg = ctx.segmented({ label: 'Encoding', options: [['binary', 'Binary'], ['gray', 'Gray'], ['onehot', 'One-hot'], ['custom', 'Custom']], value: enc, onChange: (v) => { enc = v; update(); } });
      const roF = ctx.readout('Flip-flops');
      const roG = ctx.readout('Gates (AND + OR)');
      const roL = ctx.readout('Literals', { color: 'var(--accent)' });
      let cur = null;
      const loop = ctx.loop(() => draw(cur || costOf(enc)), { autoplay: false });
      function update() {
        cur = costOf(enc);
        MA.states.forEach((s) => {
          selects[s].value = custom[s];
          selects[s].classList.toggle('dup', MA.states.some((q) => q !== s && custom[q] === custom[s]));
        });
        renderEq(cur);
        renderCosts(cur);
        useBtn.disabled = !best;
        roF.set(cur.valid ? String(cur.ff) : '—');
        roG.set(cur.valid ? cur.ands + ' + ' + cur.ors + ' = ' + cur.gates : '—');
        roL.set(cur.valid ? String(cur.literals) : '—');
        loop.redraw();
        ctx.emit(api.state());
      }
      const api = {
        state() {
          const k = cur || costOf(enc);
          return {
            encoding: enc,
            valid: !!k.valid,
            ff: k.valid ? k.ff : null,
            ands: k.valid ? k.ands : null,
            ors: k.valid ? k.ors : null,
            gates: k.valid ? k.gates : null,
            literals: k.valid ? k.literals : null,
            codes: MA.states.map((s) => s + '=' + bits(custom[s], 3)).join(','),
            searched: !!best,
            best: best ? best.cost.literals : null,
          };
        },
        set(p) {
          if (p.codes) Object.keys(p.codes).forEach((s) => MA.states.includes(s) && (custom[s] = Number(p.codes[s]) & 7));
          if (p.encoding && NAMES[p.encoding]) {
            enc = p.encoding;
            encSeg.set(enc);
          }
          if (p.search && !best) best = O.bestAssignment(MA);
          update();
        },
        destroy() {},
      };
      setTimeout(update, 0);
      return api;
    },
  });
})();
