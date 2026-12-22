/* Electronics Online — guided lab runner.
 *
 * EL.lab({ id, title, subcategory, lesson, minutes, level, intro, objectives:[], equipment:[],
 *   sim: { id:'sim-id', params:{} },
 *   steps: [
 *     { title, md, hint,
 *       check: (state, data) => bool  |  {key:'V', op:'approx', value:5, tol:0.05}  |  {all:[...]} ,
 *       latch: true,                               // once the check passes, keep it ticked (for flickering states)
 *       apply: { ...patch for sim.set() }          // optional "Do it for me" button; an array of patches
 *                                                  // is applied one after another ([{en: 1}, {d: 1}])
 *       record: [{ key:'I1', label:'Current at 5 V', unit:'mA', expect:(s,d)=>number | 'expr', tolerance:0.05, tolAbs }],
 *                                                  // tolerance is relative; tolAbs (in the reading's unit) also accepts |given − expected| ≤ tolAbs
 *       question: { quiz question },
 *       plot: { x:['V1','V2'], y:['I1','I2'], xLabel:'V (V)', yLabel:'I (mA)' },
 *       table: { rows:[['Label','key','unit'], ...] } }
 *   ],
 *   conclusion })
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  // a reading in a table: 4 significant figures, but every digit left of the point is kept
  // (a counter reading of 10 000 104 Hz must not show as 10 000 000)
  const shown = (v) => (typeof v === 'number' && isFinite(v) && v !== 0
    ? U.sig(v, Math.max(4, Math.min(15, Math.floor(Math.log10(Math.abs(v))) + 1))) : U.sig(v, 4));
  const { h } = U;

  function val(expr, state, data) {
    if (typeof expr === 'function') return expr(state, data);
    if (typeof expr === 'number') return expr;
    if (typeof expr === 'string') {
      try {
        return U.evalExpr(expr, Object.assign({}, state, data));
      } catch (e) {
        return NaN;
      }
    }
    return NaN;
  }

  /* A fitted line's slope takes its unit from the two axes: y unit per x unit. */
  const UNIT_WORD = { volts: 'V', volt: 'V', amps: 'A', amperes: 'A', ohms: 'Ω', watts: 'W', hertz: 'Hz', seconds: 's' };
  /** "mA" against "V" → "mA/V"; against "1/s" the s cancels or multiplies ("V/s" → "V", "V" → "V·s"); a unit that
   *  has a slash or a space in it is written out, "µs per V pp"; '' when either axis has no unit. */
  function slopeUnit(uy, ux) {
    if (!uy || !ux) return '';
    const inv = /^1\/(\S+)$/.exec(ux);
    if (inv) return uy.endsWith('/' + inv[1]) ? uy.slice(0, -inv[1].length - 1) : uy + '·' + inv[1];
    return uy + (/[\s/]/.test(ux) || /\//.test(uy) ? ' per ' : '/') + ux;
  }

  /** Evaluate a step check (function or declarative object). */
  function evalCheck(c, s, d) {
    if (!c) return true;
    if (typeof c === 'function') {
      try { return !!c(s, d); } catch (e) { return false; }
    }
    if (c.all) return c.all.every((x) => evalCheck(x, s, d));
    if (c.any) return c.any.some((x) => evalCheck(x, s, d));
    const v = c.key in s ? s[c.key] : d[c.key];
    const target = c.value;
    switch (c.op || 'eq') {
      case 'eq': return v === target || String(v) === String(target);
      case 'approx': return Math.abs(Number(v) - target) <= (c.tol != null ? c.tol : Math.abs(target) * 0.02 + 1e-9);
      case 'gt': return Number(v) > target;
      case 'gte': return Number(v) >= target;
      case 'lt': return Number(v) < target;
      case 'lte': return Number(v) <= target;
      case 'between': return Number(v) >= c.min && Number(v) <= c.max;
      case 'truthy': return !!v;
      default: return false;
    }
  }
  EL.evalCheck = evalCheck;

  function miniPlot(step, data) {
    const xs = step.plot.x.map((k) => data[k]);
    const ys = step.plot.y.map((k) => data[k]);
    const pts = xs.map((x, i) => [Number(x), Number(ys[i])]).filter((p) => isFinite(p[0]) && isFinite(p[1]));
    const wrap = h('div.lab-plot');
    const cv = h('canvas');
    wrap.appendChild(cv);
    requestAnimationFrame(() => {
      const W = wrap.clientWidth || 320;
      const H = 220;
      const dpr = window.devicePixelRatio || 1;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cv.style.height = H + 'px';
      const g = cv.getContext('2d');
      g.scale(dpr, dpr);
      const t = EL.theme();
      const xLog = !!step.plot.xLog;
      // round tick steps: 1, 2 or 5 × a power of ten
      const nice = (v) => {
        const e = Math.pow(10, Math.floor(Math.log10(v)));
        const f = v / e;
        return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
      };
      // each axis starts at 0 unless the data goes negative, and covers the data in round steps
      const range = (vals, ticks) => {
        const lo = Math.min(0, ...vals), hi = Math.max(1e-9, 0, ...vals);
        const st = nice(Math.max(1e-9, hi - lo) / ticks);
        const a = Math.floor(lo / st + 1e-9) * st;
        const b = Math.max(a + st, Math.ceil(hi * 1.02 / st - 1e-9) * st);
        return { r: [a, b], ticks: Math.max(1, Math.round((b - a) / st)) };
      };
      // a logarithmic x axis plots log10(x) and labels whole decades
      const logRange = (vals) => {
        const pos = vals.filter((v) => v > 0);
        const a = Math.floor(Math.log10(Math.min(...pos, 1e9)));
        const b = Math.max(a + 1, Math.ceil(Math.log10(Math.max(...pos, 1e-9)) - 1e-9));
        return { r: [a, b], ticks: b - a };
      };
      const P = xLog ? pts.filter((p) => p[0] > 0).map((p) => [Math.log10(p[0]), p[1]]) : pts;
      const rx = xLog ? logRange(pts.map((p) => p[0])) : range(pts.map((p) => p[0]), 5);
      const ry = range(pts.map((p) => p[1]), 4);
      const [minX, maxX] = rx.r;
      const map = EL.draw.axes(g, { x: 48, y: 20, w: W - 64, h: H - 60 }, {
        x: rx.r, y: ry.r, ticksX: rx.ticks, ticksY: ry.ticks, xLabel: step.plot.xLabel, yLabel: step.plot.yLabel,
        fmtX: xLog ? (v) => U.sig(Math.pow(10, v), 3) : undefined, crossX: xLog ? minX : undefined,
      });
      if (xLog) {
        // minor grid lines at 2…9 × each decade
        g.save();
        g.strokeStyle = t.grid;
        g.globalAlpha = 0.6;
        g.beginPath();
        for (let d = minX; d < maxX; d++) for (let m = 2; m <= 9; m++) {
          const xx = Math.round(map.X(d + Math.log10(m))) + 0.5;
          g.moveTo(xx, 20); g.lineTo(xx, H - 40);
        }
        g.stroke();
        g.restore();
      }
      if (P.length > 1 && step.plot.fit !== false && !xLog) {
        // least-squares line through the origin: y = k x
        const k = P.reduce((a, p) => a + p[0] * p[1], 0) / Math.max(1e-12, P.reduce((a, p) => a + p[0] * p[0], 0));
        g.save();
        g.beginPath(); g.rect(48, 20, W - 64, H - 60); g.clip();
        EL.draw.plot(g, map, [[minX, k * minX], [maxX, k * maxX]], { color: t.muted, dash: [5, 4], width: 1.5 });
        g.restore();
        // bottom-right of the plot area: below a rising fit line, clear of it
        // its unit comes from the axis labels, "I (mA)" against "V (V)" → mA/V, unless the step gives slopeUnit
        const unitOf = (label) => { const u = /\(([^()]+)\)\s*$/.exec(String(label || '')); return u ? UNIT_WORD[u[1].trim()] || u[1].trim() : ''; };
        const ux = unitOf(step.plot.xLabel), uy = unitOf(step.plot.yLabel);
        const su = step.plot.slopeUnit != null ? String(step.plot.slopeUnit) : slopeUnit(uy, ux);
        EL.draw.label(g, 'slope ≈ ' + U.sig(k, 3) + (su ? ' ' + su : ''), W - 24, H - 52, { align: 'right', size: 12, color: t.muted, raw: true });
      }
      if (xLog && P.length > 1 && step.plot.line !== false) {
        // join the readings in order of x, which shows a response curve
        EL.draw.plot(g, map, P.slice().sort((p, q) => p[0] - q[0]), { color: t.accent, width: 1.5 });
      }
      P.forEach((p) => {
        EL.draw.dot(g, map.X(p[0]), map.Y(p[1]), 5, t.accent);
      });
    });
    return wrap;
  }

  EL.labRunner = {};

  /** Apply a step's "Do it for me" patch: one patch object, or an array of patches applied in order. */
  function applyPatch(sim, patch) {
    if (!sim || !patch) return;
    [].concat(patch).forEach((p) => {
      if (p) sim.set(p);
    });
  }
  EL.labRunner.apply = applyPatch;

  EL.labRunner.render = function (container, lab) {
    const saved = EL.progress.lab(lab.id);
    const data = Object.assign({}, saved.data || {});
    let current = Math.min(saved.step || 0, lab.steps.length);
    const root = h('div.lab-runner');
    container.appendChild(root);

    const simCol = h('div.lab-sim');
    const stepCol = h('div.lab-steps');
    root.append(simCol, stepCol);

    const sim = lab.sim ? EL.simHost.mount(simCol, lab.sim.id, { params: lab.sim.params, title: lab.sim.title, keepRunning: true }) : null;
    const getState = () => (sim ? sim.state() : {});
    let currentTest = null;
    if (sim) sim.on(() => currentTest && currentTest());

    // data table that fills as you record
    const recKeys = lab.steps.flatMap((s) => (s.record || []).map((r) => r));
    let dataTable = null;
    if (recKeys.length) {
      dataTable = h('div.lab-data');
      simCol.appendChild(dataTable);
    }
    function drawTable() {
      if (!dataTable) return;
      dataTable.innerHTML = '';
      dataTable.appendChild(h('h4', { html: EL.icon('list') + ' Your measurements' }));
      const t = h('table.md-table.compact');
      t.appendChild(h('thead', h('tr', h('th', 'Reading'), h('th', 'Value'))));
      const tb = h('tbody');
      recKeys.forEach((r) => {
        const v = data[r.key];
        tb.appendChild(h('tr', h('td', { html: EL.inline(r.label) }), h('td.num', v == null ? '—' : shown(v) + (r.unit ? ' ' + r.unit : ''))));
      });
      t.appendChild(tb);
      dataTable.appendChild(h('div.table-wrap', t));
    }
    drawTable();

    const list = h('ol.lab-step-list');
    stepCol.appendChild(h('div.lab-steps-head', h('h3', 'Procedure'), h('span.muted.lab-step-count')));
    stepCol.appendChild(list);
    const done = h('div.lab-done');
    stepCol.appendChild(done);

    const items = lab.steps.map((s, i) => {
      const li = h('li.lab-step');
      const num = h('span.ls-num', String(i + 1));
      const title = h('div.ls-title', s.title || 'Step ' + (i + 1));
      const body = h('div.ls-body');
      li.append(h('div.ls-head', num, title), body);
      list.appendChild(li);
      return { li, body, step: s, ok: false };
    });

    function save() {
      EL.progress.saveLab(lab.id, { step: current, data, completed: current >= lab.steps.length ? Date.now() : saved.completed || null });
    }

    let watcher = null;
    function renderStep(i) {
      items.forEach((it, k) => {
        it.li.classList.toggle('active', k === i);
        it.li.classList.toggle('done', k < i);
        it.li.classList.toggle('locked', k > i);
        if (k !== i) {
          it.body.innerHTML = '';
          if (k < i) it.body.appendChild(h('div.prose.ls-summary', { html: EL.md(it.step.md || '') }));
        }
      });
      stepCol.querySelector('.lab-step-count').textContent = Math.min(i, lab.steps.length) + ' of ' + lab.steps.length + ' done';
      if (watcher) {
        watcher();
        watcher = null;
      }
      if (i >= lab.steps.length) return finish();
      done.innerHTML = '';
      const it = items[i];
      const s = it.step;
      const b = it.body;
      b.innerHTML = '';
      b.appendChild(h('div.prose', { html: EL.md(s.md || '') }));
      const actions = h('div.ls-actions');
      const next = EL.ui.button(i === lab.steps.length - 1 ? 'Finish lab' : 'Next step', () => advance(), 'primary', 'arrowRight');
      // a step may combine a bench check, readings and a question: Next needs all of them
      const parts = { check: !s.check, record: !s.record, question: !s.question };
      let plotEl = null; // a plot on this step is redrawn after Record
      const sync = () => (next.disabled = !(parts.check && parts.record && parts.question));

      if (s.check) {
        const status = h('div.ls-status.waiting', { html: '<span class="pulse"></span><span>Waiting for you to do this on the bench…</span>' });
        b.appendChild(status);
        const test = () => {
          const ok = evalCheck(s.check, getState(), data);
          if (ok && !parts.check) {
            parts.check = true;
            status.className = 'ls-status ok';
            status.innerHTML = EL.icon('check') + '<span>' + (s.okText || 'Done — nice.') + '</span>';
            sync();
            EL.ui.beep(true);
          } else if (!ok && parts.check && !s.latch) {
            parts.check = false;
            status.className = 'ls-status waiting';
            status.innerHTML = '<span class="pulse"></span><span>Waiting for you to do this on the bench…</span>';
            sync();
          }
        };
        currentTest = test;
        const iv = setInterval(test, 400);
        watcher = () => {
          clearInterval(iv);
          currentTest = null;
        };
        EL.ui.onCleanup(() => clearInterval(iv));
        setTimeout(test, 50);
      }
      if (s.apply && sim) actions.appendChild(EL.ui.button('Do it for me', () => applyPatch(sim, s.apply), 'small ghost'));

      if (s.record) {
        const form = h('div.ls-record');
        const fields = s.record.map((r) => {
          const id = U.uid('rec');
          const inp = h('input.q-input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: data[r.key] != null ? data[r.key] : '' });
          const msg = h('span.rec-msg');
          form.appendChild(h('label.rec-row', { for: id }, h('span', { html: EL.inline(r.label) }), h('span.q-input-row', inp, r.unit ? h('span.q-unit', r.unit) : null), msg));
          return { r, inp, msg };
        });
        const rec = EL.ui.button('Record', () => {
          let allOk = true;
          fields.forEach(({ r, inp, msg }) => {
            const n = U.parseNum(inp.value, r.unit);
            if (!isFinite(n)) {
              allOk = false;
              msg.className = 'rec-msg bad';
              msg.textContent = 'Enter a number';
              return;
            }
            if (r.expect != null) {
              const exp = val(r.expect, getState(), data);
              if (!isFinite(exp) && !allOk) {
                // this reading is worked out from one above it that was not accepted
                msg.className = 'rec-msg bad';
                msg.textContent = 'Fix the reading above first';
                return;
              }
              const near = r.tolAbs != null && Math.abs(n - exp) <= r.tolAbs; // absolute tolerance, for readings near 0
              if (isFinite(exp) && !near && !U.numEqual(n, exp, r.tolerance == null ? 0.05 : r.tolerance)) {
                allOk = false;
                msg.className = 'rec-msg bad';
                msg.textContent = 'Check the reading again';
                return;
              }
            }
            data[r.key] = n;
            msg.className = 'rec-msg good';
            msg.textContent = '✓';
          });
          drawTable();
          if (plotEl) { const np = miniPlot(s, data); plotEl.replaceWith(np); plotEl = np; }
          save();
          parts.record = allOk;
          sync();
          EL.ui.beep(allOk);
        }, 'small');
        form.appendChild(rec);
        b.appendChild(form);
      }

      if (s.question) {
        const q = EL.quiz.resolve(s.question);
        const r = EL.quiz.render(q, {
          instant: true,
          onAnswer: () => {
            parts.question = true;
            sync();
          },
        });
        b.appendChild(r.el);
        if (!(q.type === 'mcq' || q.type === 'tf')) {
          const cb = EL.ui.button('Check', () => r.answered() && r.grade(), 'small');
          r.el.addEventListener('qsubmit', () => cb.click());
          b.appendChild(cb);
        }
      }

      if (s.plot) b.appendChild((plotEl = miniPlot(s, data)));
      if (s.table) {
        const t = h('table.md-table.compact');
        t.appendChild(h('tbody', s.table.rows.map(([label, key, unit]) => h('tr', h('td', { html: EL.inline(label) }), h('td.num', data[key] == null ? '—' : shown(data[key]) + ' ' + (unit || ''))))));
        b.appendChild(h('div.table-wrap', t));
      }

      if (s.hint && EL.settings.get('showHints')) {
        const hb = h('button.link-btn', { type: 'button', html: EL.icon('bulb') + ' Hint' });
        const ht = h('div.q-hint', { html: EL.md(s.hint) });
        ht.hidden = true;
        hb.onclick = () => (ht.hidden = !ht.hidden);
        b.appendChild(h('div.q-hint-wrap', hb, ht));
      }
      sync();
      actions.insertBefore(next, actions.firstChild);
      if (i > 0) actions.appendChild(EL.ui.button('Back', () => { current = i - 1; save(); renderStep(current); }, 'small ghost'));
      b.appendChild(actions);
    }

    function advance() {
      current++;
      save();
      renderStep(current);
      const el = items[current] ? items[current].li : done;
      if (el && el.scrollIntoView && window.innerWidth < 900) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function finish() {
      done.innerHTML = '';
      const box = h('div.lab-finish',
        h('div.lab-finish-head', { html: EL.icon('trophy') + '<h3>Lab complete</h3>' }),
        lab.conclusion ? h('div.prose', { html: EL.md(lab.conclusion) }) : null,
        h('div.ls-actions',
          EL.ui.button('Run the lab again', () => {
            current = 0;
            Object.keys(data).forEach((k) => delete data[k]);
            drawTable();
            save();
            renderStep(0);
          }, 'small', 'reset'),
          lab.lesson && EL.registry.lessons[lab.lesson] ? h('a.btn.btn-small', { href: '#lesson-' + lab.lesson }, 'Back to the lesson') : null,
          h('a.btn.btn-small', { href: '#labs' }, 'All labs')
        ));
      done.appendChild(box);
      save();
    }

    renderStep(current);
    // Hook for automated tests (tools/smoke-test.js) — not used by the page itself.
    EL.labRunner.active = {
      lab, sim, data,
      state: getState,
      apply: (patch) => applyPatch(sim, patch),
      step: () => current,
      advance: () => advance(),
      check: (c) => evalCheck(c, getState(), data),
      expect: (e) => val(e, getState(), data),
    };
    EL.ui.onCleanup(() => { if (EL.labRunner.active && EL.labRunner.active.lab === lab) EL.labRunner.active = null; });
    return { sim, data };
  };
})();
