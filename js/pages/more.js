/* Electronics Online — glossary, progress, settings, about/roadmap and search pages. */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  const P = EL.pages;
  const R = EL.registry;

  /* ------------------------------------------------------------ glossary */
  P.glossary = function (view) {
    view.appendChild(h('header.page-head', h('h1', 'Glossary'), h('p.lead', 'Plain-language definitions of the terms used across the course. Underlined terms inside lessons open these definitions.')));
    const input = h('input.q-input', { type: 'search', placeholder: 'Filter terms…', 'aria-label': 'Filter glossary' });
    let cat = 'all';
    const seg = EL.ui.segmented({ label: '', options: [['all', 'All']].concat(R.categories.map((c) => [c.id, c.title])), value: 'all', onChange: (v) => { cat = v; draw(); } });
    view.appendChild(h('div.filter-row', input, seg));
    const letters = h('nav.az');
    const list = h('dl.glossary');
    view.append(letters, list);
    function draw() {
      const q = input.value.trim().toLowerCase();
      const items = Object.values(R.glossary)
        .filter((g) => !g.alias && (cat === 'all' || !g.category || g.category === cat))
        .filter((g) => !q || g.term.toLowerCase().includes(q) || String(g.def).toLowerCase().includes(q))
        .sort((a, b) => a.term.localeCompare(b.term));
      list.innerHTML = '';
      letters.innerHTML = '';
      let L = '';
      items.forEach((g) => {
        const first = g.term[0].toUpperCase();
        if (first !== L) {
          L = first;
          const id = 'gl-' + (/[A-Z]/.test(L) ? L : 'num');
          list.appendChild(h('div.gl-letter', { id }, L));
          const a = h('a', { href: '#glossary' }, L);
          a.onclick = (e) => {
            e.preventDefault();
            document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
          };
          letters.appendChild(a);
        }
        const dd = h('dd', { html: EL.md(g.def) });
        if (g.see) {
          const L2 = R.lessons[g.see];
          if (L2) dd.appendChild(h('a.small', { href: '#lesson-' + g.see }, 'Lesson: ' + L2.title));
        }
        list.append(h('dt', { id: 'term-' + U.slug(g.term) }, g.term, g.symbol ? h('span.gl-sym', { html: EL.fx(g.symbol) }) : null, g.unit ? h('span.gl-unit', g.unit) : null), dd);
      });
      if (!items.length) list.appendChild(h('p.muted', 'No terms match.'));
    }
    input.addEventListener('input', U.debounce(draw, 100));
    draw();
    if (EL.glossaryFocus) {
      const el = document.getElementById('term-' + U.slug(EL.glossaryFocus));
      EL.glossaryFocus = null;
      if (el) setTimeout(() => { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); }, 50);
    }
  };

  /* ------------------------------------------------------------ progress */
  P.progress = function (view) {
    const data = EL.progress.data();
    view.appendChild(h('header.page-head', h('h1', 'My progress'), h('p.lead', 'Progress is saved in this browser. To use it on another device, turn on sync in Settings, or move it with a transfer code below.')));
    const lessons = Object.values(R.lessons);
    const done = lessons.filter((l) => EL.progress.isDone(l.id)).length;
    const labsDone = Object.keys(data.labs).filter((k) => data.labs[k].completed).length;
    const testsTaken = Object.values(data.tests).reduce((a, x) => a + x.length, 0);
    const pr = Object.values(data.practice);
    const solved = pr.reduce((a, p) => a + p.correct, 0);
    view.appendChild(h('section.stat-row',
      statBox(done + '/' + lessons.length, 'lessons complete'),
      statBox(labsDone, 'labs complete'),
      statBox(solved, 'practice problems solved'),
      statBox(testsTaken, 'tests taken'),
      statBox(EL.progress.streak(), 'day streak')));
    EL.ext.run('progress', view);

    R.categories.forEach((cat) => {
      const sec = h('section.prog-cat.cat-' + cat.id, h('h2', { html: '<span class="cat-chip"></span>' + esc(cat.title) }));
      cat.subcategories.forEach((sub) => {
        const ls = EL.q.lessonsIn(sub.id);
        if (!ls.length) return;
        const pct = EL.progress.pctFor('sub', sub.id);
        const row = h('details.prog-sub', h('summary', h('span', sub.title), EL.ui.progressBar(pct, sub.title), h('span.num', Math.round(pct) + '%')));
        const ul = h('ul.prog-lessons');
        ls.forEach((l) => {
          const p = EL.progress.lesson(l.id);
          ul.appendChild(h('li', h('span.st', { html: p.completed ? EL.icon('check') : '' }), h('a', { href: '#lesson-' + l.id }, l.title), h('span.muted.small', p.quiz ? 'quiz best ' + p.quiz.best + '%' : p.visited ? 'started' : 'not started')));
        });
        row.appendChild(ul);
        sec.appendChild(row);
      });
      view.appendChild(sec);
    });

    // activity calendar (last 12 weeks)
    const cal = h('div.activity');
    const set = new Set(data.days);
    const d = new Date();
    d.setDate(d.getDate() - 83);
    for (let i = 0; i < 84; i++) {
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      cal.appendChild(h('span' + (set.has(k) ? '.on' : ''), { title: k }));
      d.setDate(d.getDate() + 1);
    }
    view.appendChild(h('section', h('h2', 'Activity, last 12 weeks'), cal));

    const tests = Object.keys(data.tests);
    if (tests.length) {
      const t = h('table.md-table.compact', h('thead', h('tr', h('th', 'Test'), h('th', 'Attempts'), h('th', 'Best'), h('th', 'Last'))));
      const tb = h('tbody');
      tests.forEach((id) => {
        const hist = data.tests[id];
        const T = R.tests[id];
        tb.appendChild(h('tr', h('td', T ? h('a', { href: '#test-' + id }, T.title) : id), h('td.num', String(hist.length)), h('td.num', Math.max(...hist.map((x) => x.pct)) + '%'), h('td.num', hist[hist.length - 1].pct + '%')));
      });
      t.appendChild(tb);
      view.appendChild(h('section', h('h2', 'Tests'), h('div.table-wrap', t)));
    }
    view.appendChild(backupSection());
  };
  function statBox(v, l) {
    return h('div.stat', h('b', String(v)), h('span', l));
  }

  function backupSection() {
    return h('section.backup', h('h2', 'Backup and restore'),
      h('p.muted', 'Export creates a file with your progress, review deck, settings and Content Studio work. Import adds a file\u2019s progress to what is stored in this browser: nothing here is removed.'),
      h('div.btn-row',
        EL.ui.button('Export progress', () => EL.ui.exportDialog('Progress backup', 'electronics-progress.json', EL.progress.export(), 'Save this text as a file, or copy it somewhere safe.'), '', 'download'),
        EL.ui.button('Import progress', async () => {
          const f = await EL.ui.pickFile('.json,.txt');
          if (!f) return;
          try {
            const res = EL.progress.import(f.text);
            EL.ui.toast(res && !res.news.length ? 'Nothing new: this browser already had all of it' : 'Progress added from the file', 'good');
            EL.router.render();
          } catch (e) {
            EL.ui.toast(e.message, 'bad', 4000);
          }
        }, '', 'upload'),
        EL.ui.button('Reset all progress', async () => {
          const synced = EL.sync && EL.sync.isOn && EL.sync.isOn();
          const msg = 'This deletes completed lessons, quiz scores, lab data, test history, practice stats and the review deck in this browser. ' +
            (synced ? 'Sync is on, so your other devices are reset too when they next sync, and so is the copy in your Claude account. ' : '') +
            'It cannot be undone.';
          if (await EL.ui.confirm('Reset progress?', msg, 'Reset', true)) {
            EL.progress.reset();
            EL.ui.toast('Progress reset');
            EL.router.render();
          }
        }, 'danger', 'trash')));
  }

  /* ------------------------------------------------------------ settings */
  function settingsForm() {
    const S = EL.settings;
    const O = S.OPTIONS;
    const form = h('div.settings-form');
    const sec = (title, ...kids) => form.appendChild(h('section.set-sec', h('h3', title), ...kids));
    const seg = (key, label) => EL.ui.segmented({ label, options: O[key], value: S.get(key), onChange: (v) => S.set(key, typeof S.DEFAULTS[key] === 'number' ? Number(v) : v) });
    const tog = (key, label, help) => {
      const t = EL.ui.toggle({ label, value: S.get(key), onChange: (v) => S.set(key, v) });
      if (help) t.appendChild(h('span.ctl-help', help));
      return t;
    };
    sec('Appearance', seg('theme', 'Theme'), seg('fontScale', 'Text size'), seg('lineSpacing', 'Line spacing'),
      seg('pageWidth', 'Page width'), h('p.ctl-help', 'Fit my screen lets pages, circuits and labs grow on big screens and puts the lesson contents beside the text. Reading column keeps every page narrow; Full width uses the whole window.'),
      tog('readableFont', 'High-legibility font', 'Uses Atkinson Hyperlegible for body text.'), tog('sidebar', 'Show the curriculum sidebar on wide screens'));
    sec('Animations', EL.ui.select({ label: 'When an animation appears', options: O.motion, value: S.get('motion'), onChange: (v) => S.set('motion', v) }), seg('animSpeed', 'Default speed'));
    sec('Electronics conventions',
      EL.ui.select({ label: 'Direction of current in animations', options: O.currentFlow, value: S.get('currentFlow'), onChange: (v) => S.set('currentFlow', v) }),
      h('p.ctl-help', 'Grob’s Basic Electronics mostly uses electron flow; Floyd and most engineering texts use conventional current. Animations follow your choice.'),
      EL.ui.select({ label: 'Number format', options: O.notation, value: S.get('notation'), onChange: (v) => S.set('notation', v) }),
      seg('parts', 'Circuit diagrams show'),
      h('p.ctl-help', 'Symbols are what you will meet in books and on schematics. Real components draws each part as it looks on the bench: color-banded resistors, a disc or electrolytic capacitor, cells, a bulb, a meter. You can also switch from the top of any circuit diagram.'));
    sec('Quizzes, practice and tests', EL.ui.select({ label: 'Show quiz feedback', options: O.quizFeedback, value: S.get('quizFeedback'), onChange: (v) => S.set('quizFeedback', v) }),
      tog('showHints', 'Offer hints'), tog('shuffleQuestions', 'Shuffle question order'), tog('testTimer', 'Time limit on tests'), tog('sounds', 'Sound effects'),
      seg('calculator', 'Calculator keystrokes'),
      h('p.ctl-help', 'Questions that need a calculation show how to key it on the site’s engineering calculator, with metric prefixes: after you answer, and in practice and quizzes before you answer too. During a test they appear only in the review.'));
    sec('Course content', tog('showPlanned', 'Show topics planned for later stages'), tog('showStudio', 'Show the Content Studio (add your own lessons)'));
    EL.ext.run('prefs', form, { sec, tog, seg });
    form.appendChild(h('div.btn-row', EL.ui.button('Restore default settings', async () => {
      if (await EL.ui.confirm('Restore defaults?', 'All settings go back to their original values. Your progress is not affected.', 'Restore')) {
        S.reset();
        EL.ui.toast('Settings restored');
        if (EL.router.current && EL.router.current.page === 'prefs') EL.router.render();
      }
    }, 'ghost', 'reset')));
    return form;
  }

  P.prefs = function (view) {
    view.dataset.title = 'Settings';
    view.appendChild(h('header.page-head', h('h1', 'Settings'), h('p.lead', 'Changes apply immediately and are remembered in this browser.')));
    view.appendChild(settingsForm());
    view.appendChild(backupSection());
  };

  /** Slide-over settings panel opened from the gear button. */
  EL.openSettings = function () {
    const existing = document.querySelector('.drawer-settings');
    if (existing) return existing.querySelector('button').focus();
    const back = h('div.panel-back');
    const panel = h('aside.drawer-settings', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Settings' });
    const close = () => {
      panel.classList.remove('open');
      back.classList.remove('open');
      setTimeout(() => { panel.remove(); back.remove(); }, 250);
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => e.key === 'Escape' && close();
    const foot = h('div.ds-foot', h('a.btn.btn-small', { href: '#progress', onclick: close }, 'Progress & backup'), h('a.btn.btn-small', { href: '#about', onclick: close }, 'About & roadmap'));
    EL.ext.run('drawerLinks', foot, close);
    panel.append(h('div.ds-head', h('h2', 'Settings'), h('button.icon-btn', { type: 'button', 'aria-label': 'Close settings', html: EL.icon('x'), onclick: close })), settingsForm(),
      foot);
    back.onclick = close;
    document.body.append(back, panel);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => { panel.classList.add('open'); back.classList.add('open'); panel.querySelector('button').focus(); });
  };

  /* --------------------------------------------------------------- about */
  P.about = function (view) {
    view.appendChild(h('header.page-head', h('h1', 'About & roadmap'), h('p.lead', 'Electronics Online is a self-study course in analog and digital electronics. It was built in stages: the learning platform first, then the rest of the analog and digital curriculum mapped from the books, with a logic circuit builder, a CPU simulator and an HDL simulator along the way, then offline use, a review deck and certificates, then calculator skills, taught on the site’s own engineering calculator, then the topics that four more books add, from practical bench skills to microcontrollers, and then a review of the whole course together with an analog circuit builder. The stages below say what each one delivered.')));
    const stages = EL.roadmap || [];
    const rm = h('ol.roadmap');
    stages.forEach((s) => rm.appendChild(h('li.rm-' + (s.status || 'planned'), h('div.rm-head', h('b', s.title), h('span.badge' + (s.status === 'done' ? '.badge-good' : s.status === 'current' ? '.badge-accent' : ''), s.status === 'done' ? 'Delivered' : s.status === 'current' ? 'In progress' : 'Planned')), h('div.prose', { html: EL.md(s.md) }))));
    view.appendChild(h('section', h('h2', 'Stages'), rm));
    const bl = h('ul.book-refs');
    Object.values(R.books).forEach((b) => bl.appendChild(h('li', h('b', b.title), ' — ', b.authors, b.publisher ? ', ' + b.publisher : '', h('br'), h('span.muted.small', b.covers || ''))));
    view.appendChild(h('section', h('h2', 'Source books'), h('p.muted', 'The lessons are original text, written for this site and organized around these books. The books are the sources of the chapter references: each lesson lists the chapters to read for more depth.'), bl));
    view.appendChild(h('section.prose', { html: EL.md(
      '## Adding new material\n\n' +
      'There are two ways to extend the course:\n\n' +
      '1. **In the browser** — open the [Content Studio](#studio) to write lessons, quizzes and practice problems without code. They are saved in this browser and can be exported as a file to share or to add to the site permanently.\n' +
      '2. **As files** — drop a new `.js` file into the `content/` folder and list it in `content/manifest.js`. The guide in `docs/ADDING-CONTENT.md` describes every lesson block, question type, lab step and simulation hook.'
    ) }));
    const w = R.warnings;
    if (w.length) view.appendChild(h('details.warnings', h('summary', w.length + ' content warning(s) for authors'), h('ul', w.map((x) => h('li.small', x)))));
    view.appendChild(h('p.muted.small', 'Version ' + EL.version));
  };

  /* -------------------------------------------------------------- search */
  P.search = function (view) {
    const q = EL.searchQuery || '';
    view.appendChild(h('header.page-head', h('h1', 'Search')));
    const input = h('input.q-input.big', { type: 'search', value: q, placeholder: 'Search the course', 'aria-label': 'Search the course' });
    const out = h('div.search-page');
    view.append(input, out);
    const draw = () => {
      EL.searchQuery = input.value;
      out.innerHTML = '';
      const hits = EL.search(input.value);
      if (input.value.trim().length < 2) return out.appendChild(h('p.muted', 'Type at least two letters.'));
      if (!hits.length) return out.appendChild(h('p.muted', 'No results.'));
      hits.slice(0, 60).forEach((r) => {
        const a = h('a.search-hit', { href: '#' + r.href }, h('span.sr-kind', r.kind), h('b', r.title), r.sub ? h('span.muted', String(r.sub).replace(/[*_`$#>\[\]]/g, '').slice(0, 160)) : null);
        if (r.term) a.onclick = () => (EL.glossaryFocus = r.term);
        out.appendChild(a);
      });
    };
    input.addEventListener('input', U.debounce(draw, 120));
    draw();
    setTimeout(() => input.focus(), 30);
  };
})();
