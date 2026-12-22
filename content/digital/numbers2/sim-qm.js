/* Digital → logic: qm-tool — the Quine–McCluskey method, one stage at a time.
 * Enter minterms and don't-cares for 2 to 6 variables. The tool groups the minterms by their number of 1s,
 * combines neighbors column by column, collects the prime implicants, builds the prime-implicant chart,
 * reduces it (essential prime implicants, dominance, Petrick’s method) and checks the result by brute force. */
(function () {
  'use strict';
  const EL = window.EL;
  const N = EL.num2Kit;
  const { h } = EL.util;
  const esc = EL.util.esc;

  const STAGE_NAMES = { group: 'Group by 1s', combine: 'Combine', primes: 'Prime implicants', chart: 'Chart', reduce: 'Reduce', result: 'Result' };

  /** Parse "0, 2, 5-7 m9" into numbers. Returns {list, bad: [tokens]}. Never evaluates the text. */
  function parseList(text, max) {
    const list = [];
    const bad = [];
    String(text || '')
      .split(/[\s,;]+/)
      .filter(Boolean)
      .forEach((tok) => {
        const m = /^m?(\d{1,2})(?:[-–](\d{1,2}))?$/i.exec(tok);
        if (!m) return bad.push(tok);
        const a = Number(m[1]);
        const b = m[2] != null ? Number(m[2]) : a;
        if (a > b || b > max) return bad.push(tok);
        for (let x = a; x <= b; x++) if (!list.includes(x)) list.push(x);
      });
    return { list: list.sort((x, y) => x - y), bad };
  }

  EL.sim('qm-tool', {
    title: 'Quine–McCluskey stepper',
    kind: 'tool',
    category: 'digital',
    subcategory: 'logic',
    description: 'Enter a function as minterms and don’t-cares (2 to 6 variables) and step through the Quine–McCluskey method: grouping by the number of 1s, combining columns, the prime-implicant chart, essential prime implicants, dominance and Petrick’s method, and the minimal sum of products.',
    howto:
      '* Choose the number of variables and type the **minterms** and **don’t-cares** (for example `0, 2, 5-7`). Variables are named A, B, C … with A the most significant bit.\n' +
      '* Press **Step ▶** to move through the method: **group** the terms by their number of 1s, **combine** neighboring groups (terms that differ in one bit merge, the bit becomes a dash, both get a check mark ✓), list the **prime implicants** (terms that never got a check mark), then reduce the **chart**.\n' +
      '* In the chart, a column with a single × marks an **essential prime implicant**. When no essential one is left, the tool removes dominated rows and columns, and if the chart is still cyclic it uses **Petrick’s method**.\n' +
      '* The result is checked against the truth table, input by input. Try **Random** a few times, and the **cyclic example**.\n' +
      '* With 6 variables a cyclic chart can be too large to multiply out; the tool then searches the chart directly, and says so if it had to stop before proving that its cover is the smallest.',
    defaults: { nv: 4, ones: '0,2,3,5,7,8,10,11,13', dcs: '15', stage: 0 },
    create(root, params, ctx) {
      N.css();
      let nv = [2, 3, 4, 5, 6].includes(Number(params.nv)) ? Number(params.nv) : 4;
      const maxM = () => 2 ** nv - 1;
      let ones = parseList(params.ones, maxM()).list;
      let dcs = parseList(params.dcs, maxM()).list.filter((x) => !ones.includes(x));
      let res = null;
      let stages = [];
      let si = 0;

      /* ---------------- DOM */
      const wrap = h('div.n2-wrap');
      const fOnes = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Minterms' });
      const fDcs = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Don’t-cares' });
      const msg = h('p.n2-msg');
      const inputs = h('div.n2-card', h('div.n2-inputs', h('label.n2-field', 'Minterms (f = 1)', fOnes), h('label.n2-field', 'Don’t-cares (X)', fDcs)), msg);
      const stageBar = h('div.n2-stage');
      const main = h('div.n2-wrap');
      wrap.append(inputs, stageBar, main);
      root.appendChild(wrap);
      fOnes.value = ones.join(', ');
      fDcs.value = dcs.join(', ');

      function build() {
        res = N.qm(nv, ones, dcs);
        stages = [{ id: 'group' }];
        for (let k = 1; k < res.columns.length; k++) stages.push({ id: 'combine', k });
        stages.push({ id: 'primes' });
        if (res.constant === null) {
          stages.push({ id: 'chart' });
          res.log.forEach((e, i) => stages.push({ id: 'reduce', i }));
        }
        stages.push({ id: 'result' });
        si = Math.min(si, stages.length - 1);
      }

      function readInputs() {
        const a = parseList(fOnes.value, maxM());
        const b = parseList(fDcs.value, maxM());
        const clash = b.list.filter((x) => a.list.includes(x));
        const probs = [];
        if (a.bad.length) probs.push('Minterms: cannot read ' + a.bad.map((x) => '“' + x + '”').join(', ') + ' (use numbers 0 to ' + maxM() + ').');
        if (b.bad.length) probs.push('Don’t-cares: cannot read ' + b.bad.map((x) => '“' + x + '”').join(', ') + '.');
        if (clash.length) probs.push('Listed as both minterm and don’t-care: ' + clash.join(', ') + ' (kept as minterms).');
        msg.textContent = probs.join(' ');
        fOnes.classList.toggle('bad', a.bad.length > 0);
        fDcs.classList.toggle('bad', b.bad.length > 0 || clash.length > 0);
        ones = a.list;
        dcs = b.list.filter((x) => !ones.includes(x));
        si = 0;
        build();
        render();
      }
      let tmr = 0;
      [fOnes, fDcs].forEach((f) => {
        f.addEventListener('input', () => {
          clearTimeout(tmr);
          tmr = setTimeout(readInputs, 450);
        });
        f.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            clearTimeout(tmr);
            readInputs();
          }
        });
      });
      ctx.onCleanup(() => clearTimeout(tmr));

      /* ---------------- rendering */
      const P = () => res.primes;
      const lab = (i) => P()[i].label;
      const term = (p) => N.termText(p.v, p.m, nv);

      function replay(upto) {
        const st = { chosen: [], ess: [], goneRows: new Set(), goneCols: new Set(), covered: new Set() };
        res.log.slice(0, upto).forEach((e) => {
          if (e.kind === 'essential') {
            st.chosen.push(e.prime);
            if (!e.pass) st.ess.push(e.prime);
            P()[e.prime].cover.forEach((x) => st.covered.add(x));
          } else if (e.kind === 'empty' || e.kind === 'rowdom') st.goneRows.add(e.prime);
          else if (e.kind === 'coldom') st.goneCols.add(e.minterm);
          else if (e.kind === 'petrick')
            res.petrick.best.forEach((i) => {
              st.chosen.push(i);
              P()[i].cover.forEach((x) => st.covered.add(x));
            });
        });
        return st;
      }

      function columnsHtml(upto, ticks, marks) {
        let out = '<div class="n2-cols">';
        res.columns.slice(0, upto + 1).forEach((col, j) => {
          const isNew = j === upto && j > 0 && !marks;
          out += '<div class="n2-col' + (isNew ? ' new' : '') + '"><h4>' + (j === 0 ? 'Column 1: single terms' : 'Column ' + (j + 1) + ': groups of ' + col.size) + '</h4><table class="n2-qm"><tbody>';
          col.groups.forEach((gr) => {
            gr.items.forEach((it, ii) => {
              const isDc = it.mins.every((x) => dcs.includes(x));
              const tick = ticks(j) && it.used ? '✓' : '';
              const pi = marks && it.prime ? (P().indexOf(it) >= 0 ? '*' + P()[P().indexOf(it)].label : '*') : '';
              out += '<tr' + (ii === 0 ? ' class="g"' : '') + '><td class="k">' + (ii === 0 ? gr.ones + '×1' : '') + '</td><td class="mins' + (isDc ? ' dc' : '') + '">' + it.mins.join(',') + '</td><td>' + N.cubeText(it.v, it.m, nv) + '</td><td class="tick">' + tick + '</td><td class="pi">' + pi + '</td></tr>';
            });
          });
          if (!col.groups.length) out += '<tr><td class="mins">(no terms)</td></tr>';
          out += '</tbody></table></div>';
        });
        return out + '</div>';
      }

      function chartHtml(upto, showOnly) {
        const st = replay(upto);
        const rows = res.chart.rows;
        const cols = res.chart.cols;
        const count = {};
        cols.forEach((x) => (count[x] = rows.filter((i) => P()[i].cover.includes(x)).length));
        let out = '<div class="n2-scroll"><table class="n2-chart"><thead><tr><th>prime implicant</th>';
        cols.forEach((x) => (out += '<th class="' + (st.goneCols.has(x) || st.covered.has(x) ? 'gone' : '') + '">' + x + '</th>'));
        out += '</tr></thead><tbody>';
        rows.forEach((i) => {
          const p = P()[i];
          const cls = st.ess.includes(i) ? 'ess' : st.chosen.includes(i) ? 'pick' : st.goneRows.has(i) ? 'gone' : '';
          out += '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td class="lab">' + p.label + ' = ' + esc(term(p)) + (st.chosen.includes(i) ? (st.ess.includes(i) ? '  (essential)' : '  (chosen)') : '') + '</td>';
          cols.forEach((x) => {
            const has = p.cover.includes(x);
            const c = [];
            if (has) c.push('x');
            if (has && showOnly && count[x] === 1) c.push('only');
            if (st.covered.has(x) && !st.chosen.includes(i)) c.push('cov');
            if (st.goneCols.has(x)) c.push('gone');
            out += '<td class="' + c.join(' ') + '">' + (has ? '×' : '') + '</td>';
          });
          out += '</tr>';
        });
        return out + '</tbody></table></div>';
      }

      function resultHtml() {
        if (res.constant !== null) return '<div class="n2-card n2-result"><span class="lbl">Result</span>' + EL.fx('F = ' + res.constant) + '</div>';
        const sop = N.sopText(res, true);
        // brute-force check on every input that is not a don't-care
        let ok = true;
        for (let x = 0; x <= maxM(); x++) {
          if (dcs.includes(x)) continue;
          const f = res.terms.some((p) => N.covers(p.v, p.m, x));
          if (f !== ones.includes(x)) ok = false;
        }
        let cross = '';
        if (nv <= 4 && EL.dlogic && EL.dlogic.minimize) {
          const k = EL.dlogic.minimize(nv, ones, dcs);
          const same = k.cost.terms === res.cost.terms && k.cost.literals === res.cost.literals;
          cross = '<p>Cross-check with the Karnaugh-map minimizer: ' + k.cost.terms + ' terms, ' + k.cost.literals + ' literals ' + (same ? '<span class="n2-tag good">same cost</span>' : '<span class="n2-tag bad">different</span>') + '</p>';
        }
        return (
          '<div class="n2-card"><div class="n2-result"><span class="lbl">' + (res.exact === false ? 'Near-minimal SOP' : 'Minimal SOP') + '</span>' + EL.fx('F = ' + sop) + '</div>' +
          (res.exact === false ? '<p><span class="n2-tag warn">not proved minimal</span> The chart was too large to search completely in the time allowed; this cover is correct and close to the minimum.</p>' : '') +
          '<p>' + res.cost.terms + ' term' + (res.cost.terms === 1 ? '' : 's') + ', ' + res.cost.literals + ' literals; prime implicants used: ' + res.chosen.map((i) => P()[i].label).sort().join(', ') + (res.essential.length ? ' (essential: ' + res.essential.map((i) => P()[i].label).join(', ') + ')' : ' (no essential prime implicants)') + '.</p>' +
          '<p>Truth-table check on all ' + (maxM() + 1 - dcs.length) + ' specified inputs: ' + (ok ? '<span class="n2-tag good">matches F</span>' : '<span class="n2-tag bad">mismatch</span>') + '</p>' + cross + '</div>'
        );
      }

      function primesHtml() {
        let out = '<div class="n2-card"><h4>Prime implicants (terms that never got a check mark)</h4><table class="n2-log"><thead><tr><th>label</th><th>cube</th><th>term</th><th>covers</th></tr></thead><tbody>';
        P().forEach((p) => (out += '<tr><td>' + p.label + '</td><td>' + N.cubeText(p.v, p.m, nv) + '</td><td>' + esc(term(p)) + '</td><td>' + p.mins.join(', ') + (p.dcOnly ? ' (don’t-cares only: not needed)' : '') + '</td></tr>'));
        return out + '</tbody></table></div>';
      }

      function render() {
        const s = stages[si];
        // stage chips
        const kinds = ['group', 'combine', 'primes', 'chart', 'reduce', 'result'].filter((k) => stages.some((x) => x.id === k));
        stageBar.innerHTML = kinds
          .map((k) => {
            const first = stages.findIndex((x) => x.id === k);
            const last = stages.length - 1 - stages.slice().reverse().findIndex((x) => x.id === k);
            const cls = si >= first && si <= last ? 'now' : si > last ? 'done' : '';
            return '<span class="st ' + cls + '">' + STAGE_NAMES[k] + '</span>';
          })
          .join('<span aria-hidden="true">→</span>') + '<span class="st" style="border:0;background:none">step ' + (si + 1) + ' of ' + stages.length + '</span>';
        let html = '';
        let md = '';
        const K = res.columns.length;
        if (!ones.length) {
          html = resultHtml();
          md = 'No minterms: F = 0. Type some minterms above.';
        } else if (s.id === 'group') {
          html = columnsHtml(0, () => false, false);
          md = '**Step 1: group.** Each minterm' + (dcs.length ? ' and don’t-care (gray)' : '') + ' is written in binary and sorted by its **number of 1s**. Only terms in neighboring groups can differ in exactly one bit, so only neighboring groups need comparing.';
        } else if (s.id === 'combine') {
          html = columnsHtml(s.k, (j) => j < s.k, false);
          const made = res.columns[s.k].groups.reduce((a, g) => a + g.items.length, 0);
          md = '**Combine column ' + s.k + ' into column ' + (s.k + 1) + '.** Every term in a group is compared with every term in the next group. Two terms with their dashes in the same places that differ in **one** bit merge into one term with a dash there; both get a ✓. This gives ' + made + ' new term' + (made === 1 ? '' : 's') + (s.k === K - 1 ? '. None of them can combine any further.' : '.');
        } else if (s.id === 'primes') {
          html = columnsHtml(K - 1, () => true, true) + primesHtml();
          md = '**Prime implicants.** Every term without a ✓ could not grow any bigger: it is a **prime implicant** (marked * with a letter). There are ' + P().length + '.' + (P().some((p) => p.dcOnly) ? ' A prime implicant made only of don’t-cares is never needed.' : '');
        } else if (s.id === 'chart') {
          html = chartHtml(0, true);
          md = '**The prime-implicant chart.** One row per prime implicant, one column per minterm (don’t-cares are left out: they need not be covered). A column with a **single ×** (highlighted) can be covered in only one way, so that row is an **essential prime implicant**.';
        } else if (s.id === 'reduce') {
          const e = res.log[s.i];
          html = chartHtml(s.i + 1, false) + '<div class="n2-card"><h4>Reduction</h4><ol class="n2-steps">' + res.log.slice(0, s.i + 1).map((x, i) => '<li' + (i === s.i ? ' class="now"' : '') + '>' + esc(x.text) + '</li>').join('') + '</ol></div>';
          md = '**Reduce the chart.** ' + e.text;
        } else {
          html = resultHtml() + (res.log.length ? '<div class="n2-card"><h4>How the cover was chosen</h4><ol class="n2-steps">' + res.log.map((x) => '<li>' + esc(x.text) + '</li>').join('') + '</ol></div>' : '');
          md = '**Result.** ' + (res.constant !== null ? 'F is constant.' : 'The chosen prime implicants cover every minterm with ' + res.cost.terms + ' term' + (res.cost.terms === 1 ? '' : 's') + ' and ' + res.cost.literals + ' literal' + (res.cost.literals === 1 ? '' : 's') + (res.cyclic ? (res.petrick && res.petrick.tooBig ? '; the chart was cyclic and too large for Petrick’s method, so a search over the chart made the final choice.' : '; the chart was cyclic, so Petrick’s method made the final choice.') : '.'));
        }
        main.innerHTML = html;
        ctx.note(md);
        ctx.emit(api.state());
      }

      /* ---------------- controls */
      const gv = ctx.group('Function');
      const segV = ctx.segmented({ label: 'Variables', options: [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], value: nv, group: gv, onChange: (v) => setNv(Number(v)) });
      ctx.button('Random', () => randomFn(), '', null, gv);
      ctx.button('Cyclic example', () => {
        if (nv !== 3) {
          nv = 3;
          segV.set(3);
        }
        setFn([0, 1, 2, 5, 6, 7], []);
      }, '', null, gv);
      const gs = ctx.group('Steps');
      ctx.button('◀ Back', () => go(si - 1), '', null, gs);
      ctx.button('Step ▶', () => go(si + 1), 'primary', null, gs);
      ctx.button('Show result', () => go(stages.length - 1), '', null, gs);
      ctx.button('Start over', () => go(0), '', null, gs);

      function go(i) {
        si = Math.max(0, Math.min(stages.length - 1, i));
        render();
      }
      function setFn(o, d) {
        ones = o.slice().sort((a, b) => a - b);
        dcs = d.filter((x) => !ones.includes(x)).sort((a, b) => a - b);
        fOnes.value = ones.join(', ');
        fDcs.value = dcs.join(', ');
        fOnes.classList.remove('bad');
        fDcs.classList.remove('bad');
        msg.textContent = '';
        si = 0;
        build();
        render();
      }
      function setNv(v) {
        nv = [2, 3, 4, 5, 6].includes(v) ? v : 4;
        segV.set(nv);
        setFn(ones.filter((x) => x <= maxM()), dcs.filter((x) => x <= maxM()));
      }
      function randomFn() {
        const o = [];
        const d = [];
        for (let x = 0; x <= maxM(); x++) {
          const r = Math.random();
          if (r < 0.42) o.push(x);
          else if (r < 0.5 && nv >= 3) d.push(x);
        }
        if (!o.length) o.push(Math.floor(Math.random() * (maxM() + 1)));
        setFn(o, d);
      }

      const api = {
        state() {
          const s = stages[si] || { id: 'group' };
          const done = si === stages.length - 1;
          return {
            nv, ones: ones.slice(), dcs: dcs.slice(), stage: si, stages: stages.length, stageId: s.id, done,
            columns: res.columns.length, primes: res.primes.length, primeTerms: res.primes.map((p) => term(p)),
            essentials: res.essential.length, essentialTerms: res.essential.map((i) => term(res.primes[i])),
            minimal: N.sopText(res, false), terms: res.cost.terms, literals: res.cost.literals,
            cyclic: res.cyclic, petrick: !!res.petrick, exact: res.exact !== false,
          };
        },
        set(p) {
          if (p.nv != null && [2, 3, 4, 5, 6].includes(Number(p.nv))) {
            nv = Number(p.nv);
            segV.set(nv);
          }
          if (p.ones != null || p.dcs != null || p.nv != null) {
            const o = Array.isArray(p.ones) ? p.ones.map(Number) : p.ones != null ? parseList(p.ones, maxM()).list : ones;
            const d = Array.isArray(p.dcs) ? p.dcs.map(Number) : p.dcs != null ? parseList(p.dcs, maxM()).list : dcs;
            setFn(o.filter((x) => x >= 0 && x <= maxM()), d.filter((x) => x >= 0 && x <= maxM()));
          }
          if (p.reset) go(0);
          if (p.stage != null) go(typeof p.stage === 'string' ? Math.max(0, stages.findIndex((x) => x.id === p.stage)) : Number(p.stage));
          if (p.step) go(si + Number(p.step));
          if (p.finish) go(stages.length - 1);
          if (p.nv == null && p.ones == null && p.dcs == null && !p.reset && p.stage == null && !p.step && !p.finish) render();
        },
        destroy() {},
      };
      build();
      si = Math.max(0, Math.min(stages.length - 1, Number(params.stage) || 0));
      render();
      return api;
    },
  });
})();
