/* Sim: implication-chart (interactive) — state minimization with an implication chart.
 * One cell for every pair of states. A pair whose outputs differ is crossed out at once; every
 * other cell lists the pairs its successors form ("implied pairs"). A cell is crossed out as soon
 * as one of its implied pairs is crossed. Pass after pass, until nothing changes: the cells left
 * standing are equivalent pairs. The learner crosses cells by clicking (only justified crosses are
 * accepted), or lets the sim do one pass at a time.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const DL = EL.dlogic;
  const O = EL.optKit;
  const { h } = EL.util;

  EL.sim('implication-chart', {
    title: 'Implication chart',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'state-machines',
    autoplay: false,
    description: 'Find equivalent states with an implication chart: cross out pairs with different outputs, then — pass by pass — every pair that implies a crossed pair. Click the cells yourself or let the chart do one pass at a time.',
    howto:
      '* Each cell is one pair of states. A cell with a list such as **B–D, D–F** says: *this pair is equivalent only if B, D and D, F are*. A tick (✓) means the cell needs no other pair: for each input the two states go to the same next state, or only to each other, so nothing can separate them.\n' +
      '* **First pass**: click every cell whose two states have **different outputs** to cross it out.\n' +
      '* **Later passes**: click a cell when one of the pairs it lists is already crossed. Tap a cell to see the pairs it depends on outlined.\n' +
      '* **Next pass** does one pass for you; **Finish** does the rest. When no more cells can be crossed, the remaining cells are equivalent pairs.',
    defaults: { preset: 'm7' },
    create(root, params, ctx) {
      O.css();
      let preset = O.MACHINES[params.preset] ? params.preset : 'm7';
      let M;
      let IC;
      let crossed; // key → pass number at which it was crossed
      let autoPasses = 0;
      let sel = null; // selected cell key
      let msg = '';
      let msgOk = true;

      /* ---------------------------------------------------------- layout */
      const row = h('div.op-row');
      const cvWrap = h('div.op-cv');
      const side = h('div.op-side');
      row.append(cvWrap, side);
      root.appendChild(row);
      const tableCard = h('div.op-card');
      const statusCard = h('div.op-card');
      const resultCard = h('div.op-card');
      side.append(statusCard, tableCard, resultCard);

      const geom = (W) => {
        const n = M.states.length - 1;
        const cs = Math.max(42, Math.min(66, (W - 40) / n));
        const x0 = Math.max(32, (W - n * cs) / 2 + 8);
        return { n, cs, x0, y0: 10, H: 10 + n * cs + 34 };
      };
      M = O.MACHINES[preset];
      const c = DL.canvas(ctx, cvWrap, (W) => geom(W).H);
      DL.focusable(c, 'Implication chart. Click a cell to cross out that pair of states.');
      const g = c.g;

      function load(p) {
        preset = O.MACHINES[p] ? p : 'm7';
        M = O.MACHINES[preset];
        IC = O.implication(M);
        crossed = {};
        autoPasses = 0;
        sel = null;
        msg = '';
        renderTable();
        if (c.refit) c.refit();
      }

      /* ---------------------------------------------------------- logic */
      const keys = () => IC.pairs.map(([a, b]) => O.pairKey(a, b));
      const justified = (k) => IC.cell[k].out || IC.cell[k].implied.some((q) => crossed[q] != null);
      const pending = () => keys().filter((k) => crossed[k] == null && justified(k));
      const done = () => pending().length === 0;
      function passNo(k) {
        // the pass a cross belongs to: 0 for an output difference, else 1 + the latest pass of the
        // crossed implied pairs it relies on (the earliest one that justifies it)
        if (IC.cell[k].out) return 0;
        const ps = IC.cell[k].implied.filter((q) => crossed[q] != null).map((q) => crossed[q]);
        return ps.length ? Math.min(...ps) + 1 : 1;
      }
      function cross(k) {
        if (crossed[k] != null) return false;
        if (!justified(k)) return false;
        crossed[k] = passNo(k);
        return true;
      }
      function onePass() {
        // all cells justified by the crosses that exist at the start of the pass
        const now = pending();
        now.forEach((k) => (crossed[k] = passNo(k)));
        if (now.length) autoPasses++;
        return now.length;
      }
      const classes = () => {
        // remaining (uncrossed) pairs → classes
        const S = M.states;
        const parent = {};
        S.forEach((s) => (parent[s] = s));
        const find = (s) => (parent[s] === s ? s : (parent[s] = find(parent[s])));
        keys().forEach((k) => {
          if (crossed[k] != null) return;
          const a = find(k[0]);
          const b = find(k[1]);
          if (a !== b) parent[b < a ? a : b] = b < a ? b : a;
        });
        const groups = {};
        S.forEach((s) => (groups[find(s)] = (groups[find(s)] || []).concat(s)));
        return S.filter((s) => find(s) === s).map((r) => groups[r]);
      };

      /* ---------------------------------------------------------- side panel */
      function renderTable() {
        const cols = M.cols;
        const head = h('tr', h('th', 'state'), ...cols.map((v) => h('th', 'w=' + v)), ...(M.moore ? [h('th', 'z')] : cols.map((v) => h('th', 'z (' + v + ')'))));
        const body = M.states.map((s) => {
          const outs = M.moore ? [M.out[s]] : M.out[s];
          return h('tr', h('td', { style: 'font-weight:700' }, s), ...M.next[s].map((n) => h('td', n)), ...outs.map((v) => h('td', { style: v === '1' ? 'color:var(--good);font-weight:700' : '' }, v)));
        });
        tableCard.innerHTML = '';
        tableCard.append(h('h4', M.name), h('table.op-tab', h('thead', head), h('tbody', ...body)));
      }
      function renderSide() {
        const nX = Object.keys(crossed).length;
        const total = IC.pairs.length;
        const pend = pending();
        const outLeft = pend.filter((k) => IC.cell[k].out).length;
        let task;
        if (outLeft) task = '**First pass:** cross out every pair whose outputs differ (' + outLeft + ' still to go).';
        else if (pend.length) task = '**Next pass:** ' + pend.length + ' cell' + (pend.length === 1 ? ' lists' : 's list') + ' a pair that is already crossed. Find ' + (pend.length === 1 ? 'it' : 'them') + ' and cross ' + (pend.length === 1 ? 'it' : 'them') + ' out.';
        else task = '**Finished.** No cell lists a crossed pair any more, so no further pass can change anything.';
        statusCard.innerHTML = '';
        statusCard.append(h('h4', 'Your task'), h('div', { html: EL.md(task) }), h('p.op-small', nX + ' of ' + total + ' pairs crossed'));
        if (msg) statusCard.append(h('div.op-msg.' + (msgOk ? 'ok' : 'no'), msg));
        resultCard.innerHTML = '';
        if (done()) {
          const cl = classes();
          const eq = keys().filter((k) => crossed[k] == null);
          resultCard.append(
            h('h4', 'Result'),
            h('div', { html: EL.md('Equivalent pairs: ' + (eq.length ? eq.map((k) => '**' + k[0] + ' ≡ ' + k[1] + '**').join(', ') : 'none') + '.\n\nClasses: ' + cl.map((b) => '(' + b.join('') + ')').join('') + ' → **' + cl.length + ' states** instead of ' + M.states.length + '.') })
          );
          resultCard.style.display = '';
        } else resultCard.style.display = 'none';
      }

      /* ---------------------------------------------------------- drawing */
      function cellAt(p) {
        const G = geom(c.W);
        const ci = Math.floor((p.x - G.x0) / G.cs);
        const ri = Math.floor((p.y - G.y0) / G.cs);
        if (ci < 0 || ri < 0 || ci > ri || ri >= G.n) return null;
        return O.pairKey(M.states[ri + 1], M.states[ci]);
      }
      function cellRect(k) {
        const G = geom(c.W);
        const a = M.states.indexOf(k[0]);
        const b = M.states.indexOf(k[1]);
        const r = Math.max(a, b) - 1;
        const col = Math.min(a, b);
        return { x: G.x0 + col * G.cs, y: G.y0 + r * G.cs, s: G.cs };
      }
      function draw() {
        const t = ctx.theme();
        c.clear();
        const G = geom(c.W);
        const S = M.states;
        // labels
        for (let r = 0; r < G.n; r++) D.label(g, S[r + 1], G.x0 - 12, G.y0 + r * G.cs + G.cs / 2, { align: 'center', size: 14, bold: true, mono: true, color: t.ink });
        for (let col = 0; col < G.n; col++) D.label(g, S[col], G.x0 + col * G.cs + G.cs / 2, G.y0 + G.n * G.cs + 14, { align: 'center', size: 14, bold: true, mono: true, color: t.ink });
        const selImp = sel ? IC.cell[sel].implied : [];
        IC.pairs.forEach(([a, b]) => {
          const k = O.pairKey(a, b);
          const R = cellRect(k);
          const cell = IC.cell[k];
          const X = crossed[k];
          const isPend = X == null && justified(k) && !cell.out && hint;
          g.save();
          D.roundRect(g, R.x + 2, R.y + 2, R.s - 4, R.s - 4, 6);
          g.fillStyle = X != null ? O.rgba(t.muted, t.dark ? 0.12 : 0.08) : done() ? O.rgba(t.good, t.dark ? 0.22 : 0.13) : t.panel;
          g.fill();
          g.strokeStyle = k === sel ? t.accent : selImp.includes(k) ? t.warn : t.line;
          g.lineWidth = k === sel || selImp.includes(k) ? 2.4 : 1.2;
          if (selImp.includes(k) && k !== sel) g.setLineDash([5, 3]);
          g.stroke();
          g.restore();
          if (X != null) {
            const col = X === 0 ? t.muted : t.bad;
            g.save();
            g.strokeStyle = col;
            g.lineWidth = 2.6;
            g.lineCap = 'round';
            const m = R.s * 0.26;
            g.beginPath();
            g.moveTo(R.x + m, R.y + m);
            g.lineTo(R.x + R.s - m, R.y + R.s - m);
            g.moveTo(R.x + R.s - m, R.y + m);
            g.lineTo(R.x + m, R.y + R.s - m);
            g.stroke();
            g.restore();
            D.label(g, X === 0 ? 'out' : 'p' + X, R.x + R.s - 6, R.y + R.s - 9, { align: 'right', size: 9.5, bold: true, color: col });
          }
          if (cell.out) {
            if (X == null) D.label(g, 'z ≠', R.x + R.s / 2, R.y + R.s / 2, { align: 'center', size: 11, color: t.muted });
            return;
          }
          const lines = cell.direct ? ['✓'] : cell.implied.map((q) => q[0] + '–' + q[1]);
          const fs = R.s < 50 ? 10.5 : 12;
          lines.forEach((ln, i) => {
            const yy = R.y + R.s / 2 + (i - (lines.length - 1) / 2) * (fs + 3);
            const q = cell.implied[i];
            const qx = q && crossed[q] != null;
            D.label(g, ln, R.x + R.s / 2, yy, { align: 'center', size: cell.direct ? 18 : fs, bold: true, mono: !cell.direct, color: X != null ? t.muted : cell.direct ? t.good : qx ? t.bad : t.ink });
          });
          if (isPend) {
            g.save();
            g.fillStyle = t.warn;
            g.beginPath();
            g.arc(R.x + R.s - 8, R.y + 8, 3.5, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
        });
        if (sel) {
          const cell = IC.cell[sel];
          const txt = cell.out ? sel[0] + ' and ' + sel[1] + ' have different outputs' : cell.direct ? sel[0] + ' and ' + sel[1] + ' need no other pair' : sel[0] + sel[1] + ' needs ' + cell.implied.map((q) => q[0] + q[1]).join(' and ');
          D.label(g, txt, G.x0 + G.n * G.cs, G.y0 + 6, { align: 'right', size: 12, bold: true, color: t.accent });
        }
      }
      let hint = false;

      /* ---------------------------------------------------------- input */
      c.cv.addEventListener('pointerdown', (e) => {
        const k = cellAt(c.pos(e));
        if (!k) return;
        sel = k;
        if (crossed[k] != null) {
          // un-cross (only if no other cross relies on it alone)
          const relies = keys().some((q) => crossed[q] != null && q !== k && !IC.cell[q].out && IC.cell[q].implied.includes(k) && IC.cell[q].implied.filter((x) => x !== k && crossed[x] != null).length === 0);
          if (relies) {
            msg = 'Another crossed cell depends on ' + k[0] + k[1] + ' — keep it crossed.';
            msgOk = false;
          } else {
            delete crossed[k];
            msg = '';
          }
        } else if (cross(k)) {
          msg = IC.cell[k].out ? k[0] + k[1] + ': different outputs — crossed.' : k[0] + k[1] + ': it needs ' + IC.cell[k].implied.filter((q) => crossed[q] != null).map((q) => q[0] + q[1]).join(', ') + ', which is crossed — so crossed.';
          msgOk = true;
        } else {
          const cell = IC.cell[k];
          msg = cell.direct ? k[0] + ' and ' + k[1] + ' have the same outputs, and for each input they go to the same next state or only to each other: they are equivalent, nothing can cross this cell.' : 'Not yet: ' + k[0] + k[1] + ' needs ' + cell.implied.map((q) => q[0] + q[1]).join(' and ') + ', and none of those is crossed (yet).';
          msgOk = false;
        }
        update();
      });
      c.cv.addEventListener('keydown', (e) => {
        if (e.key === 'n' || e.key === 'N') {
          step();
          e.preventDefault();
        }
      });

      /* ---------------------------------------------------------- controls */
      function step() {
        const n = onePass();
        msg = n ? 'One pass: crossed ' + n + ' cell' + (n === 1 ? '' : 's') + '.' : 'Nothing more to cross.';
        msgOk = true;
        update();
      }
      const grp = ctx.group('Chart');
      ctx.button('Next pass', step, 'small', null, grp);
      ctx.button('Finish', () => {
        let guard = 0;
        while (onePass() && guard++ < 30);
        msg = 'All passes done.';
        msgOk = true;
        update();
      }, 'small', null, grp);
      ctx.button('Clear', () => {
        crossed = {};
        autoPasses = 0;
        msg = '';
        sel = null;
        update();
      }, 'small', null, grp);
      const hintTg = ctx.toggle({ label: 'Mark cells that can be crossed', value: false, onChange: (v) => { hint = v; update(); } });
      const selM = ctx.select({ label: 'Machine', options: Object.keys(O.MACHINES).map((k) => [k, O.MACHINES[k].name]), value: preset, onChange: (v) => api.set({ preset: v }) });
      const roX = ctx.readout('Crossed pairs');
      const roE = ctx.readout('Equivalent pairs', { color: 'var(--good)' });
      const roS = ctx.readout('Minimal states', { color: 'var(--good)' });

      const loop = ctx.loop(() => draw(), { autoplay: false });
      function update() {
        renderSide();
        loop.redraw();
        const fin = done();
        roX.set(Object.keys(crossed).length + ' / ' + IC.pairs.length);
        roE.set(fin ? String(keys().filter((k) => crossed[k] == null).length) : '—');
        roS.set(fin ? String(classes().length) : '—');
        ctx.emit(api.state());
      }

      const api = {
        state() {
          const fin = done();
          const cl = classes();
          return {
            preset,
            crossed: Object.keys(crossed).length,
            total: IC.pairs.length,
            outCrossed: keys().filter((k) => IC.cell[k].out && crossed[k] != null).length,
            outPairs: keys().filter((k) => IC.cell[k].out).length,
            pending: pending().length,
            passes: Math.max(0, ...Object.values(crossed).concat([-1])) + 1,
            done: fin,
            equivalentPairs: fin ? keys().filter((k) => crossed[k] == null).length : null,
            classes: fin ? cl.map((b) => '(' + b.join('') + ')').join('') : '',
            minimal: fin ? cl.length : null,
            original: M.states.length,
          };
        },
        set(p) {
          if (p.preset && p.preset !== preset && O.MACHINES[p.preset]) {
            load(p.preset);
            if (selM.input) selM.input.value = preset;
          }
          if (p.reset) {
            crossed = {};
            autoPasses = 0;
            sel = null;
            msg = '';
          }
          if (p.crossOutputs) keys().forEach((k) => IC.cell[k].out && crossed[k] == null && (crossed[k] = 0));
          if (p.cross) [].concat(p.cross).forEach((k) => cross(O.pairKey(k[0], k[1])));
          if (p.passes) for (let i = 0; i < p.passes; i++) onePass();
          if (p.finish) {
            let guard = 0;
            while (onePass() && guard++ < 30);
          }
          if (p.hint != null) {
            hint = !!p.hint;
            if (hintTg.input) hintTg.input.checked = hint;
          }
          update();
        },
        destroy() {},
      };
      load(preset);
      setTimeout(update, 0);
      return api;
    },
  });
})();
