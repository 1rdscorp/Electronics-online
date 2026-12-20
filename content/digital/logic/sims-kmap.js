/* Sim for Digital → Logic: kmap (interactive).
 * A 2-, 3- or 4-variable Karnaugh map. Click cells to cycle 0 → 1 → X; the sim finds a minimal
 * sum of products (or product of sums from the 0s), draws the loops — including wrap-around ones —
 * and can explain the choice one loop at a time.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const DL = EL.dlogic;
  const D = EL.draw;
  const { h } = EL.util;

  const groupColors = (t) =>
    t.dark
      ? [t.accent, t.analog, t.good, t.field, t.warn, '#f472b6', '#22d3ee', '#a3e635']
      : [t.accent, t.analog, t.good, t.field, t.warn, '#be185d', '#0e7490', '#4d7c0f'];

  function parseList(s, max) {
    const out = [];
    let bad = false;
    String(s || '')
      .split(/[\s,;]+/)
      .filter(Boolean)
      .forEach((tok) => {
        const m = tok.match(/^(\d+)(?:-(\d+))?$/);
        if (!m) return (bad = true);
        const a = Number(m[1]);
        const b = m[2] != null ? Number(m[2]) : a;
        for (let x = Math.min(a, b); x <= Math.max(a, b); x++) {
          if (x >= max) bad = true;
          else if (!out.includes(x)) out.push(x);
        }
      });
    return { list: out.sort((a, b) => a - b), bad };
  }

  EL.sim('kmap', {
    title: 'Karnaugh map solver',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic',
    autoplay: false,
    description: 'Fill a 2-, 3- or 4-variable Karnaugh map with 1s, 0s and don’t-cares; the sim loops the groups (wrap-around included), lists the prime implicants and gives the minimal sum of products — or the product of sums from the 0s.',
    howto:
      '* **Click a cell** to cycle it 0 → 1 → X (don’t-care). With the keyboard: focus the map, move with the arrow keys, press Space, or type 0, 1 or X.\n' +
      '* Or type a function in **Load a function**: minterms such as `1, 3, 5-7` and don’t-cares, then press *Load*.\n' +
      '* **Step** explains the solution one loop at a time: essential prime implicants first, then the cheapest loops for whatever is left.\n' +
      '* **Cover 0s** groups the zeros instead and gives a product of sums.',
    defaults: { vars: 4, ones: [0, 2, 5, 7, 8, 10, 13, 15], dontcares: [], mode: 'sop' },
    create(root, params, ctx) {
      DL.css();
      let nv = [2, 3, 4].includes(Number(params.vars)) ? Number(params.vars) : 4;
      let vals = new Array(1 << nv).fill(0);
      let mode = params.mode === 'pos' ? 'pos' : 'sop';
      let step = -1; // -1 = show every loop; k >= 0 = show the first k loops (step mode)
      let cursor = 0;
      let hasFocus = false;
      let res = null;
      const load = (ones, dcs) => {
        vals = new Array(1 << nv).fill(0);
        (ones || []).forEach((x) => x < vals.length && (vals[x] = 1));
        (dcs || []).forEach((x) => x < vals.length && (vals[x] = 2));
      };
      load(params.ones, params.dontcares);

      /* ---------- layout */
      const row = h('div.dl-row');
      const cvWrap = h('div.dl-cv');
      const side = h('div.dl-side');
      row.append(cvWrap, side);
      root.appendChild(row);
      const fnBox = h('div.dl-expr.dl-wrap');
      const fnBox2 = h('div.dl-expr.dl-wrap');
      side.appendChild(h('div.dl-card', h('h4', 'Function'), fnBox, fnBox2));
      const groupsTitle = h('h4', 'Loops');
      const groupsList = h('ul.dl-terms');
      const primesInfo = h('p.dl-small');
      side.appendChild(h('div.dl-card', groupsTitle, groupsList, primesInfo));
      const resTitle = h('h4', 'Minimal SOP');
      const resBox = h('div.dl-expr');
      const costBox = h('p.dl-small');
      side.appendChild(h('div.dl-card', resTitle, resBox, costBox));

      const dims = () => ({ R: nv === 4 ? 4 : 2, C: nv === 2 ? 2 : 4 });
      const rowCode = (r) => (nv === 4 ? DL.GRAY[r].toString(2).padStart(2, '0') : String(r));
      const colCode = (cc) => (nv === 2 ? String(cc) : DL.GRAY[cc].toString(2).padStart(2, '0'));
      const rowVars = () => (nv === 4 ? 'AB' : 'A');
      const colVars = () => (nv === 2 ? 'B' : nv === 3 ? 'BC' : 'CD');
      const minterm = (r, cc) => (nv === 2 ? r * 2 + cc : nv === 3 ? r * 4 + DL.GRAY[cc] : DL.GRAY[r] * 4 + DL.GRAY[cc]);
      const posOf = (m) => {
        const { R, C } = dims();
        for (let r = 0; r < R; r++) for (let cc = 0; cc < C; cc++) if (minterm(r, cc) === m) return [r, cc];
        return [0, 0];
      };

      function geom(W) {
        const { R, C } = dims();
        const cs = Math.max(40, Math.min(78, (W - 140) / C, nv === 4 ? 78 : 86));
        const mapW = C * cs;
        const x0 = Math.max(78, (W - mapW) / 2 + 10);
        const y0 = 66;
        return { R, C, cs, x0, y0, mapW, mapH: R * cs, H: y0 + R * cs + 62 };
      }
      const c = DL.canvas(ctx, cvWrap, (W) => geom(W).H);
      DL.focusable(c, 'Karnaugh map. Arrow keys move between cells; Space cycles 0, 1 and don’t-care; or type 0, 1 or X.');
      const g = c.g;

      function solve() {
        const ones = [];
        const dcs = [];
        const zeros = [];
        vals.forEach((v, i) => (v === 1 ? ones : v === 2 ? dcs : zeros).push(i));
        const r = mode === 'sop' ? DL.minimize(nv, ones, dcs) : DL.minimize(nv, zeros, dcs);
        res = { ones, dcs, zeros, r };
        return res;
      }

      function segs(set, N) {
        const s = Array.from(new Set(set)).sort((a, b) => a - b);
        if (s.length === N) return [{ a: 0, b: N - 1 }];
        if (s.every((v, i) => i === 0 || v === s[i - 1] + 1)) return [{ a: s[0], b: s[s.length - 1] }];
        const low = [];
        for (let i = 0; i < N && s.includes(i); i++) low.push(i);
        const high = [];
        for (let i = N - 1; i >= 0 && s.includes(i); i--) high.unshift(i);
        return [{ a: low[0], b: low[low.length - 1], openLow: true }, { a: high[0], b: high[high.length - 1], openHigh: true }];
      }

      function drawLoop(G, cells, color, ins, alpha) {
        const rows = [];
        const cols = [];
        cells.forEach((m) => {
          const [r, cc] = posOf(m);
          rows.push(r);
          cols.push(cc);
        });
        const rs = segs(rows, G.R);
        const cl = segs(cols, G.C);
        g.save();
        g.beginPath();
        g.rect(G.x0 - 6, G.y0 - 6, G.mapW + 12, G.mapH + 12);
        g.clip();
        rs.forEach((ry) => cl.forEach((cx) => {
          let x1 = G.x0 + cx.a * G.cs + ins;
          let x2 = G.x0 + (cx.b + 1) * G.cs - ins;
          let y1 = G.y0 + ry.a * G.cs + ins;
          let y2 = G.y0 + (ry.b + 1) * G.cs - ins;
          if (cx.openLow) x1 = G.x0 - G.cs * 0.4;
          if (cx.openHigh) x2 = G.x0 + G.mapW + G.cs * 0.4;
          if (ry.openLow) y1 = G.y0 - G.cs * 0.4;
          if (ry.openHigh) y2 = G.y0 + G.mapH + G.cs * 0.4;
          D.roundRect(g, x1, y1, x2 - x1, y2 - y1, Math.min(G.cs * 0.32, (x2 - x1) / 2, (y2 - y1) / 2));
          g.globalAlpha = 0.13 * alpha;
          g.fillStyle = color;
          g.fill();
          g.globalAlpha = alpha;
          g.strokeStyle = color;
          g.lineWidth = 3;
          g.stroke();
        }));
        g.restore();
      }

      function draw() {
        const t = ctx.theme();
        const G = geom(c.W);
        c.clear();
        const R = res || solve();
        const terms = R.r.terms;
        const shown = step < 0 ? terms.length : Math.min(step, terms.length);
        // variable bars (where each variable is 1): columns below, rows on the right
        const colV = colVars();
        const rowV = rowVars();
        const barCols = [];
        for (let v = 0; v < colV.length; v++) {
          const on = [];
          for (let cc = 0; cc < G.C; cc++) if (colCode(cc)[v] === '1') on.push(cc);
          barCols.push([colV[v], on]);
        }
        barCols.forEach(([nm, on], k) => {
          const y = G.y0 + G.mapH + 14 + k * 16;
          const a = Math.min(...on);
          const b = Math.max(...on);
          g.save();
          g.strokeStyle = t.muted;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(G.x0 + a * G.cs + 6, y);
          g.lineTo(G.x0 + (b + 1) * G.cs - 6, y);
          g.stroke();
          g.restore();
          D.label(g, nm, G.x0 + (b + 1) * G.cs + 2, y, { size: 12, bold: true, color: t.muted, mono: true });
        });
        for (let v = 0; v < rowV.length; v++) {
          const on = [];
          for (let r = 0; r < G.R; r++) if (rowCode(r)[v] === '1') on.push(r);
          const x = G.x0 + G.mapW + 14 + v * 16;
          const a = Math.min(...on);
          const b = Math.max(...on);
          g.save();
          g.strokeStyle = t.muted;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, G.y0 + a * G.cs + 6);
          g.lineTo(x, G.y0 + (b + 1) * G.cs - 6);
          g.stroke();
          g.restore();
          D.label(g, rowV[v], x, G.y0 + a * G.cs - 2, { size: 12, bold: true, color: t.muted, mono: true, align: 'center' });
        }
        // corner label
        g.save();
        g.strokeStyle = t.muted;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(G.x0 - 46, G.y0 - 44);
        g.lineTo(G.x0, G.y0);
        g.stroke();
        g.restore();
        D.label(g, rowV, G.x0 - 30, G.y0 - 12, { size: 13, bold: true, mono: true, align: 'right', color: t.ink });
        D.label(g, colV, G.x0 - 18, G.y0 - 44, { size: 13, bold: true, mono: true, align: 'left', color: t.ink });
        // headers
        for (let cc = 0; cc < G.C; cc++) D.label(g, colCode(cc), G.x0 + (cc + 0.5) * G.cs, G.y0 - 14, { size: 13, mono: true, align: 'center', color: t.digital, bold: true });
        for (let r = 0; r < G.R; r++) D.label(g, rowCode(r), G.x0 - 10, G.y0 + (r + 0.5) * G.cs, { size: 13, mono: true, align: 'right', color: t.digital, bold: true });
        // covered cells in step mode get a tint
        const covered = new Set();
        terms.slice(0, shown).forEach((p) => p.cells.forEach((m) => covered.add(m)));
        // cells
        for (let r = 0; r < G.R; r++) {
          for (let cc = 0; cc < G.C; cc++) {
            const m = minterm(r, cc);
            const x = G.x0 + cc * G.cs;
            const y = G.y0 + r * G.cs;
            const v = vals[m];
            g.save();
            g.fillStyle = t.dark ? '#121a2b' : t.bg;
            g.fillRect(x, y, G.cs, G.cs);
            const target = mode === 'sop' ? 1 : 0;
            if (step >= 0 && v === target && !covered.has(m)) {
              g.fillStyle = t.warn;
              g.globalAlpha = 0.16;
              g.fillRect(x, y, G.cs, G.cs);
            }
            g.restore();
            const txt = v === 2 ? 'X' : String(v);
            const isTarget = (mode === 'sop' && v === 1) || (mode === 'pos' && v === 0);
            D.label(g, txt, x + G.cs / 2, y + G.cs / 2 + 2, { size: Math.min(24, G.cs * 0.36), mono: true, bold: v !== 0 || mode === 'pos', align: 'center', color: v === 2 ? t.warn : isTarget ? t.ink : t.muted });
            D.label(g, String(m), x + 5, y + 10, { size: 10, mono: true, color: t.muted });
          }
        }
        // grid
        g.save();
        g.strokeStyle = t.line;
        g.lineWidth = 1;
        g.beginPath();
        for (let r = 0; r <= G.R; r++) {
          g.moveTo(G.x0, Math.round(G.y0 + r * G.cs) + 0.5);
          g.lineTo(G.x0 + G.mapW, Math.round(G.y0 + r * G.cs) + 0.5);
        }
        for (let cc = 0; cc <= G.C; cc++) {
          g.moveTo(Math.round(G.x0 + cc * G.cs) + 0.5, G.y0);
          g.lineTo(Math.round(G.x0 + cc * G.cs) + 0.5, G.y0 + G.mapH);
        }
        g.stroke();
        g.strokeStyle = t.ink;
        g.lineWidth = 1.6;
        g.strokeRect(G.x0, G.y0, G.mapW, G.mapH);
        g.restore();
        // loops
        const cols = groupColors(t);
        terms.forEach((p, k) => {
          if (k >= shown) return;
          const fresh = step >= 0 && k === shown - 1;
          drawLoop(G, p.cells, cols[k % cols.length], 4 + (k % 4) * 4, fresh ? 1 : step >= 0 ? 0.75 : 1);
        });
        // keyboard cursor
        if (hasFocus) {
          const [r, cc] = posOf(cursor);
          g.save();
          g.strokeStyle = t.accent;
          g.lineWidth = 2.5;
          g.setLineDash([5, 3]);
          g.strokeRect(G.x0 + cc * G.cs + 2, G.y0 + r * G.cs + 2, G.cs - 4, G.cs - 4);
          g.restore();
        }
      }
      const loop = ctx.loop(() => draw());

      /* ---------- side panel and narration */
      const fx = (s) => EL.fx(s);
      // a cell is named after its minterm when the 1s are looped and after its maxterm when the 0s are (as in ΠM(...))
      const cellName = (m) => (mode === 'pos' ? 'M' : 'm') + m;
      function updatePanel() {
        const R = res;
        const terms = R.r.terms;
        const cols = groupColors(ctx.theme());
        const shown = step < 0 ? terms.length : Math.min(step, terms.length);
        const list = (a) => (a.length ? a.join(', ') : '');
        fnBox.innerHTML = fx('F = Σm(' + list(R.ones) + ')' + (R.dcs.length ? ' + d(' + list(R.dcs) + ')' : ''));
        fnBox2.innerHTML = fx('F = ΠM(' + list(R.zeros) + ')' + (R.dcs.length ? ' · D(' + list(R.dcs) + ')' : ''));
        fnBox2.style.display = mode === 'pos' ? '' : 'none';
        groupsTitle.textContent = mode === 'sop' ? 'Loops of 1s → product terms' : 'Loops of 0s → sum terms';
        groupsList.innerHTML = '';
        if (!terms.length || R.r.constant != null) {
          const msg =
            mode === 'sop'
              ? R.r.constant === 0 ? 'No 1s — the function is always 0.' : 'Every cell is 1 or X — the function is always 1.'
              : R.r.constant === 0 ? 'No 0s — the function is always 1.' : 'Every cell is 0 or X — the function is always 0.';
          groupsList.appendChild(h('li', h('span.c', msg)));
        }
        if (R.r.constant == null) {
          terms.forEach((p, k) => {
            const li = h('li' + (k >= shown ? '.dim' : ''),
              h('span.dl-sw', { style: { borderColor: cols[k % cols.length], background: 'color-mix(in srgb, ' + cols[k % cols.length] + ' 20%, transparent)' } }),
              h('div',
                h('span.t', { html: fx(DL.termTex(p, nv, mode)) }),
                p.essential ? h('span.dl-ess', ' ★ essential') : null,
                h('div.c', p.cells.length + ' cell' + (p.cells.length > 1 ? 's' : '') + ': ' + p.cells.map((m) => cellName(m)).join(', '))));
            groupsList.appendChild(li);
          });
        }
        primesInfo.textContent = R.r.constant == null ? 'Prime implicants: ' + R.r.nPrimes + ' (' + R.r.nEssential + ' essential)' : '';
        resTitle.textContent = mode === 'sop' ? 'Minimal sum of products' : 'Minimal product of sums';
        const done = step < 0 || step >= terms.length;
        resBox.innerHTML = done ? fx('F = ' + DL.exprTex(R.r, nv, mode)) : fx('F = ?');
        const lits = R.r.cost.literals;
        costBox.textContent = done && R.r.constant == null ? terms.length + ' term' + (terms.length === 1 ? '' : 's') + ' · ' + lits + ' literal' + (lits === 1 ? '' : 's') : '';
        narrate();
      }
      function narrate() {
        const R = res;
        const terms = R.r.terms;
        const what = mode === 'sop' ? '1s' : '0s';
        const tname = mode === 'sop' ? 'product term' : 'sum term';
        if (R.r.constant != null) {
          ctx.note(mode === 'sop' ? (R.r.constant ? 'Every cell is 1 (or don’t-care), so **F = 1**.' : 'There are no 1s, so **F = 0**. Click cells to add some.') : R.r.constant ? 'Every cell is 0 (or don’t-care), so **F = 0**.' : 'There are no 0s, so **F = 1**.');
          return;
        }
        if (step < 0) {
          ctx.note('Each loop is a rectangle of 1, 2, 4 or 8 neighboring ' + what + ' (edges wrap around). Inside a loop, the variables that change drop out; the ones that stay fixed form a ' + tname + '. **F = ' + DL.exprText(R.r, nv, mode) + '**. Press **Step** to see why these loops were chosen.');
          return;
        }
        if (step === 0) {
          const np = R.r.nPrimes;
          const ne = R.r.nEssential;
          const names = R.r.primes.map((p) => DL.termText(p, nv, mode)).join(', ');
          const num = (k) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][k] || String(k);
          const only = ' a cell that no other loop covers, so ';
          let ess;
          if (np === 1) ess = 'It is the whole answer.';
          else if (ne === 0) ess = 'None of them is **essential**: every one of the ' + what + ' can be covered in more than one way, so the cheapest set of loops is chosen.';
          else if (ne === np) ess = (np === 2 ? 'Both cover' + only + 'both are' : 'All ' + num(np) + ' cover' + only + 'they are all') + ' **essential** and must be used.';
          else if (ne === 1) ess = 'One of them covers' + only + 'it is **essential** and must be used.';
          else ess = num(ne).replace(/^./, (ch) => ch.toUpperCase()) + ' of them cover' + only + 'they are **essential** and must be used.';
          ctx.note('**Step 1 — prime implicants.** Draw every loop that is as large as possible. This map has ' + (np === 1 ? 'only one: ' : num(np) + ' of them: ') + names + '. ' + ess + ' Uncovered ' + what + ' are tinted. Press Step again.');
          return;
        }
        if (step > terms.length) return;
        const p = terms[step - 1];
        const tt = DL.termText(p, nv, mode);
        let why;
        if (p.essential) why = 'It is **essential**: ' + p.only.map((m) => cellName(m)).join(', ') + (p.only.length > 1 ? ' are' : ' is') + ' covered by no other prime implicant.';
        else {
          why = 'Not essential, but ' + (R.r.nEssential ? 'after the essential loops ' : '') + 'it is the cheapest way to cover ' + p.reason.replace('covers ', '').replace(/m(\d+)/g, (_, k) => cellName(k)) + '.';
          // another prime implicant of the same size that could replace this one: minimal answers are not always unique
          const need = (mode === 'sop' ? R.ones : R.zeros).filter((x) => DL.covers(p, x) && !terms.some((q) => q !== p && DL.covers(q, x)));
          const alt = R.r.primes.find((q) => !terms.includes(q) && q.lits === p.lits && need.every((x) => DL.covers(q, x)));
          if (alt) why += ' ' + DL.termText(alt, nv, mode) + ' would do equally well: a minimal answer is not always unique.';
        }
        const left = step < terms.length ? ' Press Step for the next loop.' : ' All ' + what + ' are now covered: **F = ' + DL.exprText(R.r, nv, mode) + '**.';
        ctx.note('**Loop ' + step + ': ' + tt + '** (' + p.cells.length + ' cell' + (p.cells.length === 1 ? '' : 's') + ', ' + p.lits + ' literal' + (p.lits === 1 ? '' : 's') + '). ' + why + left);
      }
      function changed(keepStep) {
        if (!keepStep) step = -1;
        solve();
        updatePanel();
        syncRO();
        loop.redraw();
        ctx.emit(state());
      }

      /* ---------- controls */
      const segV = ctx.segmented({ label: 'Variables', options: [[2, '2'], [3, '3'], [4, '4']], value: nv, onChange: (v) => setVars(Number(v)) });
      const segM = ctx.segmented({ label: 'Cover', options: [['sop', '1s → SOP'], ['pos', '0s → POS']], value: mode, onChange: (v) => { mode = v; changed(); } });
      const gS = ctx.group('Explain');
      const stepBtn = EL.ui.button('Step', () => {
        const n = res.r.terms.length;
        if (res.r.constant != null) return;
        step = step < 0 ? 0 : step + 1;
        if (step > n) step = -1;
        updatePanel();
        loop.redraw();
        ctx.emit(state());
      }, 'small primary', 'step');
      gS.append(stepBtn, EL.ui.button('Show all', () => { step = -1; updatePanel(); loop.redraw(); }, 'small'));
      const gE = ctx.group('Edit');
      gE.append(
        EL.ui.button('Clear', () => { vals.fill(0); changed(); }, 'small ghost'),
        EL.ui.button('Random', () => {
          vals = vals.map(() => {
            const r = Math.random();
            return r < 0.45 ? 1 : r < 0.55 && nv > 2 ? 2 : 0;
          });
          changed();
        }, 'small', 'shuffle')
      );
      // load from a minterm list
      const mIn = h('input', { type: 'text', placeholder: 'e.g. 1, 3, 5-7', 'aria-label': 'Minterms', spellcheck: 'false' });
      const dIn = h('input', { type: 'text', placeholder: 'optional', 'aria-label': 'Don’t-cares', spellcheck: 'false' });
      const lMsg = h('span.dl-msg', { style: { margin: '0 0 10px' } });
      const doLoad = () => {
        const N = 1 << nv;
        const a = parseList(mIn.value, N);
        const b = parseList(dIn.value, N);
        if (a.bad || b.bad) {
          lMsg.textContent = 'Use numbers 0–' + (N - 1) + ' separated by commas (ranges like 4-7 are fine).';
          return;
        }
        lMsg.textContent = '';
        load(a.list, b.list.filter((x) => !a.list.includes(x)));
        changed();
      };
      [mIn, dIn].forEach((i) => i.addEventListener('keydown', (e) => e.key === 'Enter' && doLoad()));
      const gL = ctx.group('Load a function');
      gL.appendChild(h('div.dl-load', h('label', 'Minterms (1s)', mIn), h('label', 'Don’t-cares (X)', dIn), EL.ui.button('Load', doLoad, 'small'), lMsg));
      const roT = ctx.readout('Terms');
      const roL = ctx.readout('Literals');
      const syncRO = () => {
        roT.set(res.r.constant != null ? '—' : String(res.r.cost.terms));
        roL.set(res.r.constant != null ? '0' : String(res.r.cost.literals));
      };

      function setVars(v) {
        if (v === nv) return;
        const old = vals;
        nv = v;
        vals = new Array(1 << nv).fill(0);
        // keep the low-numbered cells that still exist
        old.forEach((x, i) => i < vals.length && (vals[i] = x));
        cursor = Math.min(cursor, vals.length - 1);
        segV.set(nv);
        c.refit();
        changed();
      }

      /* ---------- pointer and keyboard */
      function cellAt(p) {
        const G = geom(c.W);
        const cc = Math.floor((p.x - G.x0) / G.cs);
        const r = Math.floor((p.y - G.y0) / G.cs);
        if (cc < 0 || r < 0 || cc >= G.C || r >= G.R) return null;
        return minterm(r, cc);
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const m = cellAt(c.pos(e));
        if (m == null) return;
        cursor = m;
        vals[m] = (vals[m] + 1) % 3;
        changed();
      });
      c.cv.addEventListener('focus', () => { hasFocus = true; loop.redraw(); });
      c.cv.addEventListener('blur', () => { hasFocus = false; loop.redraw(); });
      c.cv.addEventListener('keydown', (e) => {
        const { R, C } = dims();
        let [r, cc] = posOf(cursor);
        let handled = true;
        if (e.key === 'ArrowLeft') cc = (cc + C - 1) % C;
        else if (e.key === 'ArrowRight') cc = (cc + 1) % C;
        else if (e.key === 'ArrowUp') r = (r + R - 1) % R;
        else if (e.key === 'ArrowDown') r = (r + 1) % R;
        else if (e.key === ' ' || e.key === 'Enter') {
          vals[cursor] = (vals[cursor] + 1) % 3;
          changed();
        } else if (e.key === '0' || e.key === '1' || e.key.toLowerCase() === 'x' || e.key === 'Delete' || e.key === 'Backspace') {
          vals[cursor] = e.key === '1' ? 1 : e.key.toLowerCase() === 'x' ? 2 : 0;
          changed();
        } else handled = false;
        if (handled) {
          e.preventDefault();
          cursor = minterm(r, cc);
          loop.redraw();
        }
      });
      ctx.onSettings(() => { updatePanel(); loop.redraw(); });

      function state() {
        const R = res || solve();
        const terms = R.r.constant != null ? [] : R.r.terms.map((p) => DL.termText(p, nv, mode));
        return {
          vars: nv,
          mode,
          ones: R.ones.slice(),
          dontcares: R.dcs.slice(),
          zeros: R.zeros.slice(),
          expression: R.r.constant != null ? (mode === 'sop' ? String(R.r.constant) : String(1 - R.r.constant)) : DL.exprText(R.r, nv, mode),
          terms,
          termCount: terms.length,
          literals: R.r.constant != null ? 0 : R.r.cost.literals,
          primes: R.r.nPrimes,
          essentials: R.r.nEssential,
          step,
        };
      }
      changed();
      return {
        state,
        set(p) {
          if (p.vars != null && [2, 3, 4].includes(Number(p.vars)) && Number(p.vars) !== nv) {
            nv = Number(p.vars);
            segV.set(nv);
            vals = new Array(1 << nv).fill(0);
            c.refit();
          }
          if (p.mode) {
            mode = p.mode === 'pos' ? 'pos' : 'sop';
            segM.set(mode);
          }
          if (p.ones || p.dontcares) load(p.ones || [], p.dontcares || []);
          changed();
        },
      };
    },
  });
})();
