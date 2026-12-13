/* Electronics Online — Content Studio: write lessons, quizzes, practice generators and tests in the
 * browser. Work is kept in this browser (localStorage key "el.custom") and can be exported as a .js
 * content file that drops straight into content/ to become part of the site for everyone.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  const R = EL.registry;

  /* Stored as {version:1, lessons:{id:def}, exercises:{}, tests:{}, subcategories:{}, tomb:{}}.
   * Every lesson, practice set and test carries `updated` (ms). `tomb` records deletions as
   * {'lessons/<id>': ms} so that js/core/sync.js can merge Studio work from another device without
   * bringing deleted items back. Every save emits 'studio'. */
  const KEY = 'custom';
  const KINDS = ['lessons', 'exercises', 'tests'];
  const emptyStore = () => ({ version: 1, lessons: {}, exercises: {}, tests: {}, subcategories: {}, tomb: {} });
  const load = () => {
    const s = Object.assign(emptyStore(), EL.store.get(KEY, {}));
    if (!s.tomb || typeof s.tomb !== 'object') s.tomb = {};
    return s;
  };
  const save = (s) => {
    // a deletion record is dropped once the item is saved again under the same id
    if (s.tomb) {
      KINDS.forEach((kind) => Object.keys(s[kind] || {}).forEach((id) => {
        const k = kind + '/' + id;
        if (k in s.tomb && (Number(s[kind][id].updated) || 0) > Number(s.tomb[k])) delete s.tomb[k];
      }));
    }
    EL.store.set(KEY, s);
    EL.emit('studio', s);
  };
  R.originals = R.originals || {};

  /* ------------------------------------------------------- registration */
  function registerSub(s) {
    if (!R.subcategories[s.id]) EL.subcategory(s.category, { id: s.id, title: s.title, blurb: s.blurb || '', topics: [] });
  }
  function registerLesson(def) {
    if (R.lessons[def.id] && R.lessons[def.id].source !== 'custom') R.originals[def.id] = R.lessons[def.id];
    EL._setSource('custom');
    EL.lesson(JSON.parse(JSON.stringify(def)));
    EL._setSource('built-in');
  }
  function registerExercise(def) {
    EL._setSource('custom');
    EL.exercise(JSON.parse(JSON.stringify(def)));
    EL._setSource('built-in');
  }
  function registerTest(def) {
    EL._setSource('custom');
    EL.test(JSON.parse(JSON.stringify(def)));
    EL._setSource('built-in');
  }
  function unregister(kind, id) {
    if (kind === 'lessons') {
      delete R.lessons[id];
      if (R.originals[id]) {
        R.lessons[id] = R.originals[id];
        delete R.originals[id];
      } else {
        Object.values(R.subcategories).forEach((s) => {
          const i = s.topics.findIndex((t) => t.id === id && !t.planned);
          // remove topics that only existed because of the custom lesson
          if (i >= 0 && s.topics[i].custom) s.topics.splice(i, 1);
        });
      }
    } else if (kind === 'exercises') delete R.exercises[id];
    else if (kind === 'tests') delete R.tests[id];
  }

  EL.studio = {
    loadCustom() {
      const s = load();
      try {
        Object.values(s.subcategories).forEach(registerSub);
        Object.values(s.lessons).forEach((l) => {
          const existedAsTopic = Object.values(R.subcategories).some((sub) => sub.topics.some((t) => t.id === l.id));
          registerLesson(l);
          if (!existedAsTopic) {
            const sub = R.subcategories[l.subcategory];
            const t = sub && sub.topics.find((x) => x.id === l.id);
            if (t) t.custom = true;
          }
        });
        Object.values(s.exercises).forEach(registerExercise);
        Object.values(s.tests).forEach(registerTest);
      } catch (e) {
        console.error('Custom content could not be loaded', e);
      }
    },
    store: load,
    /** The stored Studio work: {version, lessons, exercises, tests, subcategories, tomb}. */
    data: load,
    /**
     * Take merged Studio work in (from js/core/sync.js): saves it, registers new and changed items,
     * removes deleted ones from the course, and emits 'content' when the course changed.
     */
    replaceStore(next) {
      if (!next || typeof next !== 'object') return false;
      const before = load();
      const s = Object.assign(emptyStore(), next);
      KINDS.concat('subcategories').forEach((k) => { if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}; });
      if (!s.tomb || typeof s.tomb !== 'object') s.tomb = {};
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      let changed = false;
      try {
        Object.values(s.subcategories).forEach((x) => { if (x && x.id && x.category) registerSub(x); });
        KINDS.forEach((kind) => {
          Object.keys(before[kind]).forEach((id) => {
            if (!s[kind][id]) { unregister(kind, id); changed = true; }
          });
          Object.keys(s[kind]).forEach((id) => {
            const def = s[kind][id];
            if (!def || typeof def !== 'object' || def.id !== id) { delete s[kind][id]; return; }
            if (before[kind][id] && same(before[kind][id], def)) return;
            changed = true;
            if (kind === 'lessons') {
              const existedAsTopic = Object.values(R.subcategories).some((sub) => sub.topics.some((t) => t.id === id));
              registerLesson(def);
              if (!existedAsTopic) {
                const sub = R.subcategories[def.subcategory];
                const t = sub && sub.topics.find((x) => x.id === id);
                if (t) t.custom = true;
              }
            } else if (kind === 'exercises') registerExercise(def);
            else registerTest(def);
          });
        });
      } catch (e) {
        console.error('Merged Studio content could not be loaded', e);
      }
      save(s);
      if (changed) EL.emit('content');
      return changed;
    },
  };

  /* -------------------------------------------------------- export text */
  function exportJs(items) {
    const lines = ['/* Exported from the Electronics Online Content Studio on ' + new Date().toISOString().slice(0, 10) + '.\n * Save as content/custom/<name>.js and add that path to content/manifest.js. */'];
    (items.subcategories || []).forEach((s) => lines.push('EL.subcategory(' + JSON.stringify(s.category) + ', ' + JSON.stringify({ id: s.id, title: s.title, blurb: s.blurb || '', topics: [] }, null, 2) + ');'));
    (items.lessons || []).forEach((l) => lines.push('EL.lesson(' + JSON.stringify(clean(l), null, 2) + ');'));
    (items.exercises || []).forEach((x) => lines.push('EL.exercise(' + JSON.stringify(clean(x), null, 2) + ');'));
    (items.tests || []).forEach((t) => lines.push('EL.test(' + JSON.stringify(clean(t), null, 2) + ');'));
    return lines.join('\n\n') + '\n';
  }
  function clean(d) {
    const c = JSON.parse(JSON.stringify(d));
    delete c.source;
    delete c.updated;
    return c;
  }

  /** Parse an exported .js or .json file without executing it. */
  function parseImport(text) {
    const out = { lessons: [], exercises: [], tests: [], subcategories: [] };
    const t = text.trim();
    if (t.startsWith('{')) {
      const d = JSON.parse(t);
      if (d.kind === 'progress') throw new Error('That is a progress backup — import it from the Progress page.');
      if (d.lessons || d.exercises || d.tests) {
        out.lessons = Object.values(d.lessons || {});
        out.exercises = Object.values(d.exercises || {});
        out.tests = Object.values(d.tests || {});
        out.subcategories = Object.values(d.subcategories || {});
      } else if (d.blocks) out.lessons.push(d);
      else if (d.template) out.exercises.push(d);
      return out;
    }
    // EL.lesson({...}); blocks written by exportJs (JSON inside)
    const re = /EL\.(lesson|exercise|test|subcategory)\(\s*(?:("[\w-]+")\s*,\s*)?/g;
    let m;
    while ((m = re.exec(text))) {
      const start = re.lastIndex;
      let depth = 0;
      let inStr = false;
      let end = -1;
      for (let i = start; i < text.length; i++) {
        const c = text[i];
        if (inStr) {
          if (c === '\\') i++;
          else if (c === '"') inStr = false;
          continue;
        }
        if (c === '"') inStr = true;
        else if (c === '{') depth++;
        else if (c === '}') {
          depth--;
          if (depth === 0) { end = i + 1; break; }
        }
      }
      if (end < 0) break;
      const obj = JSON.parse(text.slice(start, end));
      if (m[1] === 'subcategory') out.subcategories.push(Object.assign({ category: JSON.parse(m[2]) }, obj));
      else out[m[1] + 's'].push(obj);
      re.lastIndex = end;
    }
    if (!out.lessons.length && !out.exercises.length && !out.tests.length && !out.subcategories.length) throw new Error('No Studio content found in this file. Only files exported from the Studio (plain data) can be imported.');
    return out;
  }

  /* ------------------------------------------------------------- pages */
  EL.pages.studio = function (view, arg) {
    view.classList.add('studio');
    if (!arg) return dashboard(view);
    const m = arg.match(/^(lesson|exercise|test)-(.+)$/);
    if (m) {
      if (m[1] === 'lesson') return lessonEditor(view, m[2]);
      if (m[1] === 'exercise') return exerciseEditor(view, m[2]);
      if (m[1] === 'test') return testEditor(view, m[2]);
    }
    if (arg === 'new-lesson') return lessonEditor(view, null);
    if (arg === 'new-exercise') return exerciseEditor(view, null);
    if (arg === 'new-test') return testEditor(view, null);
    EL.pages.notfound(view, 'studio-' + arg);
  };

  function dashboard(view) {
    view.dataset.title = 'Content Studio';
    const s = load();
    view.appendChild(h('header.page-head', h('h1', 'Content Studio'), h('p.lead', 'Add your own lessons, quizzes, practice problems and tests — no code needed. Everything you create here appears in the course straight away for you, and can be exported as a file to add to the site permanently.')));
    view.appendChild(h('div.btn-row.studio-actions',
      h('a.btn.btn-primary', { href: '#studio-new-lesson', html: EL.icon('plus') + '<span>New lesson</span>' }),
      h('a.btn', { href: '#studio-new-exercise', html: EL.icon('pencil') + '<span>New practice set</span>' }),
      h('a.btn', { href: '#studio-new-test', html: EL.icon('clipboard') + '<span>New test</span>' }),
      EL.ui.button('Import file', importFile, '', 'upload'),
      EL.ui.button('Export everything', () => {
        const all = { lessons: Object.values(s.lessons), exercises: Object.values(s.exercises), tests: Object.values(s.tests), subcategories: Object.values(s.subcategories) };
        if (!all.lessons.length && !all.exercises.length && !all.tests.length) return EL.ui.toast('Nothing to export yet');
        EL.ui.exportDialog('Export all Studio content', 'studio-content.js', exportJs(all), 'Save as content/custom/studio-content.js and add it to content/manifest.js to publish it for every visitor. You can also import this file into the Studio in another browser.');
      }, '', 'download')));

    const sec = (title, items, kind, render) => {
      const box = h('section.studio-sec', h('h2', title));
      if (!items.length) box.appendChild(h('p.muted', 'None yet.'));
      const list = h('div.studio-list');
      items.forEach((it) => list.appendChild(render(it)));
      box.appendChild(list);
      view.appendChild(box);
    };
    const row = (kind, it, title, meta, viewHref) =>
      h('div.studio-item',
        h('div', h('b', title), h('span.muted.small', meta)),
        h('div.studio-item-btns',
          viewHref ? h('a.btn.btn-small', { href: viewHref, html: EL.icon('eye') + '<span>View</span>' }) : null,
          h('a.btn.btn-small', { href: '#studio-' + kind + '-' + it.id, html: EL.icon('edit') + '<span>Edit</span>' }),
          EL.ui.button('Export', () => EL.ui.exportDialog('Export ' + title, it.id + '.js', exportJs({ [kind + 's']: [it], subcategories: kind === 'lesson' && s.subcategories[it.subcategory] ? [s.subcategories[it.subcategory]] : [] })), 'small ghost', 'download'),
          EL.ui.button('Delete', async () => {
            if (!(await EL.ui.confirm('Delete “' + title + '”?', R.originals[it.id] ? 'Your edited copy is removed and the original lesson comes back.' : 'This removes it from this browser. Export it first if you want to keep a copy.', 'Delete', true))) return;
            const st = load();
            delete st[kind + 's'][it.id];
            st.tomb[kind + 's/' + it.id] = Date.now(); // keeps it deleted on your other devices
            save(st);
            unregister(kind + 's', it.id);
            EL.emit('content');
            EL.router.render();
          }, 'small danger', 'trash')));

    sec('Your lessons', Object.values(s.lessons), 'lesson', (l) => row('lesson', l, l.title, ((R.subcategories[l.subcategory] || {}).title || 'No subcategory') + ' · ' + (l.blocks || []).length + ' blocks · ' + (l.quiz || []).length + ' quiz question' + ((l.quiz || []).length === 1 ? '' : 's') + (R.originals[l.id] ? ' · overrides a built-in lesson' : ''), '#lesson-' + l.id));
    sec('Your practice sets', Object.values(s.exercises), 'exercise', (x) => row('exercise', x, x.title, (R.subcategories[x.subcategory] || {}).title || '', '#practice-' + x.id));
    sec('Your tests', Object.values(s.tests), 'test', (t) => row('test', t, t.title, t.count + ' questions · ' + t.minutes + ' min', '#test-' + t.id));

    view.appendChild(h('section.studio-sec.prose', { html: EL.md(
      '## Tips\n\n' +
      '- To **change a built-in lesson**, open it and choose *Edit a copy in the Studio* at the bottom. Your copy replaces it in this browser; deleting the copy brings the original back.\n' +
      '- Lessons can use any animation or interactive from the [Simulators](#sims) page through a *Simulation* block.\n' +
      '- Practice sets use templates: give variables and a formula for the answer, and every problem gets fresh numbers.\n' +
      '- Guided labs and brand-new animations need code: see `docs/ADDING-CONTENT.md` in the project.'
    ) }));
  }

  async function importFile() {
    const f = await EL.ui.pickFile('.js,.json,.txt');
    if (!f) return;
    try {
      const d = parseImport(f.text);
      const st = load();
      const now = Date.now();
      // an import counts as a new edit, so it wins over older copies on other devices
      d.lessons.concat(d.exercises, d.tests).forEach((x) => { if (x && typeof x === 'object') x.updated = now; });
      d.subcategories.forEach((x) => { st.subcategories[x.id] = x; registerSub(x); });
      d.lessons.forEach((x) => { st.lessons[x.id] = x; registerLesson(x); });
      d.exercises.forEach((x) => { st.exercises[x.id] = x; registerExercise(x); });
      d.tests.forEach((x) => { st.tests[x.id] = x; registerTest(x); });
      save(st);
      EL.emit('content');
      EL.ui.toast('Imported ' + (d.lessons.length + d.exercises.length + d.tests.length) + ' item(s)', 'good');
      EL.router.render();
    } catch (e) {
      EL.ui.toast(e.message, 'bad', 5000);
    }
  }

  /* ------------------------------------------------------ form helpers */
  function field(label, input, help) {
    const id = input.id || (input.id = U.uid('f'));
    return h('div.sf', h('label', { for: id }, label), input, help ? h('span.sf-help', { html: EL.inline(help) }) : null);
  }
  const textInput = (value, ph) => {
    const i = h('input', { type: 'text', placeholder: ph || '' });
    i.value = value == null ? '' : value;
    return i;
  };
  const area = (value, rows = 4, ph) => {
    const t = h('textarea', { rows, placeholder: ph || '' });
    t.value = value == null ? '' : value;
    return t;
  };
  const selectEl = (options, value) => {
    const s = h('select');
    options.forEach(([v, l]) => {
      const o = h('option', { value: v }, l);
      if (String(v) === String(value)) o.selected = true;
      s.appendChild(o);
    });
    return s;
  };
  const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const chunks = (s) => String(s || '').split(/\n\s*---\s*\n/).map((x) => x.trim()).filter(Boolean);

  function subOptions() {
    const out = [];
    R.categories.forEach((c) => c.subcategories.forEach((s) => out.push([s.id, c.title + ' → ' + s.title])));
    out.push(['__new', '+ New subcategory…']);
    return out;
  }

  /* --------------------------------------------------------- questions */
  const QTYPES = [['mcq', 'Multiple choice'], ['multi', 'Select all that apply'], ['tf', 'True / false'], ['numeric', 'Numeric answer'], ['text', 'Short text answer'], ['order', 'Put in order'], ['match', 'Match pairs']];

  /** Editor for one question. Returns {el, get()} */
  function questionEditor(q) {
    if (q && q.type && !QTYPES.some((t) => t[0] === q.type)) {
      const keep = JSON.parse(JSON.stringify(q));
      const note = q.type === 'gen' ? 'A fresh problem from the practice set “' + ((R.exercises[q.exercise] || {}).title || q.exercise) + '” each time. Kept as it is.' : 'This question type (' + q.type + ') is edited in code. Kept as it is.';
      return { el: h('div.qe', h('p.muted.small', note)), get: () => keep };
    }
    const orig = q ? JSON.parse(JSON.stringify(q)) : {};
    q = Object.assign({ type: 'mcq', q: '', choices: ['', '', '', ''], answer: 0, explain: '' }, q || {});
    const el = h('div.qe');
    const type = selectEl(QTYPES, q.type);
    const text = area(q.q, 2, 'The question (markdown, $formulas$ allowed)');
    const body = h('div.qe-body');
    const explain = area(q.explain, 2, 'Explanation shown after answering');
    const hint = textInput(q.hint, 'Optional hint');
    el.append(h('div.sf-row', field('Type', type), field('Hint', hint)), field('Question', text), body, field('Explanation', explain));
    let get = () => ({});
    function drawBody() {
      body.innerHTML = '';
      const t = type.value;
      if (t === 'mcq' || t === 'multi') {
        const ch = area((q.choices || []).join('\n'), 4, 'One choice per line');
        const ans = textInput(t === 'multi' ? [].concat(q.answer || []).map((i) => i + 1).join(', ') : (Number(q.answer) || 0) + 1, t === 'multi' ? 'e.g. 1, 3' : 'e.g. 2');
        body.append(field('Choices', ch, 'One per line. They are shuffled for the learner.'), field(t === 'multi' ? 'Correct choice numbers' : 'Correct choice number', ans, 'Counting from 1 in the list above.'));
        get = () => {
          const choices = lines(ch.value);
          const a = t === 'multi' ? ans.value.split(/[,\s]+/).filter(Boolean).map((x) => Number(x) - 1).filter((x) => x >= 0 && x < choices.length) : Math.max(0, Math.min(choices.length - 1, Number(ans.value) - 1 || 0));
          return { choices, answer: a };
        };
      } else if (t === 'tf') {
        const ans = selectEl([['true', 'True'], ['false', 'False']], String(q.answer === true));
        body.append(field('Correct answer', ans));
        get = () => ({ answer: ans.value === 'true' });
      } else if (t === 'numeric') {
        const ans = textInput(q.answer != null && t === q.type ? q.answer : '', 'e.g. 0.0025 or 2.5m');
        const unit = textInput(q.unit, 'e.g. A');
        const tol = textInput(q.tolerance != null ? q.tolerance * 100 : 2, '2');
        body.append(h('div.sf-row', field('Answer', ans, 'In base units; prefixes like 2.5m are fine.'), field('Unit', unit), field('Tolerance %', tol)));
        get = () => ({ answer: U.parseNum(ans.value, unit.value), unit: unit.value.trim() || undefined, tolerance: (Number(tol.value) || 0) / 100 });
      } else if (t === 'text') {
        const ans = textInput([].concat(q.answer || []).join(', '), 'accepted answers, comma separated');
        body.append(field('Accepted answers', ans, 'Not case-sensitive.'));
        get = () => ({ answer: ans.value.split(',').map((x) => x.trim()).filter(Boolean) });
      } else if (t === 'order') {
        const items = area((q.items || []).join('\n'), 4, 'Items in the CORRECT order, one per line');
        body.append(field('Items (correct order)', items, 'The learner sees them shuffled.'));
        get = () => ({ items: lines(items.value) });
      } else if (t === 'match') {
        const pairs = area((q.pairs || []).map((p) => p[0] + ' = ' + p[1]).join('\n'), 4, 'left = right, one pair per line');
        body.append(field('Pairs', pairs));
        get = () => ({ pairs: lines(pairs.value).map((l) => l.split('=').map((x) => x.trim())).filter((p) => p.length === 2 && p[0] && p[1]) });
      }
    }
    type.addEventListener('change', () => { q = Object.assign(q, { type: type.value }); drawBody(); });
    drawBody();
    return {
      el,
      get() {
        const out = Object.assign(orig.type === type.value ? orig : {}, { type: type.value, q: text.value.trim(), explain: explain.value.trim() || undefined, hint: hint.value.trim() || undefined }, get());
        Object.keys(out).forEach((k) => out[k] === undefined && delete out[k]);
        return out;
      },
    };
  }

  /* ------------------------------------------------------------ blocks */
  const BTYPES = [
    ['text', 'Text'], ['formula', 'Formula'], ['callout', 'Callout box'], ['sim', 'Simulation / animation'], ['example', 'Worked example'],
    ['check', 'Quick-check question'], ['keypoints', 'Key points'], ['steps', 'Numbered process'], ['reveal', 'Dig deeper (collapsible)'],
    ['compare', 'Side-by-side comparison'], ['table', 'Table'], ['code', 'Code listing'], ['figure', 'SVG figure'],
  ];

  function blockEditor(b) {
    const el = h('div.be-fields');
    let get = () => ({});
    const t = b.type;
    if (t === 'text') {
      const md = area(b.md, 6, 'Markdown: **bold**, *italic*, lists, ## headings, $formula$, [[glossary term]]');
      el.append(md);
      get = () => ({ md: md.value });
    } else if (t === 'formula') {
      const tex = textInput(b.tex, 'e.g. X_C = \\frac{1}{2\\pi f C}');
      const cap = textInput(b.caption, 'Caption (optional)');
      const where = area((b.where || []).map((w) => w[0] + ' = ' + w[1]).join('\n'), 3, 'symbol = meaning, one per line');
      const prev = h('div.fx-block.be-preview');
      const upd = () => (prev.innerHTML = EL.fx(tex.value, true));
      tex.addEventListener('input', upd);
      upd();
      el.append(field('Formula', tex, 'Subset of LaTeX: `_{}` `^{}` `\\frac{}{}` `\\sqrt{}` `\\overline{}` `\\Omega` `\\pi`…'), prev, field('Caption', cap), field('Legend', where));
      get = () => ({ tex: tex.value, caption: cap.value || undefined, where: lines(where.value).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }).filter((w) => w[0]) });
    } else if (t === 'callout') {
      const kind = selectEl([['tip', 'Tip'], ['note', 'Note'], ['key', 'Key idea'], ['warning', 'Careful'], ['safety', 'Safety'], ['book', 'In the books']], b.kind || 'note');
      const title = textInput(b.title, 'Title (optional)');
      const md = area(b.md, 3);
      el.append(h('div.sf-row', field('Kind', kind), field('Title', title)), field('Text', md));
      get = () => ({ kind: kind.value, title: title.value || undefined, md: md.value });
    } else if (t === 'sim') {
      const opts = Object.values(R.sims).filter((s) => !s.hidden).sort((a, b2) => a.title.localeCompare(b2.title)).map((s) => [s.id, s.title + ' (' + s.kind + ')']);
      const id = selectEl(opts.length ? opts : [['', 'No simulations available']], b.id);
      const cap = textInput(b.caption, 'Caption (optional)');
      const params = area(b.params ? JSON.stringify(b.params) : '', 2, 'Optional parameters as JSON, e.g. {"R": 1000}');
      el.append(field('Simulation', id), field('Caption', cap), field('Parameters', params, 'Leave empty for defaults.'));
      get = () => {
        let p;
        try { p = params.value.trim() ? JSON.parse(params.value) : undefined; } catch (e) { EL.ui.toast('Parameters are not valid JSON — ignored', 'bad'); }
        return { id: id.value, caption: cap.value || undefined, params: p };
      };
    } else if (t === 'example') {
      const title = textInput(b.title, 'Worked example');
      const prob = area(b.problem, 3, 'The problem');
      const steps = area((b.steps || []).join('\n---\n'), 5, 'Solution steps, separated by a line with ---');
      const ans = textInput(b.answer, 'Final answer');
      el.append(field('Title', title), field('Problem', prob), field('Steps', steps, 'Separate steps with a line containing only `---`.'), field('Answer', ans));
      get = () => ({ title: title.value || undefined, problem: prob.value, steps: chunks(steps.value), answer: ans.value || undefined });
    } else if (t === 'check') {
      const qe = questionEditor(b.question);
      el.append(qe.el);
      get = () => ({ question: qe.get() });
    } else if (t === 'keypoints') {
      const items = area((b.items || []).join('\n'), 4, 'One point per line');
      el.append(items);
      get = () => ({ items: lines(items.value) });
    } else if (t === 'steps') {
      const title = textInput(b.title, 'Title (optional)');
      const items = area((b.items || []).map((i) => (i.title ? i.title + ' :: ' : '') + i.md).join('\n'), 5, 'One step per line. Optional title before ::');
      el.append(field('Title', title), field('Steps', items, 'Format: `Step title :: explanation`'));
      get = () => ({ title: title.value || undefined, items: lines(items.value).map((l) => { const p = l.split('::'); return p.length > 1 ? { title: p[0].trim(), md: p.slice(1).join('::').trim() } : { md: l }; }) });
    } else if (t === 'reveal') {
      const title = textInput(b.title, 'Dig deeper');
      const md = area(b.md, 4);
      el.append(field('Title', title), field('Hidden text', md));
      get = () => ({ title: title.value || undefined, md: md.value });
    } else if (t === 'compare') {
      const it = b.items || [{}, {}];
      const t1 = textInput(it[0] && it[0].title, 'Left title');
      const m1 = area(it[0] && it[0].md, 3);
      const t2 = textInput(it[1] && it[1].title, 'Right title');
      const m2 = area(it[1] && it[1].md, 3);
      el.append(h('div.sf-row', h('div', field('Left', t1), m1), h('div', field('Right', t2), m2)));
      get = () => ({ items: [{ title: t1.value, md: m1.value }, { title: t2.value, md: m2.value }] });
    } else if (t === 'table') {
      const data = area([(b.head || []).join(' | ')].concat((b.rows || []).map((r) => r.join(' | '))).join('\n'), 5, 'First line = header. Separate cells with |');
      const cap = textInput(b.caption, 'Caption (optional)');
      el.append(field('Table', data, 'First line is the header row; cells separated by `|`.'), field('Caption', cap));
      get = () => {
        const ls = lines(data.value).map((l) => l.split('|').map((c) => c.trim()));
        return { head: ls[0] || [], rows: ls.slice(1), caption: cap.value || undefined };
      };
    } else if (t === 'code') {
      const lang = textInput(b.lang, 'vhdl, verilog, c…');
      const code = area(b.code, 8);
      code.classList.add('code-area');
      el.append(field('Language', lang), field('Code', code));
      get = () => ({ lang: lang.value, code: code.value });
    } else if (t === 'figure') {
      const svg = area(b.svg, 6, '<svg viewBox="0 0 200 100">…</svg>');
      svg.classList.add('code-area');
      const cap = textInput(b.caption, 'Caption (optional)');
      el.append(field('SVG markup', svg, 'Scripts and event handlers are removed for safety.'), field('Caption', cap));
      get = () => ({ svg: EL.sanitizeSvg(svg.value), caption: cap.value || undefined });
    } else {
      el.append(h('p.muted.small', 'This block type (' + t + ') is edited in code. It is kept as it is.'));
    }
    const orig = JSON.parse(JSON.stringify(b));
    return { el, get: () => Object.assign({}, orig, { type: t }, get()) };
  }

  /* ---------------------------------------------------- lesson editor */
  function lessonEditor(view, id) {
    const st = load();
    let L = id ? st.lessons[id] : null;
    if (id && !L && EL.studio.pendingCopy && EL.studio.pendingCopy.id === id) L = EL.studio.pendingCopy;
    if (id && !L) return EL.pages.notfound(view, 'studio-lesson-' + id);
    const isNew = !L;
    L = JSON.parse(JSON.stringify(L || { id: '', title: '', subcategory: (R.categories[0] && R.categories[0].subcategories[0] || {}).id, level: 'beginner', minutes: 15, summary: '', objectives: [], references: [], blocks: [{ type: 'text', md: '' }], quiz: [] }));
    view.dataset.title = isNew ? 'New lesson' : 'Edit: ' + L.title;
    view.appendChild(h('nav.crumbs', h('a', { href: '#studio' }, 'Content Studio'), h('span', isNew ? 'New lesson' : L.title)));
    view.appendChild(h('h1', isNew ? 'New lesson' : 'Edit lesson'));

    const form = h('div.studio-form');
    view.appendChild(form);
    const title = textInput(L.title, 'e.g. The Wheatstone bridge');
    const idIn = textInput(L.id, 'auto from title');
    if (!isNew) idIn.readOnly = true;
    title.addEventListener('input', () => { if (isNew && !idIn.dataset.touched) idIn.value = U.slug(title.value); });
    idIn.addEventListener('input', () => (idIn.dataset.touched = '1'));
    const sub = selectEl(subOptions(), L.subcategory);
    const newSubBox = h('div.sf-row.new-sub');
    const newSubCat = selectEl(R.categories.map((c) => [c.id, c.title]), 'analog');
    const newSubTitle = textInput('', 'New subcategory title');
    newSubBox.append(field('In category', newSubCat), field('New subcategory', newSubTitle));
    newSubBox.hidden = true;
    sub.addEventListener('change', () => (newSubBox.hidden = sub.value !== '__new'));
    const level = selectEl([['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], L.level);
    const minutes = textInput(L.minutes, '15');
    const summary = textInput(L.summary, 'One sentence shown on lesson cards');
    const objectives = area((L.objectives || []).join('\n'), 3, 'One objective per line');
    const refs = area((L.references || []).map((r) => r.book + ': ' + (r.where || '')).join('\n'), 2, 'book-id: chapter, one per line (ids: ' + Object.keys(R.books).join(', ') + ')');

    form.append(
      h('section.studio-card', h('h3', 'Basics'),
        h('div.sf-row', field('Title', title), field('Id (used in the address)', idIn, 'Lowercase letters, digits and hyphens. Using the id of a planned topic fills that slot.')),
        h('div.sf-row', field('Subcategory', sub), field('Level', level), field('Minutes', minutes)),
        newSubBox,
        field('Summary', summary),
        h('div.sf-row', field('Objectives', objectives), field('Book references', refs))));

    // blocks
    const blocksBox = h('section.studio-card', h('h3', 'Lesson content'));
    const blockList = h('div.block-list');
    blocksBox.appendChild(blockList);
    const editors = [];
    function addBlock(b, at) {
      const wrap = h('div.be');
      const ed = blockEditor(b);
      const label = (BTYPES.find((x) => x[0] === b.type) || [0, b.type])[1];
      const up = h('button.icon-btn.small', { type: 'button', 'aria-label': 'Move up', html: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 15 6-6 6 6"/></svg>' });
      const dn = h('button.icon-btn.small', { type: 'button', 'aria-label': 'Move down', html: EL.icon('chevronDown') });
      const del = h('button.icon-btn.small', { type: 'button', 'aria-label': 'Delete block', html: EL.icon('trash') });
      const entry = { wrap, ed };
      up.onclick = () => move(entry, -1);
      dn.onclick = () => move(entry, 1);
      del.onclick = () => {
        editors.splice(editors.indexOf(entry), 1);
        wrap.remove();
      };
      wrap.append(h('div.be-head', h('b', label), h('span.be-btns', up, dn, del)), ed.el);
      if (at == null) {
        editors.push(entry);
        blockList.appendChild(wrap);
      }
      return entry;
    }
    function move(entry, d) {
      const i = editors.indexOf(entry);
      const j = i + d;
      if (j < 0 || j >= editors.length) return;
      editors.splice(i, 1);
      editors.splice(j, 0, entry);
      blockList.innerHTML = '';
      editors.forEach((e) => blockList.appendChild(e.wrap));
      entry.wrap.scrollIntoView({ block: 'nearest' });
    }
    (L.blocks || []).forEach((b) => addBlock(b));
    const addSel = selectEl([['', 'Add a block…']].concat(BTYPES), '');
    addSel.addEventListener('change', () => {
      if (!addSel.value) return;
      const e = addBlock({ type: addSel.value });
      addSel.value = '';
      e.wrap.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const f = e.wrap.querySelector('textarea,input');
      if (f) f.focus({ preventScroll: true });
    });
    blocksBox.appendChild(h('div.add-row', addSel));
    form.appendChild(blocksBox);

    // quiz
    const quizBox = h('section.studio-card', h('h3', 'End-of-lesson quiz'), h('p.muted.small', 'Learners complete the lesson by scoring 70 % or more. These questions also join the tests of this subcategory.'));
    const qList = h('div.q-list');
    const qEds = [];
    function addQ(q) {
      const wrap = h('div.be');
      const qe = questionEditor(q);
      const entry = { wrap, qe };
      const del = h('button.icon-btn.small', { type: 'button', 'aria-label': 'Delete question', html: EL.icon('trash') });
      del.onclick = () => { qEds.splice(qEds.indexOf(entry), 1); wrap.remove(); renum(); };
      wrap.append(h('div.be-head', h('b.qn', 'Question'), h('span.be-btns', del)), qe.el);
      qEds.push(entry);
      qList.appendChild(wrap);
      renum();
      return entry;
    }
    const renum = () => qEds.forEach((e, i) => (e.wrap.querySelector('.qn').textContent = 'Question ' + (i + 1)));
    (L.quiz || []).forEach((q) => addQ(q));
    quizBox.append(qList, h('div.add-row', EL.ui.button('Add question', () => { const e = addQ(); e.wrap.querySelector('textarea').focus(); }, 'small', 'plus')));
    form.appendChild(quizBox);

    function collect() {
      let subId = sub.value;
      let newSub = null;
      if (subId === '__new') {
        const t = newSubTitle.value.trim();
        if (!t) throw new Error('Give the new subcategory a title.');
        subId = U.slug(t);
        newSub = { id: subId, title: t, category: newSubCat.value };
      }
      const def = {
        id: (idIn.value.trim() || U.slug(title.value)).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        subcategory: subId,
        title: title.value.trim(),
        summary: summary.value.trim(),
        level: level.value,
        minutes: Number(minutes.value) || 15,
        objectives: lines(objectives.value),
        references: lines(refs.value).map((l) => { const i = l.indexOf(':'); return i > 0 ? { book: l.slice(0, i).trim(), where: l.slice(i + 1).trim() } : { book: l, where: '' }; }),
        blocks: editors.map((e) => e.ed.get()).filter((b) => b.type !== 'sim' || b.id),
        quiz: qEds.map((e) => e.qe.get()).filter((q) => q.q || !QTYPES.some((t) => t[0] === q.type)),
        updated: Date.now(),
      };
      if (!def.title) throw new Error('The lesson needs a title.');
      if (!def.id) throw new Error('The lesson needs an id.');
      return { def, newSub };
    }

    const preview = h('section.studio-preview');
    const actions = h('div.studio-bar',
      EL.ui.button('Save lesson', () => {
        try {
          const { def, newSub } = collect();
          const s2 = load();
          if (isNew && (s2.lessons[def.id] || (R.lessons[def.id] && R.lessons[def.id].source !== 'custom'))) {
            if (R.lessons[def.id] && R.lessons[def.id].source !== 'custom') throw new Error('A built-in lesson already uses the id “' + def.id + '”. Choose another id, or use “Edit a copy” on that lesson.');
            throw new Error('You already have a lesson with the id “' + def.id + '”.');
          }
          if (newSub) { s2.subcategories[newSub.id] = newSub; registerSub(newSub); }
          s2.lessons[def.id] = def;
          save(s2);
          registerLesson(def);
          EL.emit('content');
          EL.studio.pendingCopy = null;
          EL.ui.toast('Lesson saved', 'good');
          location.hash = 'lesson-' + def.id;
        } catch (e) {
          EL.ui.toast(e.message, 'bad', 4500);
        }
      }, 'primary', 'check'),
      EL.ui.button('Preview', () => {
        try {
          const { def } = collect();
          preview.innerHTML = '';
          EL.ui.cleanup();
          preview.appendChild(h('h2', 'Preview'));
          const art = h('article.lesson');
          art.appendChild(h('h1', def.title || 'Untitled'));
          if (def.summary) art.appendChild(h('p.lead', def.summary));
          const body = h('div.lesson-body');
          art.appendChild(body);
          preview.appendChild(art);
          EL.renderBlocks(body, def.blocks, 'custom');
          if (def.quiz.length) {
            const qs = h('section.lesson-quiz', h('h2', 'Lesson quiz'));
            art.appendChild(qs);
            EL.quiz.run(qs, def.quiz, { title: def.title, retry: true });
          }
          preview.scrollIntoView({ behavior: 'smooth' });
        } catch (e) {
          EL.ui.toast(e.message, 'bad');
        }
      }, '', 'eye'),
      h('a.btn.btn-ghost', { href: '#studio' }, 'Cancel'));
    view.append(actions, preview);
  }

  /* -------------------------------------------------- exercise editor */
  function specToText(v) {
    if (Array.isArray(v)) return v.join(', ');
    if (v && v.eseries) return v.eseries + ' ' + v.min + '..' + v.max;
    if (v && v.min != null) return v.min + '..' + v.max + (v.step ? ' step ' + v.step : '');
    return String(v == null ? '' : v);
  }
  function textToSpec(s) {
    s = s.trim();
    let m = s.match(/^(E6|E12|E24)\s+([\d.e+-]+[kKMmunµ]?)\s*\.\.\s*([\d.e+-]+[kKMmunµ]?)$/i);
    if (m) return { eseries: m[1].toUpperCase(), min: U.parseNum(m[2]), max: U.parseNum(m[3]) };
    m = s.match(/^([-\d.e+]+[kKMmunµ]?)\s*\.\.\s*([-\d.e+]+[kKMmunµ]?)(?:\s+step\s+([\d.e+-]+[kKMmunµ]?))?$/i);
    if (m) return { min: U.parseNum(m[1]), max: U.parseNum(m[2]), step: m[3] ? U.parseNum(m[3]) : 1 };
    return s.split(/[,;]\s*/).filter(Boolean).map((x) => (isFinite(U.parseNum(x)) ? U.parseNum(x) : x));
  }

  function exerciseEditor(view, id) {
    const st = load();
    let X = id ? st.exercises[id] : null;
    if (id && !X) return EL.pages.notfound(view, 'studio-exercise-' + id);
    const isNew = !X;
    X = JSON.parse(JSON.stringify(X || {
      id: '', title: '', subcategory: (R.categories[0] && R.categories[0].subcategories[0] || {}).id, difficulty: 1, description: '',
      template: { vars: { V: [5, 9, 12], R: { eseries: 'E12', min: 100, max: 10000 } }, derived: {}, q: 'A {V} V source drives a {R|fmt:Ω} resistor. Find the current.', answer: 'V/R', unit: 'A', tolerance: 0.02, solution: ['$I = V/R$', 'I = {V} / {R} = {I|fmt:A}'], hint: '' },
    }));
    if (isNew) X.template.derived = { I: 'V/R' };
    view.dataset.title = isNew ? 'New practice set' : 'Edit: ' + X.title;
    view.appendChild(h('nav.crumbs', h('a', { href: '#studio' }, 'Content Studio'), h('span', isNew ? 'New practice set' : X.title)));
    view.appendChild(h('h1', isNew ? 'New practice set' : 'Edit practice set'));
    view.appendChild(h('p.lead', 'A practice set is a problem template. Variables get random values each time; the answer is a formula of those variables.'));
    const T = X.template;
    const title = textInput(X.title, 'e.g. Power in a resistor');
    const idIn = textInput(X.id, 'auto from title');
    if (!isNew) idIn.readOnly = true;
    title.addEventListener('input', () => { if (isNew && !idIn.dataset.touched) idIn.value = U.slug(title.value); });
    idIn.addEventListener('input', () => (idIn.dataset.touched = '1'));
    const sub = selectEl(subOptions().filter((o) => o[0] !== '__new'), X.subcategory);
    const lessonSel = selectEl([['', '(none)']].concat(Object.values(R.lessons).map((l) => [l.id, l.title])), X.lesson || '');
    const diff = selectEl([[1, '★ Easy'], [2, '★★ Medium'], [3, '★★★ Hard']], X.difficulty);
    const desc = textInput(X.description, 'Shown on the practice card');
    const vars = area(Object.keys(T.vars || {}).map((k) => k + ' = ' + specToText(T.vars[k])).join('\n'), 4, 'name = 5, 9, 12   or   name = 1..10 step 1   or   name = E12 100..10k');
    const derived = area(Object.keys(T.derived || {}).map((k) => k + ' = ' + T.derived[k]).join('\n'), 2, 'name = formula using the variables');
    const q = area(T.q, 3, 'Question text with {placeholders}');
    const answer = textInput(T.answer, 'Formula, e.g. V/R');
    const unit = textInput(T.unit, 'A');
    const tol = textInput((T.tolerance != null ? T.tolerance : 0.02) * 100, '2');
    const solution = area((T.solution || []).join('\n'), 3, 'Solution lines with {placeholders}');
    const hint = textInput(T.hint, 'Optional hint');
    const form = h('div.studio-form',
      h('section.studio-card', h('h3', 'Basics'),
        h('div.sf-row', field('Title', title), field('Id', idIn)),
        h('div.sf-row', field('Subcategory', sub), field('Related lesson', lessonSel), field('Difficulty', diff)),
        field('Description', desc)),
      h('section.studio-card', h('h3', 'Problem template'),
        h('div.sf-row', field('Variables', vars, 'A list picks one value; `a..b step s` picks from a range; `E12 100..10k` picks a standard resistor value.'), field('Derived values', derived, 'Computed from the variables, usable in the text and the answer.')),
        field('Question', q, 'Use `{V}` for a value, `{R|fmt:Ω}` for engineering format with a unit, `{x|sig:3}` for 3 significant figures.'),
        h('div.sf-row', field('Answer formula', answer, 'Operators `+ - * / ^`, functions `sqrt log ln exp sin cos tan`, constant `pi`.'), field('Answer unit', unit), field('Tolerance %', tol)),
        field('Worked solution', solution, 'One line per step; placeholders work here too.'),
        field('Hint', hint)));
    view.appendChild(form);
    const sample = h('div.sample-box');

    function collect() {
      const v = {};
      lines(vars.value).forEach((l) => { const i = l.indexOf('='); if (i > 0) v[l.slice(0, i).trim()] = textToSpec(l.slice(i + 1)); });
      const d = {};
      lines(derived.value).forEach((l) => { const i = l.indexOf('='); if (i > 0) d[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
      const def = {
        id: (idIn.value.trim() || U.slug(title.value)).toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        subcategory: sub.value,
        lesson: lessonSel.value || undefined,
        title: title.value.trim(),
        description: desc.value.trim() || undefined,
        difficulty: Number(diff.value) || 1,
        template: { vars: v, derived: d, q: q.value, answer: answer.value.trim(), unit: unit.value.trim() || undefined, tolerance: (Number(tol.value) || 0) / 100, solution: lines(solution.value), hint: hint.value.trim() || undefined },
        updated: Date.now(),
      };
      if (!def.title) throw new Error('The practice set needs a title.');
      if (!def.template.answer) throw new Error('Give an answer formula.');
      return def;
    }
    function test() {
      sample.innerHTML = '';
      try {
        const def = collect();
        for (let k = 0; k < 3; k++) {
          const p = EL.quiz.generate(def, Math.floor(Math.random() * 1e9));
          if (!isFinite(p.answer)) throw new Error('The answer formula did not give a number.');
          sample.appendChild(h('div.sample', h('div', { html: EL.md(p.q) }), h('div.muted.small', { html: 'Answer: <b>' + esc(U.fmt(p.answer, p.unit || '', { digits: 4 })) + '</b>' })));
        }
      } catch (e) {
        sample.appendChild(h('div.q-feedback.bad', 'Problem: ' + e.message));
      }
    }
    view.append(h('div.studio-bar',
      EL.ui.button('Save practice set', () => {
        try {
          const def = collect();
          EL.quiz.generate(def, 1);
          const s2 = load();
          if (isNew && (s2.exercises[def.id] || R.exercises[def.id])) throw new Error('The id “' + def.id + '” is already used.');
          s2.exercises[def.id] = def;
          save(s2);
          registerExercise(def);
          EL.emit('content');
          EL.ui.toast('Practice set saved', 'good');
          location.hash = 'practice-' + def.id;
        } catch (e) {
          EL.ui.toast(e.message, 'bad', 4500);
        }
      }, 'primary', 'check'),
      EL.ui.button('Try 3 sample problems', test, '', 'shuffle'),
      h('a.btn.btn-ghost', { href: '#studio' }, 'Cancel')), sample);
  }

  /* ------------------------------------------------------ test editor */
  function testEditor(view, id) {
    const st = load();
    let T = id ? st.tests[id] : null;
    if (id && !T) return EL.pages.notfound(view, 'studio-test-' + id);
    const isNew = !T;
    T = JSON.parse(JSON.stringify(T || { id: '', title: '', category: 'analog', description: '', count: 15, minutes: 20, pass: 70, sources: { subcategories: [], perExercise: 1 } }));
    view.dataset.title = isNew ? 'New test' : 'Edit: ' + T.title;
    view.appendChild(h('nav.crumbs', h('a', { href: '#studio' }, 'Content Studio'), h('span', isNew ? 'New test' : T.title)));
    view.appendChild(h('h1', isNew ? 'New test' : 'Edit test'));
    const title = textInput(T.title, 'e.g. Weekly review');
    const desc = textInput(T.description, 'Short description');
    const count = textInput(T.count, '15');
    const minutes = textInput(T.minutes, '20');
    const pass = textInput(T.pass, '70');
    const per = textInput((T.sources && T.sources.perExercise) || 1, '1');
    const picks = h('div.sub-picks');
    const chosen = new Set((T.sources && T.sources.subcategories) || []);
    R.categories.forEach((c) => {
      picks.appendChild(h('b.small', c.title));
      c.subcategories.forEach((s) => {
        const n = EL.q.lessonsIn(s.id).length;
        const t = EL.ui.toggle({ label: s.title + (n ? ' (' + n + ' lessons)' : ' (no lessons yet)'), value: chosen.has(s.id), onChange: (v) => (v ? chosen.add(s.id) : chosen.delete(s.id)) });
        picks.appendChild(t);
      });
    });
    view.appendChild(h('div.studio-form',
      h('section.studio-card', h('h3', 'Test'), h('div.sf-row', field('Title', title), field('Description', desc)),
        h('div.sf-row', field('Questions per sitting', count), field('Time limit (minutes)', minutes), field('Pass mark %', pass), field('Generated problems per practice set', per))),
      h('section.studio-card', h('h3', 'Draw questions from'), picks)));
    view.appendChild(h('div.studio-bar',
      EL.ui.button('Save test', () => {
        const def = {
          id: T.id || U.slug(title.value) || 'test-' + Date.now(),
          title: title.value.trim(),
          description: desc.value.trim(),
          count: Number(count.value) || 15,
          minutes: Number(minutes.value) || 20,
          pass: Number(pass.value) || 70,
          sources: { subcategories: Array.from(chosen), perExercise: Number(per.value) || 0 },
          updated: Date.now(),
        };
        if (!def.title) return EL.ui.toast('The test needs a title', 'bad');
        if (!chosen.size) return EL.ui.toast('Choose at least one subcategory', 'bad');
        const firstSub = R.subcategories[def.sources.subcategories[0]];
        def.category = firstSub ? firstSub.category : 'analog';
        def.subcategory = firstSub ? firstSub.id : undefined;
        const s2 = load();
        if (isNew && (s2.tests[def.id] || R.tests[def.id])) def.id += '-' + Date.now().toString(36);
        s2.tests[def.id] = def;
        save(s2);
        registerTest(def);
        EL.ui.toast('Test saved', 'good');
        location.hash = 'test-' + def.id;
      }, 'primary', 'check'),
      h('a.btn.btn-ghost', { href: '#studio' }, 'Cancel')));
  }

  /* -------------- "Edit a copy" link at the bottom of built-in lessons */
  EL.on('route', (r) => {
    if (r.page !== 'lesson' || !EL.settings.get('showStudio')) return;
    const L = R.lessons[r.arg];
    const foot = document.querySelector('.lesson-foot');
    if (!L || !foot) return;
    const btn = L.source === 'custom'
      ? h('a.link-btn', { href: '#studio-lesson-' + L.id, html: EL.icon('edit') + ' Edit this lesson in the Studio' })
      : h('button.link-btn', { type: 'button', html: EL.icon('edit') + ' Edit a copy in the Studio' });
    if (L.source !== 'custom') {
      btn.onclick = () => {
        const copy = JSON.parse(JSON.stringify(L));
        delete copy.source;
        EL.studio.pendingCopy = copy;
        location.hash = 'studio-lesson-' + L.id;
      };
    }
    foot.appendChild(h('div.studio-edit-link', btn));
  });
})();
