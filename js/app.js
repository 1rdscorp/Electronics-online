/* Electronics Online — application shell: router, header, sidebar curriculum tree, search. */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  EL.pages = EL.pages || {};

  /* ---------------------------------------------------------------- router
   * Routes are plain hashes (#lesson-ohms-law) so links work everywhere,
   * including hosts that only pass simple #names through. */
  const PREFIXES = ['lesson', 'lab', 'test', 'practice', 'sim', 'cat', 'sub', 'studio'];
  const TITLES = { home: 'Home', learn: 'Courses', labs: 'Guided labs', practice: 'Practice', tests: 'Tests', sims: 'Simulators', builder: 'Logic circuit builder', circuits: 'Analog circuit builder', tools: 'Tools', cpu: 'CPU simulator', hdl: 'HDL simulator', multimeter: 'Multimeter bench', breadboard: 'Breadboard bench', glossary: 'Glossary', progress: 'My progress', studio: 'Content Studio', prefs: 'Settings', about: 'About & roadmap', search: 'Search' };

  function parse(hash) {
    const raw = decodeURIComponent(String(hash || '').replace(/^#/, '')) || 'home';
    for (const p of PREFIXES) if (raw.startsWith(p + '-')) return { page: p, arg: raw.slice(p.length + 1), raw };
    return { page: raw, arg: null, raw };
  }

  EL.router = {
    current: null,
    prefixes: PREFIXES,   // modules may push a new 'name' for #name-<arg> routes
    titles: TITLES,       // page -> document title
    groups: null,         // page -> header nav item to highlight (set below)
    go(hash) {
      if (('#' + hash).replace('##', '#') === location.hash) EL.router.render();
      else location.hash = hash;
    },
    render() {
      const r = parse(location.hash);
      EL.router.current = r;
      EL.ui.cleanup();
      document.querySelectorAll('.gloss-pop').forEach((p) => p.remove());
      document.body.classList.remove('drawer-open', 'has-maxed');
      const view = document.getElementById('view');
      view.innerHTML = '';
      delete view.dataset.title;
      view.className = 'view page-' + r.page;
      const fn = EL.pages[r.page];
      try {
        if (fn) fn(view, r.arg);
        else EL.pages.notfound(view, r.raw);
      } catch (e) {
        console.error(e);
        view.innerHTML = '';
        view.appendChild(h('div.empty', h('h2', 'Something went wrong'), h('p', e.message), h('a.btn', { href: '#home' }, 'Go home')));
      }
      const t = view.dataset.title || TITLES[r.page] || '';
      document.title = (t ? t + ' · ' : '') + 'Electronics Online';
      updateNav(r);
      window.scrollTo(0, 0);
      const main = document.getElementById('view');
      if (main && document.activeElement && document.activeElement !== document.body && !document.getElementById('topbar').contains(document.activeElement)) main.focus({ preventScroll: true });
      EL.emit('route', r);
    },
  };

  EL.pages.notfound = (view, raw) => {
    view.appendChild(h('div.empty', h('h2', 'Page not found'), h('p.muted', 'Nothing lives at “' + raw + '” yet.'), h('a.btn.btn-primary', { href: '#home' }, 'Back to home')));
  };

  /* --------------------------------------------------------------- header */
  const NAV = [
    ['learn', 'Learn', 'book'],
    ['labs', 'Labs', 'flask'],
    ['practice', 'Practice', 'pencil'],
    ['review', 'Review', 'repeat'],
    ['tests', 'Tests', 'clipboard'],
    ['sims', 'Simulators', 'chip'],
    ['tools', 'Tools', 'tools'],
    ['glossary', 'Glossary', 'list'],
  ];
  const NAV_GROUP = { cat: 'learn', sub: 'learn', lesson: 'learn', lab: 'labs', test: 'tests', sim: 'sims', practice: 'practice', builder: 'tools', circuits: 'tools', cpu: 'tools', hdl: 'tools', multimeter: 'tools', breadboard: 'tools' };
  EL.router.groups = NAV_GROUP;

  function logo() {
    return (
      '<svg viewBox="0 0 40 40" class="logo-mark" aria-hidden="true">' +
      '<rect x="1" y="1" width="38" height="38" rx="10" class="lm-bg"/>' +
      '<path d="M6 21c3-9 6-9 9 0" class="lm-analog"/>' +
      '<path d="M15 21h3v-8h6v8h3v-8h7" class="lm-digital"/>' +
      '<circle cx="15" cy="21" r="2.2" class="lm-dot"/>' +
      '</svg>'
    );
  }

  function buildShell() {
    const top = document.getElementById('topbar');
    top.innerHTML = '';
    const menuBtn = h('button.icon-btn.menu-btn', { type: 'button', 'aria-label': 'Open menu', html: EL.icon('menu') });
    menuBtn.onclick = () => document.body.classList.toggle('drawer-open');
    const brand = h('a.brand', { href: '#home', html: logo() + '<span class="brand-name">Electronics <b>Online</b></span>' });
    const nav = h('nav.mainnav', { 'aria-label': 'Main' });
    NAV.forEach(([id, label, ic]) => nav.appendChild(h('a', { href: '#' + id, 'data-nav': id, title: label, 'aria-label': label, html: EL.icon(ic) + '<span>' + label + '</span>' })));
    const search = h('form.search', { role: 'search' });
    const sInput = h('input', { type: 'search', placeholder: 'Search lessons, labs, terms…', 'aria-label': 'Search' });
    search.append(h('span.search-ic', { html: EL.icon('search') }), sInput);
    const results = h('div.search-results', { role: 'listbox' });
    search.appendChild(results);
    search.addEventListener('submit', (e) => {
      e.preventDefault();
      const first = results.querySelector('a');
      if (first) {
        location.hash = first.getAttribute('href');
        sInput.blur();
        results.innerHTML = '';
      } else {
        EL.searchQuery = sInput.value;
        EL.router.go('search');
      }
    });
    const runSearch = U.debounce(() => {
      const q = sInput.value.trim();
      results.innerHTML = '';
      if (q.length < 2) return;
      const hits = EL.search(q).slice(0, 8);
      if (!hits.length) results.appendChild(h('div.sr-empty', 'No matches'));
      hits.forEach((r) => results.appendChild(h('a.sr', { href: '#' + r.href, html: '<span class="sr-kind">' + esc(r.kind) + '</span><span class="sr-title">' + esc(r.title) + '</span>' })));
      if (hits.length) results.appendChild(h('a.sr.sr-all', { href: '#search', onclick: () => (EL.searchQuery = q) }, 'See all results'));
    }, 120);
    sInput.addEventListener('input', runSearch);
    sInput.addEventListener('focus', runSearch);
    sInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        results.innerHTML = '';
        sInput.blur();
      }
      if (e.key === 'ArrowDown') {
        const a = results.querySelector('a');
        if (a) { e.preventDefault(); a.focus(); }
      }
    });
    results.addEventListener('keydown', (e) => {
      const links = Array.from(results.querySelectorAll('a'));
      const i = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i < links.length - 1) { e.preventDefault(); links[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); i > 0 ? links[i - 1].focus() : sInput.focus(); }
      if (e.key === 'Escape') { results.innerHTML = ''; sInput.focus(); }
    });
    document.addEventListener('click', (e) => {
      if (!search.contains(e.target)) results.innerHTML = '';
      else if (e.target.closest('a.sr')) setTimeout(() => { results.innerHTML = ''; sInput.value = ''; }, 0);
    });
    const tools = h('div.top-tools');
    tools.append(
      h('a.icon-btn.studio-link', { href: '#studio', title: 'Content Studio — add your own material', 'aria-label': 'Content Studio', html: EL.icon('plus') }),
      h('a.icon-btn', { href: '#progress', title: 'My progress', 'aria-label': 'My progress', html: EL.icon('chart') }),
      h('button.icon-btn', { type: 'button', title: 'Settings', 'aria-label': 'Settings', html: EL.icon('gear'), onclick: () => EL.openSettings() })
    );
    top.append(menuBtn, brand, nav, search, tools);

    document.getElementById('drawer-back').onclick = () => document.body.classList.remove('drawer-open');
    // keyboard: "/" focuses search
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '')) {
        e.preventDefault();
        sInput.focus();
      }
    });
  }

  /* --------------------------------------------------------------- sidebar */
  const openSubs = new Set(EL.store.get('openSubs', []));
  function buildSidebar() {
    const side = document.getElementById('sidebar');
    side.innerHTML = '';
    // mobile copy of main nav
    const mnav = h('nav.side-mainnav', { 'aria-label': 'Sections' });
    const items = [['home', 'Home', 'home']].concat(NAV, [['progress', 'My progress', 'chart'], ['studio', 'Content Studio', 'plus'], ['prefs', 'Settings', 'gear'], ['about', 'About & roadmap', 'info']]);
    EL.ext.run('menu', items);
    items.forEach(([id, label, ic]) =>
      mnav.appendChild(h('a', { href: '#' + id, 'data-nav': id, class: id === 'studio' ? 'studio-link' : '', html: EL.icon(ic) + '<span>' + label + '</span>' }))
    );
    side.appendChild(mnav);
    side.appendChild(h('div.side-title', 'Curriculum'));
    const showPlanned = EL.settings.get('showPlanned');
    EL.registry.categories.forEach((cat) => {
      const sec = h('div.side-cat.cat-' + cat.id);
      sec.appendChild(h('a.side-cat-head', { href: '#cat-' + cat.id, html: '<span class="cat-chip"></span><span>' + esc(cat.title) + '</span><span class="side-pct">' + Math.round(EL.progress.pctFor('cat', cat.id)) + '%</span>' }));
      cat.subcategories.forEach((sub) => {
        const topics = EL.q.topicsIn(sub.id).filter((t) => t.lesson || showPlanned);
        if (!topics.length) return;
        const det = h('details.side-sub', { 'data-sub': sub.id });
        if (openSubs.has(sub.id)) det.open = true;
        const written = topics.filter((t) => t.lesson).length;
        det.appendChild(h('summary', { html: EL.icon('chevron') + '<span>' + esc(sub.title) + '</span>' + (written ? '' : '<span class="soon">soon</span>') }));
        det.addEventListener('toggle', () => {
          det.open ? openSubs.add(sub.id) : openSubs.delete(sub.id);
          EL.store.set('openSubs', Array.from(openSubs));
        });
        const ul = h('ul');
        topics.forEach(({ topic, lesson }) => {
          if (lesson) {
            const done = EL.progress.isDone(lesson.id);
            ul.appendChild(h('li', h('a', { href: '#lesson-' + lesson.id, 'data-lesson': lesson.id, class: done ? 'done' : '', html: '<span class="st">' + (done ? EL.icon('check') : '') + '</span><span>' + esc(lesson.title) + '</span>' })));
          } else {
            ul.appendChild(h('li.planned', { title: 'Planned for stage ' + (topic.stage || 2) }, h('span', { html: '<span class="st">' + EL.icon('lock') + '</span><span>' + esc(topic.title) + '</span>' })));
          }
        });
        det.appendChild(ul);
        sec.appendChild(det);
      });
      side.appendChild(sec);
    });
  }
  EL.buildSidebar = buildSidebar;

  function updateNav(r) {
    const group = NAV_GROUP[r.page] || r.page;
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === group));
    document.querySelectorAll('#sidebar a[data-lesson]').forEach((a) => a.classList.toggle('active', r.page === 'lesson' && a.dataset.lesson === r.arg));
    let subId = null;
    if (r.page === 'lesson' && EL.registry.lessons[r.arg]) subId = EL.registry.lessons[r.arg].subcategory;
    if (r.page === 'sub') subId = r.arg;
    if (subId) {
      const det = document.querySelector('#sidebar details[data-sub="' + CSS.escape(subId) + '"]');
      if (det && !det.open) det.open = true;
      const act = document.querySelector('#sidebar a.active');
      if (act && act.scrollIntoView) {
        const side = document.getElementById('sidebar');
        const ar = act.getBoundingClientRect(), sr = side.getBoundingClientRect();
        if (ar.top < sr.top || ar.bottom > sr.bottom) act.scrollIntoView({ block: 'center' });
      }
    }
    const hideSide = ['home', 'studio', 'lab', 'test', 'sim', 'circuits', 'builder', 'cpu', 'hdl', 'breadboard'].includes(r.page); // workbenches need the room
    document.body.classList.toggle('wide-view', hideSide);
  }

  /* ---------------------------------------------------------------- search */
  EL.search = function (query) {
    const q = query.toLowerCase().trim();
    if (!q) return [];
    const words = q.split(/\s+/);
    const score = (text, weight) => {
      const t = String(text || '').toLowerCase();
      let s = 0;
      words.forEach((w) => {
        if (t.includes(w)) s += weight * (t.startsWith(w) || t.includes(' ' + w) ? 2 : 1);
      });
      return s;
    };
    const out = [];
    const R = EL.registry;
    Object.values(R.lessons).forEach((l) => {
      const s = score(l.title, 10) + score(l.summary, 3) + score((l.tags || []).join(' '), 5) + score(l.blocks.map((b) => b.md || b.title || '').join(' '), 1);
      if (s) out.push({ kind: 'Lesson', title: l.title, href: 'lesson-' + l.id, s, sub: l.summary });
    });
    Object.values(R.labs).forEach((l) => {
      const s = score(l.title, 10) + score(l.intro, 2);
      if (s) out.push({ kind: 'Lab', title: l.title, href: 'lab-' + l.id, s, sub: l.intro });
    });
    Object.values(R.sims).forEach((m) => {
      const s = score(m.title, 9) + score(m.description, 2);
      if (s && !m.hidden && !m.aliasOf) out.push({ kind: m.kind === 'tool' ? 'Tool' : 'Simulator', title: m.title, href: 'sim-' + m.id, s, sub: m.description });
    });
    Object.values(R.exercises).forEach((x) => {
      const s = score(x.title, 8);
      if (s) out.push({ kind: 'Practice', title: x.title, href: 'practice-' + x.id, s });
    });
    Object.values(R.tests).forEach((t) => {
      const s = score(t.title, 8);
      if (s) out.push({ kind: 'Test', title: t.title, href: 'test-' + t.id, s });
    });
    Object.values(R.glossary).forEach((g) => {
      if (g.alias) return;
      // alternative names count too, so an older or British spelling (analyser, colour, earth) still finds the term
      const s = score(g.term, 9) + score((g.aliases || []).join(' '), 7) + score(g.def, 1);
      if (s) out.push({ kind: 'Term', title: g.term, href: 'glossary', s, sub: g.def, term: g.term });
    });
    if (EL.components) EL.components.all.forEach((c) => {
      const s = score(c.name, 6) + score(c.does, 1);
      if (s) out.push({ kind: 'Component', title: c.name, href: 'component-' + c.id, s, sub: c.does });
    });
    return out.sort((a, b) => b.s - a.s);
  };

  /* ------------------------------------------------------------------ boot */
  EL.start = function () {
    buildShell();
    buildSidebar();
    EL.on('progress', U.debounce(buildSidebar, 300));
    EL.on('settings', U.debounce(buildSidebar, 100));
    EL.on('content', buildSidebar);
    window.addEventListener('hashchange', EL.router.render);
    EL.router.render();
    document.documentElement.classList.add('ready');
  };
})();
