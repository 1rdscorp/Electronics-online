/* Electronics Online — home, course catalog (categories / subcategories) and lesson pages. */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  const P = EL.pages;
  const R = EL.registry;

  const statLine = (sub) => {
    const ls = EL.q.lessonsIn(sub.id);
    const labs = EL.q.labsIn(sub.id).length;
    const ex = EL.q.exercisesIn(sub.id).length;
    const bits = [];
    bits.push(ls.length + ' lesson' + (ls.length === 1 ? '' : 's'));
    if (labs) bits.push(labs + ' lab' + (labs === 1 ? '' : 's'));
    if (ex) bits.push(ex + ' practice set' + (ex === 1 ? '' : 's'));
    return bits.join(' · ');
  };

  /* ------------------------------------------------------------------ home */
  P.home = function (view) {
    view.dataset.title = 'Learn electronics';
    const hero = h('section.hero');
    const copy = h('div.hero-copy',
      h('h1', 'See what happens inside the circuit.'),
      h('p.lead', 'A hands-on course in analog and digital electronics, built on the textbooks listed below. Every idea comes with an animation of the process inside the part, a guided lab on a virtual bench, practice problems with fresh numbers, and quizzes that tell you why, with the keys to press on the built-in engineering calculator.'),
    );
    const cta = h('div.hero-cta');
    const last = EL.progress.data().last;
    if (last && last.type === 'lesson' && R.lessons[last.id]) {
      cta.appendChild(h('a.btn.btn-primary.btn-lg', { href: '#lesson-' + last.id, html: EL.icon('play') + '<span>Continue: ' + esc(R.lessons[last.id].title) + '</span>' }));
    } else {
      const first = EL.q.allLessonsOrdered()[0];
      if (first) cta.appendChild(h('a.btn.btn-primary.btn-lg', { href: '#lesson-' + first.id, html: EL.icon('play') + '<span>Start the first lesson</span>' }));
    }
    cta.appendChild(h('a.btn.btn-lg', { href: '#learn' }, 'Browse the course'));
    copy.appendChild(cta);
    const art = h('div.hero-art');
    hero.append(copy, art);
    view.appendChild(hero);
    // hero animation: an analog signal sampled into a digital one
    EL.simHost.mount(art, 'hero-signal', { hideHead: true });

    // stats
    const lessons = Object.values(R.lessons);
    const stats = h('section.stat-row',
      stat(lessons.length, 'lessons'),
      stat(Object.values(R.sims).filter((s) => !s.hidden && !s.aliasOf).length, 'animations & tools'),
      stat(Object.keys(R.labs).length, 'guided labs'),
      stat(Object.keys(R.exercises).length, 'practice generators'),
      stat(Object.keys(R.tests).length, 'tests'),
      stat(EL.progress.streak(), 'day streak', 'fire')
    );
    view.appendChild(stats);
    EL.ext.run('home', view);

    // the tracks
    const tracks = h('section.tracks');
    R.categories.forEach((cat) => tracks.appendChild(categoryCard(cat)));
    view.appendChild(tracks);

    // how it works
    const how = h('section.how',
      h('h2', 'How each topic works'),
      h('div.how-grid',
        howItem('book', 'Read', 'Short explanations in plain language, with formulas you can click through and worked examples revealed step by step.'),
        howItem('wave', 'Watch', 'Animations show the hidden process: electrons drifting, a depletion region growing, a flip-flop catching a clock edge.'),
        howItem('flask', 'Do', 'Guided labs put a virtual bench in front of you. Set the supply, read the meter, record data, plot it. Then build your own circuits in the analog and logic circuit builders.'),
        howItem('target', 'Check', 'Quick checks inside lessons, end-of-lesson quizzes, endless practice problems and timed tests.')
      )
    );
    view.appendChild(how);

    // books
    const books = h('section.books-band', h('h2', 'Built on these books'), h('p.muted', 'Each lesson points to the chapters to read next. The site summarizes and explains in its own words — keep the books for depth.'));
    const bl = h('div.book-list');
    Object.values(R.books).forEach((b) => bl.appendChild(h('div.book', h('span.book-spine.cat-' + (b.category || 'analog')), h('div', h('b', b.title), h('span.muted', b.authors)))));
    books.appendChild(bl);
    view.appendChild(books);
  };

  function stat(n, label, icon) {
    return h('div.stat', h('b', String(n)), h('span', { html: (icon ? EL.icon(icon) : '') + esc(label) }));
  }
  function howItem(icon, title, text) {
    return h('div.how-item', h('span.how-ic', { html: EL.icon(icon) }), h('h3', title), h('p', text));
  }

  function categoryCard(cat) {
    const card = h('article.track.cat-' + cat.id);
    const pct = EL.progress.pctFor('cat', cat.id);
    card.appendChild(h('div.track-head',
      h('div', h('span.track-kicker', cat.kicker || cat.title), h('h2', h('a', { href: '#cat-' + cat.id }, cat.title)), h('p', { html: EL.inline(cat.blurb || '') })),
      EL.ui.ring(pct, 56, 'Completed')
    ));
    const ul = h('ul.track-subs');
    cat.subcategories.forEach((s) => {
      const n = EL.q.lessonsIn(s.id).length;
      ul.appendChild(h('li', h('a', { href: '#sub-' + s.id }, h('span', s.title), h('span.muted', n ? n + ' lesson' + (n > 1 ? 's' : '') : 'coming soon'))));
    });
    card.appendChild(ul);
    card.appendChild(h('a.btn.track-btn', { href: '#cat-' + cat.id, html: '<span>Open ' + esc(cat.title) + '</span>' + EL.icon('arrowRight') }));
    return card;
  }

  /* ----------------------------------------------------------- catalog */
  P.learn = function (view) {
    view.appendChild(h('header.page-head', h('h1', 'Courses'), h('p.lead', 'Three tracks, each split into subcategories: Analog, Digital, and Extra Materials, with the Ohm’s law wheel, a resistor color code chart, a programmable engineering calculator and lessons on using it. A topic shown with a lock is planned for a later stage of the site.')));
    const tracks = h('section.tracks');
    R.categories.forEach((cat) => tracks.appendChild(categoryCard(cat)));
    view.appendChild(tracks);
  };

  P.cat = function (view, id) {
    const cat = EL.q.category(id);
    if (!cat) return P.notfound(view, 'cat-' + id);
    view.dataset.title = cat.title;
    view.classList.add('cat-' + cat.id);
    view.appendChild(h('nav.crumbs', h('a', { href: '#learn' }, 'Courses'), h('span', cat.title)));
    view.appendChild(h('header.page-head.cat-head', h('div', h('h1', cat.title), h('p.lead', { html: EL.inline(cat.blurb || '') })), EL.ui.ring(EL.progress.pctFor('cat', cat.id), 72, 'Completed')));
    cat.subcategories.forEach((sub) => view.appendChild(subSection(sub, true)));
  };

  P.sub = function (view, id) {
    const sub = R.subcategories[id];
    if (!sub) return P.notfound(view, 'sub-' + id);
    const cat = EL.q.category(sub.category);
    view.dataset.title = sub.title;
    view.classList.add('cat-' + sub.category);
    view.appendChild(h('nav.crumbs', h('a', { href: '#learn' }, 'Courses'), h('a', { href: '#cat-' + cat.id }, cat.title), h('span', sub.title)));
    view.appendChild(h('header.page-head', h('h1', sub.title), h('p.lead', { html: EL.inline(sub.blurb || '') }), h('p.muted', statLine(sub))));
    view.appendChild(subSection(sub, false));
  };

  function subSection(sub, withHead) {
    const sec = h('section.sub-section');
    if (withHead) {
      sec.appendChild(h('div.sub-head',
        h('div', h('h2', h('a', { href: '#sub-' + sub.id }, sub.title)), h('p.muted', { html: EL.inline(sub.blurb || '') })),
        h('span.muted.small', statLine(sub))));
    }
    const grid = h('div.lesson-grid');
    const showPlanned = EL.settings.get('showPlanned');
    let n = 0;
    EL.q.topicsIn(sub.id).forEach(({ topic, lesson }) => {
      if (lesson) {
        n++;
        const done = EL.progress.isDone(lesson.id);
        const qz = EL.progress.lesson(lesson.id).quiz;
        grid.appendChild(h('a.lesson-card' + (done ? '.done' : ''), { href: '#lesson-' + lesson.id },
          h('div.lc-top', h('span.lc-n', String(n).padStart(2, '0')), done ? h('span.lc-done', { html: EL.icon('check') + 'Done' }) : EL.ui.levelBadge(lesson.level)),
          h('h3', lesson.title),
          h('p', { html: EL.inlinePlain(lesson.summary || '') }),
          h('div.lc-meta', h('span', { html: EL.icon('clock') + (lesson.minutes || 15) + ' min' }),
            lesson.blocks.some((b) => b.type === 'sim' && (R.sims[b.id] || {}).kind !== 'tool') ? h('span', { html: EL.icon('wave') + 'animated' }) : null,
            EL.calc && EL.calc.needed(lesson) ? h('span', { title: 'This lesson has calculations: bring the calculator', html: EL.icon('calc') + 'calculator' }) : null,
            qz ? h('span', { html: EL.icon('star') + 'quiz ' + qz.best + '%' }) : null)
        ));
      } else if (showPlanned) {
        grid.appendChild(h('div.lesson-card.planned', h('div.lc-top', h('span.lc-n', '··'), h('span.badge', { html: EL.icon('lock') + ' Stage ' + (topic.stage || 2) })), h('h3', topic.title), h('p.muted', 'Planned for a later stage.')));
      }
    });
    sec.appendChild(grid);
    const extras = h('div.sub-extras');
    EL.q.labsIn(sub.id).forEach((l) => extras.appendChild(h('a.chip-link', { href: '#lab-' + l.id, html: EL.icon('flask') + '<span>Lab: ' + esc(l.title) + '</span>' })));
    EL.q.exercisesIn(sub.id).forEach((x) => extras.appendChild(h('a.chip-link', { href: '#practice-' + x.id, html: EL.icon('pencil') + '<span>' + esc(x.title) + '</span>' })));
    EL.q.simsIn(sub.id).filter((s) => !s.hidden).forEach((s) => extras.appendChild(h('a.chip-link', { href: '#sim-' + s.id, html: EL.icon('chip') + '<span>' + esc(s.title) + '</span>' })));
    if (extras.children.length) sec.appendChild(extras);
    return sec;
  }

  /* --------------------------------------------------------------- lesson */
  P.lesson = function (view, id) {
    const L = R.lessons[id];
    if (!L) return P.notfound(view, 'lesson-' + id);
    const sub = R.subcategories[L.subcategory] || { title: '', id: '' };
    const cat = EL.q.category(L.category) || { title: '', id: '' };
    view.dataset.title = L.title;
    view.classList.add('cat-' + cat.id);
    EL.progress.visitLesson(L.id);

    const art = h('article.lesson');
    art.appendChild(h('nav.crumbs', h('a', { href: '#cat-' + cat.id }, cat.title), h('a', { href: '#sub-' + sub.id }, sub.title), h('span', L.title)));
    const head = h('header.lesson-head');
    head.appendChild(h('h1', L.title));
    if (L.summary) head.appendChild(h('p.lead', { html: EL.inline(L.summary) }));
    head.appendChild(h('div.lesson-meta',
      EL.ui.levelBadge(L.level),
      h('span', { html: EL.icon('clock') + (L.minutes || 15) + ' min' }),
      // a lesson with calculations gets the calculator one click away, in a window that floats over the page
      EL.calc && EL.calc.needed(L) && EL.engcalc && EL.engcalc.open
        ? h('button.lesson-calc', { type: 'button', title: 'Open the calculator', 'aria-label': 'Open the calculator', onclick: () => EL.engcalc.open(), html: EL.icon('calc') + '<span>Calculator</span>' })
        : null,
      L.source === 'custom' ? EL.ui.badge('Your content', 'custom') : null
    ));
    art.appendChild(head);

    const body = h('div.lesson-body');
    art.appendChild(body);
    // the lesson, and on wide screens a rail beside it with its contents (css/main.css, "Page width")
    const shell = h('div.lesson-shell', art);
    view.appendChild(shell);
    EL.renderBlocks(body, L.blocks, L.source);

    // related practice & lab
    const related = h('section.lesson-related');
    const labs = Object.values(R.labs).filter((l) => l.lesson === L.id || (L.labs || []).includes(l.id));
    const exs = Object.values(R.exercises).filter((x) => x.lesson === L.id || (L.exercises || []).includes(x.id));
    const sims = (L.sims || []).map((s) => R.sims[s]).filter(Boolean);
    if (labs.length || exs.length || sims.length) {
      related.appendChild(h('h2', 'Put it to work'));
      const grid = h('div.related-grid');
      labs.forEach((l) => grid.appendChild(h('a.related-card.rc-lab', { href: '#lab-' + l.id, html: EL.icon('flask') + '<b>Guided lab</b><span>' + esc(l.title) + '</span>' })));
      exs.forEach((x) => grid.appendChild(h('a.related-card.rc-ex', { href: '#practice-' + x.id, html: EL.icon('pencil') + '<b>Practice</b><span>' + esc(x.title) + '</span>' })));
      sims.forEach((s) => grid.appendChild(h('a.related-card.rc-sim', { href: '#sim-' + s.id, html: EL.icon('chip') + '<b>Simulator</b><span>' + esc(s.title) + '</span>' })));
      related.appendChild(grid);
      art.appendChild(related);
    }

    // quiz
    if (L.quiz && L.quiz.length) {
      const qs = h('section.lesson-quiz');
      qs.appendChild(h('h2', 'Lesson quiz'));
      const best = EL.progress.lesson(L.id).quiz;
      qs.appendChild(h('p.muted', L.quiz.length + (L.quiz.length === 1 ? ' question.' : ' questions.') + (best ? ' Your best so far: ' + best.best + '%.' : ' Score 70 % or more to complete the lesson.')));
      EL.quiz.run(qs, L.quiz, {
        title: L.title,
        intro: null,
        source: { kind: 'lesson-quiz', lesson: L.id },
        onFinish: (r) => {
          EL.progress.recordQuiz(L.id, r.score, r.total);
          if (r.pct >= 70 && !EL.progress.isDone(L.id)) {
            EL.progress.completeLesson(L.id);
            syncDone();
            EL.ui.toast('Lesson complete — well done!', 'good');
          }
        },
      });
      art.appendChild(qs);
    }

    // references
    if (L.references && L.references.length) {
      const refs = h('section.lesson-refs', h('h2', { html: EL.icon('book') + ' Read more in the books' }));
      const ul = h('ul');
      L.references.forEach((r) => {
        const b = R.books[r.book];
        ul.appendChild(h('li', h('b', b ? b.short || b.title : r.book), ' — ', h('span', r.where || r.chapter || '')));
      });
      refs.appendChild(ul);
      art.appendChild(refs);
    }

    // footer: complete + prev/next
    const nb = EL.q.neighbours(L.id);
    const doneBtn = EL.ui.button('', () => {
      EL.progress.completeLesson(L.id, !EL.progress.isDone(L.id));
      syncDone();
    }, 'primary');
    function syncDone() {
      const d = EL.progress.isDone(L.id);
      doneBtn.classList.toggle('btn-primary', !d);
      doneBtn.innerHTML = EL.icon('check') + '<span>' + (d ? 'Completed — mark as not done' : 'Mark lesson complete') + '</span>';
    }
    syncDone();
    art.appendChild(h('footer.lesson-foot',
      h('div.lf-done', doneBtn),
      h('div.lf-nav',
        nb.prev ? h('a.btn', { href: '#lesson-' + nb.prev.id, html: EL.icon('chevronLeft') + '<span>' + esc(nb.prev.title) + '</span>' }) : h('span'),
        nb.next ? h('a.btn.btn-next', { href: '#lesson-' + nb.next.id, html: '<span>' + esc(nb.next.title) + '</span>' + EL.icon('chevron') }) : h('span'))
    ));

    // on-page contents for long lessons
    const heads = body.querySelectorAll('h2, h3');
    if (heads.length >= 3) {
      const toc = h('nav.lesson-toc', { 'aria-label': 'On this page' }, h('b', 'On this page'));
      heads.forEach((hd, i) => {
        hd.id = hd.id || 'sec-' + i;
        const a = h('a', { href: '#lesson-' + L.id, class: hd.tagName === 'H3' ? 'sub' : '' }, hd.textContent);
        a.onclick = (e) => {
          e.preventDefault();
          hd.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        toc.appendChild(a);
      });
      head.appendChild(toc);
      shell.classList.add('has-rail');
      shell.appendChild(lessonRail(heads, L.id));
    }
  };

  /** The "On this page" rail beside a lesson on wide screens: its headings, the one being read marked. */
  function lessonRail(heads, lessonId) {
    const nav = h('nav', { 'aria-label': 'On this page (beside the lesson)' }, h('b', 'On this page'));
    const links = [];
    heads.forEach((hd) => {
      const a = h('a', { href: '#lesson-' + lessonId, class: hd.tagName === 'H3' ? 'sub' : '' }, hd.textContent);
      a.onclick = (e) => {
        e.preventDefault();
        hd.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      links.push(a);
      nav.appendChild(a);
    });
    const top = h('button.rail-top', { type: 'button' }, '↑ Back to top');
    top.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    const rail = h('aside.lesson-rail', nav, top);
    // mark the heading most recently scrolled past (or the first one before any)
    let queued = false;
    const mark = () => {
      queued = false;
      if (!rail.isConnected) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        return;
      }
      if (!rail.offsetParent) return; // the rail is hidden at this width
      let on = 0;
      heads.forEach((hd, i) => { if (hd.getBoundingClientRect().top < 140) on = i; });
      links.forEach((a, i) => a.classList.toggle('on', i === on));
      const cur = links[on];
      if (cur && rail.scrollHeight > rail.clientHeight) {
        const r = cur.getBoundingClientRect(), rr = rail.getBoundingClientRect();
        if (r.top < rr.top || r.bottom > rr.bottom) rail.scrollTop += r.top - rr.top - rr.height / 2;
      }
    };
    const onScroll = () => {
      if (!queued) { queued = true; requestAnimationFrame(mark); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    requestAnimationFrame(mark);
    return rail;
  }
})();
