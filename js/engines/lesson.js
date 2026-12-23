/* Electronics Online — lesson block renderer.
 *
 * Block types (each is an object in lesson.blocks):
 *   {type:'text', md}                                   markdown paragraph(s)
 *   {type:'formula', tex, caption, where:[['V','voltage, volts'], ...]}
 *   {type:'callout', kind:'tip'|'note'|'warning'|'key'|'book', title, md}
 *   {type:'sim', id, params, caption}                    animation / interactive (see sim.js)
 *   {type:'example', title, problem, steps:[md], answer}  worked example revealed step by step;
 *       optional figure: {svg, caption} is shown with the problem (the circuit as given), and
 *       solved: {svg, caption} appears with the answer (the same circuit with its results)
 *   {type:'check', question:{...}}                       inline quick-check question
 *   {type:'figure', svg, caption}                        inline SVG drawing
 *   {type:'steps', title, items:[{title, md} | md]}      numbered process (e.g. how a cap charges)
 *   {type:'reveal', title, md}                           collapsible "dig deeper"
 *   {type:'compare', items:[{title, md}, {title, md}]}   side-by-side comparison
 *   {type:'keypoints', items:[md]}                       summary list
 *   {type:'code', lang, code, caption}                   HDL / code listing
 *   {type:'code', variants:[{lang, code}], defaultLang}  the same design in several languages, behind tabs
 *   {type:'table', head:[...], rows:[[...]], caption}    data table (cells are inline markdown)
 *   {type:'keys', calc, title, caption, unit}            calculator keys for the engineering calculator (calc.js)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const { h } = EL.util;

  const R = (EL.blocks = {});

  R.text = (b) => h('div.blk-text.prose', { html: EL.md(b.md) });

  R.formula = (b) => {
    const el = h('div.blk-formula');
    el.insertAdjacentHTML('beforeend', EL.fxBlock(b.tex));
    if (b.caption) el.appendChild(h('div.fx-caption', { html: EL.inline(b.caption) }));
    if (b.where && b.where.length) {
      const dl = h('dl.fx-where');
      b.where.forEach(([sym, desc]) => {
        dl.appendChild(h('dt', { html: EL.fx(String(sym).replace(/^\s*\$(.*)\$\s*$/, '$1')) })); // tolerate $…$ around the symbol
        dl.appendChild(h('dd', { html: EL.inline(desc) }));
      });
      el.appendChild(dl);
    }
    return el;
  };

  const CALLOUT = { tip: ['bulb', 'Tip'], note: ['info', 'Note'], warning: ['warn', 'Careful'], key: ['key', 'Key idea'], book: ['book', 'In the books'], safety: ['warn', 'Safety'] };
  R.callout = (b) => {
    const [ic, def] = CALLOUT[b.kind] || CALLOUT.note;
    return h('aside.blk-callout.callout-' + (b.kind || 'note'),
      h('div.callout-head', { html: EL.icon(ic) + '<span>' + EL.inline(b.title || def) + '</span>' }),
      h('div.prose', { html: EL.md(b.md) }));
  };

  R.sim = (b) => {
    const el = h('div.blk-sim');
    // mount after insertion so the canvas can measure its width
    el._mount = () => EL.simHost.mount(el, b.id, { params: b.params, caption: b.caption, title: b.title });
    return el;
  };

  R.example = (b) => {
    const el = h('div.blk-example');
    el.appendChild(h('div.ex-head', { html: EL.icon('pencil') + '<span>' + EL.inline(b.title || 'Worked example') + '</span>' }));
    el.appendChild(h('div.ex-problem.prose', { html: EL.md(b.problem) }));
    // a drawing inside the example: {svg, caption}
    const art = (f, cls) => {
      const fig = h('figure.blk-figure.ex-figure' + cls);
      fig.appendChild(h('div.fig-art', { html: b.source === 'custom' ? EL.sanitizeSvg(f.svg) : f.svg || '' }));
      if (f.caption) fig.appendChild(h('figcaption', { html: EL.inline(f.caption) }));
      return fig;
    };
    if (b.figure && b.figure.svg) el.appendChild(art(b.figure, ''));
    const steps = h('ol.ex-steps');
    (b.steps || []).forEach((s) => {
      const li = h('li.prose', { html: EL.md(s) });
      li.hidden = true;
      steps.appendChild(li);
    });
    el.appendChild(steps);
    const ans = h('div.ex-answer.prose', { html: b.answer ? '<b>Answer:</b> ' + EL.inline(b.answer) : '' });
    ans.hidden = true;
    el.appendChild(ans);
    // the solved drawing stays hidden until the answer is shown, so that it does not give the answer away
    const solved = b.solved && b.solved.svg ? art(b.solved, '.ex-solved') : null;
    if (solved) {
      solved.hidden = true;
      el.appendChild(solved);
    }
    const reveal = () => {
      if (b.answer) ans.hidden = false;
      if (solved) solved.hidden = false;
    };
    const btns = h('div.ex-btns');
    let shown = 0;
    const total = (b.steps || []).length;
    const next = EL.ui.button(total ? 'Show first step' : 'Show answer', () => {
      if (shown < total) {
        steps.children[shown].hidden = false;
        shown++;
      } else reveal();
      if (shown >= total) {
        if (!ans.hidden || (solved ? !solved.hidden : !b.answer)) { next.hidden = true; all.hidden = true; }
        else next.querySelector('span').textContent = 'Show answer';
      } else next.querySelector('span').textContent = 'Next step (' + (shown + 1) + ' of ' + total + ')';
    }, 'small');
    const all = EL.ui.button('Show all', () => {
      Array.from(steps.children).forEach((c) => (c.hidden = false));
      reveal();
      next.hidden = true;
      all.hidden = true;
    }, 'small ghost');
    btns.append(next, all);
    el.appendChild(btns);
    const hint = h('p.ex-try.muted', 'Try it yourself first, then reveal one step at a time.');
    el.appendChild(hint);
    // once everything is shown the hint has nothing left to say
    btns.addEventListener('click', () => { if (next.hidden && all.hidden) hint.hidden = true; });
    return el;
  };

  R.keys = (b) => EL.calc.box(b.calc, { title: b.title, caption: b.caption, unit: b.unit, block: true, showReading: !!b.unit });

  R.check = (b) => {
    const el = h('div.blk-check');
    el.appendChild(h('div.check-head', { html: EL.icon('target') + '<span>Quick check</span>' }));
    const q = EL.quiz.resolve(b.question || b);
    const r = EL.quiz.render(q, { instant: true });
    el.appendChild(r.el);
    const btn = EL.ui.button('Check', () => r.answered() && (r.grade(), (btn.hidden = true)), 'small primary');
    btn.disabled = true;
    r.el.addEventListener('qchange', () => (btn.disabled = !r.answered()));
    r.el.addEventListener('qsubmit', () => btn.click());
    if (q.type === 'mcq' || q.type === 'tf') btn.hidden = true; // instant on click
    el.appendChild(btn);
    return el;
  };

  R.figure = (b) => {
    const el = h('figure.blk-figure');
    const art = h('div.fig-art', { html: b.source === 'custom' ? EL.sanitizeSvg(b.svg) : b.svg || '' });
    el.appendChild(art);
    if (b.svgNarrow) {
      // optional phone layout: shown instead of svg on narrow screens
      art.classList.add('fig-wide');
      el.appendChild(h('div.fig-art.fig-narrow', { html: b.source === 'custom' ? EL.sanitizeSvg(b.svgNarrow) : b.svgNarrow }));
    }
    if (b.caption) el.appendChild(h('figcaption', { html: EL.inline(b.caption) }));
    return el;
  };

  R.steps = (b) => {
    const el = h('div.blk-steps');
    if (b.title) el.appendChild(h('h4', { html: EL.inline(b.title) }));
    const ol = h('ol.step-list');
    (b.items || []).forEach((raw, i) => {
      const it = typeof raw === 'string' ? { md: raw } : raw || {}; // a plain string is a step's text
      ol.appendChild(h('li', h('span.step-n', String(i + 1)), h('div', it.title ? h('b', { html: EL.inline(it.title) }) : null, h('div.prose', { html: EL.md(it.md || '') }))));
    });
    el.appendChild(ol);
    return el;
  };

  R.reveal = (b) => h('details.blk-reveal', h('summary', { html: EL.icon('chevron') + '<span>' + EL.inline(b.title || 'Dig deeper') + '</span>' }), h('div.prose', { html: EL.md(b.md) }));

  R.compare = (b) => {
    const el = h('div.blk-compare');
    (b.items || []).forEach((it) => el.appendChild(h('div.cmp-col', h('h4', { html: EL.inline(it.title || '') }), h('div.prose', { html: EL.md(it.md) }))));
    return el;
  };

  R.keypoints = (b) => {
    const el = h('div.blk-keypoints');
    el.appendChild(h('div.kp-head', { html: EL.icon('key') + '<span>' + EL.inline(b.title || 'Key points') + '</span>' }));
    el.appendChild(h('ul', (b.items || []).map((t) => h('li', { html: EL.inline(t) }))));
    return el;
  };

  /* {type:'code', lang, code, mark, caption}  or  {type:'code', variants:[{lang, code, mark, label}], defaultLang, caption}
   * Variants show as tabs (VHDL | Verilog…); the learner's choice is remembered site-wide. Until the learner
   * has chosen, the tab named by defaultLang (else the first) is shown. */
  R.code = (b) => {
    const variants = (b.variants && b.variants.length ? b.variants : [{ lang: b.lang, code: b.code, mark: b.mark, label: b.label }])
      .map((v) => Object.assign({}, v, { lang: String(v.lang || ''), code: String(v.code || '') }));
    const pre = h('pre.code');
    const codeEl = h('code');
    pre.appendChild(codeEl);
    const copy = h('button.icon-btn.code-copy', { type: 'button', 'aria-label': 'Copy code', title: 'Copy', html: EL.icon('copy') });
    let cur = 0;
    const show = (i) => {
      cur = i;
      const v = variants[i];
      pre.setAttribute('data-lang', v.lang);
      codeEl.innerHTML = EL.highlight(v.code, v.lang, { mark: v.mark });
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
    };
    copy.onclick = () => EL.ui.copy(variants[cur].code);
    let tabs = [];
    let headLeft;
    if (variants.length > 1) {
      headLeft = h('div.code-tabs', { role: 'tablist', 'aria-label': 'Language' });
      tabs = variants.map((v, i) => {
        const t = h('button.code-tab', { type: 'button', role: 'tab' }, v.label || EL.codeLangName(v.lang));
        t.onclick = () => {
          show(i);
          EL.store.set('codeLang', v.lang.toLowerCase());
          document.dispatchEvent(new CustomEvent('el-code-lang', { detail: v.lang.toLowerCase() }));
        };
        t.onkeydown = (e) => {
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          const k = (i + d + variants.length) % variants.length;
          tabs[k].click();
          tabs[k].focus();
        };
        headLeft.appendChild(t);
        return t;
      });
    } else headLeft = h('span', variants[0].label || EL.codeLangName(variants[0].lang));
    const pick = (lang) => variants.findIndex((v) => v.lang.toLowerCase() === lang);
    const pref = pick(String(EL.store.get('codeLang', '') || ''));
    const dflt = pick(String(b.defaultLang || '').toLowerCase());
    show(pref >= 0 ? pref : dflt >= 0 ? dflt : 0);
    const el = h('figure.blk-code', h('div.code-head', headLeft, copy), pre);
    if (variants.length > 1) {
      const onLang = (e) => {
        if (!el.isConnected) { document.removeEventListener('el-code-lang', onLang); return; }
        const k = pick(e.detail);
        if (k >= 0 && k !== cur) show(k);
      };
      document.addEventListener('el-code-lang', onLang);
    }
    if (b.caption) el.appendChild(h('figcaption', { html: EL.inline(b.caption) }));
    return el;
  };

  R.table = (b) => {
    const t = h('table.md-table');
    if (b.head) t.appendChild(h('thead', h('tr', b.head.map((c) => h('th', { html: EL.inline(String(c)) })))));
    t.appendChild(h('tbody', (b.rows || []).map((r) => h('tr', r.map((c) => h('td', { html: EL.inline(String(c)) }))))));
    const el = h('figure.blk-table', h('div.table-wrap', t));
    if (b.caption) el.appendChild(h('figcaption', { html: EL.inline(b.caption) }));
    return el;
  };

  /** Render all blocks of a lesson into container; mounts sims after insertion. */
  EL.renderBlocks = function (container, blocks, source) {
    const mounts = [];
    (blocks || []).forEach((b, i) => {
      const fn = R[b.type];
      let el;
      try {
        el = fn ? fn(Object.assign({ source }, b)) : h('div.blk-unknown', 'Unknown block type: ' + b.type);
      } catch (e) {
        console.error('Block ' + i + ' failed', e);
        el = h('div.blk-unknown', 'This part of the lesson could not be shown (' + e.message + ').');
      }
      el.classList.add('blk');
      container.appendChild(el);
      if (el._mount) mounts.push(el._mount);
    });
    mounts.forEach((m) => m());
  };

  /** Glossary tooltips: clicking a [[term]] link shows the definition. */
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a.gloss');
    if (!a) return;
    e.preventDefault();
    const term = a.dataset.term;
    const g = EL.registry.glossary[term.toLowerCase()];
    document.querySelectorAll('.gloss-pop').forEach((p) => p.remove());
    const pop = h('div.gloss-pop', { role: 'tooltip' });
    pop.innerHTML = g
      ? '<b>' + EL.util.esc(g.term) + '</b><div>' + EL.md(g.def) + '</div><a href="#glossary" class="small">Open glossary</a>'
      : '<b>' + EL.util.esc(term) + '</b><div class="muted">No glossary entry yet.</div>';
    document.body.appendChild(pop);
    const r = a.getBoundingClientRect();
    const pw = Math.min(320, window.innerWidth - 24);
    pop.style.width = pw + 'px';
    pop.style.left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left + window.scrollX)) + 'px';
    pop.style.top = r.bottom + window.scrollY + 6 + 'px';
    const close = (ev) => {
      if (ev.target.closest && ev.target.closest('.gloss-pop') && !ev.target.closest('a')) return;
      pop.remove();
      document.removeEventListener('mousedown', close, true);
    };
    setTimeout(() => document.addEventListener('mousedown', close, true), 0);
  });
})();
