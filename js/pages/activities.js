/* Electronics Online — labs, practice, tests and simulator pages. */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  const P = EL.pages;
  const R = EL.registry;

  function groupBy(items, view, render, empty) {
    let any = false;
    R.categories.forEach((cat) => {
      const inCat = items.filter((it) => it.category === cat.id);
      if (!inCat.length) return;
      any = true;
      const sec = h('section.group.cat-' + cat.id, h('h2.group-title', { html: '<span class="cat-chip"></span>' + esc(cat.title) }));
      cat.subcategories.forEach((sub) => {
        const inSub = inCat.filter((it) => it.subcategory === sub.id);
        if (!inSub.length) return;
        sec.appendChild(h('h3.group-sub', sub.title));
        const grid = h('div.card-grid');
        inSub.forEach((it) => grid.appendChild(render(it)));
        sec.appendChild(grid);
      });
      const loose = inCat.filter((it) => !R.subcategories[it.subcategory]);
      if (loose.length) {
        const grid = h('div.card-grid');
        loose.forEach((it) => grid.appendChild(render(it)));
        sec.appendChild(grid);
      }
      view.appendChild(sec);
    });
    const other = items.filter((it) => !R.categories.find((c) => c.id === it.category));
    if (other.length) {
      any = true;
      const grid = h('div.card-grid');
      other.forEach((it) => grid.appendChild(render(it)));
      view.appendChild(h('section.group', h('h2.group-title', 'Other'), grid));
    }
    if (!any) view.appendChild(h('div.empty', h('p', empty)));
  }

  /* ---------------------------------------------------------------- labs */
  P.labs = function (view) {
    view.appendChild(h('header.page-head', h('h1', 'Guided labs'), h('p.lead', 'Each lab puts a virtual bench next to a step-by-step procedure. The steps watch what you do on the bench, check the readings you record and plot your results.')));
    groupBy(Object.values(R.labs), view, (l) => {
      const p = EL.progress.lab(l.id);
      const status = p.completed ? 'Completed' : p.step ? 'Step ' + (p.step + 1) + ' of ' + l.steps.length : l.steps.length + ' steps';
      return h('a.card.lab-card', { href: '#lab-' + l.id },
        h('div.card-top', h('span.card-ic', { html: EL.icon('flask') }), p.completed ? h('span.lc-done', { html: EL.icon('check') + 'Done' }) : EL.ui.levelBadge(l.level)),
        h('h3', l.title), h('p', l.intro ? U.esc(String(l.intro).replace(/[*_`$#>\[\]]/g, '')).slice(0, 140) : ''),
        h('div.lc-meta', h('span', { html: EL.icon('clock') + (l.minutes || 15) + ' min' }), h('span', status)));
    }, 'No labs yet.');
  };

  P.lab = function (view, id) {
    const L = R.labs[id];
    if (!L) return P.notfound(view, 'lab-' + id);
    view.dataset.title = L.title;
    view.classList.add('cat-' + L.category);
    const sub = R.subcategories[L.subcategory];
    view.appendChild(h('nav.crumbs', h('a', { href: '#labs' }, 'Labs'), sub ? h('a', { href: '#sub-' + sub.id }, sub.title) : null, h('span', L.title)));
    const head = h('header.page-head.lab-head');
    head.appendChild(h('div', h('h1', L.title), L.intro ? h('div.prose.lead', { html: EL.md(L.intro) }) : null));
    const meta = h('div.lab-meta');
    if (L.objectives.length) meta.appendChild(h('div', h('h4', 'Objectives'), h('ul', L.objectives.map((o) => h('li', { html: EL.inline(o) })))));
    if (L.equipment.length) meta.appendChild(h('div', h('h4', 'On the bench'), h('ul', L.equipment.map((o) => h('li', { html: EL.inline(o) })))));
    if (meta.children.length) head.appendChild(meta);
    view.appendChild(head);
    EL.labRunner.render(view, L);
  };

  /* ------------------------------------------------------------ practice */
  P.practice = function (view, arg) {
    if (arg) return practiceSession(view, arg);
    view.appendChild(h('header.page-head', h('h1', 'Practice'), h('p.lead', 'Problem generators give you a new set of numbers every time, so you can practice until it is automatic. Each problem has a full worked solution.')));
    const mix = h('div.mix-row');
    R.categories.forEach((cat) => cat.subcategories.forEach((s) => {
      if (EL.q.exercisesIn(s.id).length > 1) mix.appendChild(h('a.chip-link.cat-' + cat.id, { href: '#practice-mix-' + s.id, html: EL.icon('shuffle') + '<span>Mixed: ' + esc(s.title) + '</span>' }));
    }));
    if (mix.children.length) view.appendChild(h('section', h('h2.group-title', 'Mixed practice'), mix));
    groupBy(Object.values(R.exercises), view, (x) => {
      const p = EL.progress.practice(x.id);
      return h('a.card.ex-card', { href: '#practice-' + x.id },
        h('div.card-top', h('span.card-ic', { html: EL.icon('pencil') }), h('span.stars', { title: 'Difficulty ' + x.difficulty, html: '★'.repeat(x.difficulty) + '<span class="dim">' + '★'.repeat(Math.max(0, 3 - x.difficulty)) + '</span>' })),
        h('h3', x.title), x.description ? h('p', { html: EL.inlinePlain(x.description) }) : null,
        h('div.lc-meta', p.attempts ? h('span', p.correct + '/' + p.attempts + ' correct') : h('span', 'Not tried yet'), p.best ? h('span', { html: EL.icon('fire') + 'best streak ' + p.best }) : null));
    }, 'No practice sets yet.');
  };

  function practiceSession(view, arg) {
    let pool;
    let title;
    let subId;
    if (arg.startsWith('mix-')) {
      subId = arg.slice(4);
      pool = EL.q.exercisesIn(subId);
      title = 'Mixed practice: ' + ((R.subcategories[subId] || {}).title || subId);
    } else {
      const ex = R.exercises[arg];
      if (!ex) return P.notfound(view, 'practice-' + arg);
      pool = [ex];
      title = ex.title;
      subId = ex.subcategory;
    }
    if (!pool.length) return P.notfound(view, 'practice-' + arg);
    view.dataset.title = title;
    const cat = pool[0].category;
    view.classList.add('cat-' + cat);
    view.appendChild(h('nav.crumbs', h('a', { href: '#practice' }, 'Practice'), R.subcategories[subId] ? h('a', { href: '#sub-' + subId }, R.subcategories[subId].title) : null, h('span', title)));
    view.appendChild(h('header.page-head', h('h1', title), pool.length === 1 && pool[0].description ? h('p.lead', { html: EL.inline(pool[0].description) }) : null));
    const box = h('div.practice');
    const scoreRow = h('div.practice-score');
    const stage = h('div.practice-stage');
    box.append(scoreRow, stage);
    view.appendChild(box);
    let session = { n: 0, right: 0, streak: 0 };
    const rng = U.rng();

    function drawScore() {
      scoreRow.innerHTML = '';
      scoreRow.append(
        h('span', { html: '<b>' + session.right + '</b> / ' + session.n + ' correct this session' }),
        h('span', { html: EL.icon('fire') + ' streak <b>' + session.streak + '</b>' }),
      );
    }
    function next() {
      stage.innerHTML = '';
      const ex = rng.pick(pool);
      let q;
      try {
        q = EL.quiz.generate(ex, rng.int(1, 2 ** 30));
      } catch (e) {
        stage.appendChild(h('div.empty', 'This generator failed: ' + e.message));
        return;
      }
      if (pool.length > 1) stage.appendChild(h('p.muted.small', ex.title));
      const r = EL.quiz.render(q, { instant: false });
      stage.appendChild(r.el);
      const btns = h('div.quiz-nav');
      const check = EL.ui.button('Check', () => {
        if (!r.answered() || r.locked()) return;
        const ok = r.grade();
        session.n++;
        if (ok) { session.right++; session.streak++; } else session.streak = 0;
        EL.progress.recordPractice(ex.id, ok);
        EL.quiz.emitResult(q, ok, { kind: 'practice', exercise: ex.id });
        drawScore();
        check.hidden = true;
        give.hidden = true;
        nxt.hidden = false;
        nxt.focus();
      }, 'primary');
      const give = EL.ui.button('Show solution', () => {
        r.reveal();
        session.n++;
        session.streak = 0;
        EL.progress.recordPractice(ex.id, false);
        EL.quiz.emitResult(q, false, { kind: 'practice', exercise: ex.id });
        drawScore();
        check.hidden = true;
        give.hidden = true;
        nxt.hidden = false;
      }, 'ghost');
      const nxt = EL.ui.button('New problem', next, 'primary', 'reset');
      nxt.hidden = true;
      check.disabled = true;
      r.el.addEventListener('qchange', () => (check.disabled = !r.answered()));
      r.el.addEventListener('qsubmit', () => (nxt.hidden ? check.click() : nxt.click()));
      btns.append(check, give, nxt);
      stage.appendChild(btns);
      const inp = r.el.querySelector('input.q-input');
      if (inp) inp.focus({ preventScroll: true });
    }
    drawScore();
    next();
  }

  /* --------------------------------------------------------------- tests */
  function buildPool(T) {
    const pool = [];
    const S = T.sources || {};
    const lessons = new Set(S.lessons || []);
    (S.subcategories || []).forEach((sid) => EL.q.lessonsIn(sid).forEach((l) => lessons.add(l.id)));
    (S.categories || []).forEach((cid) => EL.q.lessonsInCategory(cid).forEach((l) => lessons.add(l.id)));
    lessons.forEach((lid) => {
      const L = R.lessons[lid];
      if (!L) return;
      (L.quiz || []).forEach((q, i) => pool.push(Object.assign({ _lesson: lid, _qi: i, _sub: L.subcategory }, q)));
    });
    const exs = new Set(S.exercises || []);
    (S.exerciseSubcategories || S.subcategories || []).forEach((sid) => S.includeExercises !== false && EL.q.exercisesIn(sid).forEach((x) => exs.add(x.id)));
    exs.forEach((xid) => {
      const x = R.exercises[xid];
      if (!x) return;
      for (let k = 0; k < (S.perExercise || 1); k++) pool.push({ type: 'gen', exercise: xid, _sub: x.subcategory });
    });
    (T.questions || []).forEach((q, i) => pool.push(Object.assign({ _sub: T.subcategory, _tq: i }, q)));
    return pool;
  }
  EL.testPool = buildPool;

  P.tests = function (view) {
    view.appendChild(h('header.page-head', h('h1', 'Tests'), h('p.lead', 'Timed tests draw a fresh mix of questions from the lesson quizzes and the practice generators every time you take them. Your results are kept so you can see your progress.')));
    groupBy(Object.values(R.tests), view, (t) => {
      const hist = EL.progress.tests(t.id);
      const best = hist.length ? Math.max(...hist.map((x) => x.pct)) : null;
      const poolN = buildPool(t).length;
      return h('a.card.test-card', { href: '#test-' + t.id },
        h('div.card-top', h('span.card-ic', { html: EL.icon('clipboard') }), best != null ? h('span.badge' + (best >= t.pass ? '.badge-good' : ''), 'best ' + best + '%') : h('span.badge', 'not taken')),
        h('h3', t.title), t.description ? h('p', { html: EL.inlinePlain(t.description) }) : null,
        h('div.lc-meta', h('span', Math.min(t.count, poolN) + ' questions'), h('span', { html: EL.icon('clock') + t.minutes + ' min' }), h('span', 'pass ' + t.pass + '%')));
    }, 'No tests yet.');
  };

  P.test = function (view, id) {
    const T = R.tests[id];
    if (!T) return P.notfound(view, 'test-' + id);
    view.dataset.title = T.title;
    view.classList.add('cat-' + (T.category || 'analog'));
    view.appendChild(h('nav.crumbs', h('a', { href: '#tests' }, 'Tests'), h('span', T.title)));
    const box = h('div.test');
    view.appendChild(box);
    intro();

    function intro() {
      box.innerHTML = '';
      const pool = buildPool(T);
      const count = Math.min(T.count, pool.length);
      const hist = EL.progress.tests(T.id);
      box.appendChild(h('header.page-head', h('h1', T.title), T.description ? h('p.lead', { html: EL.inline(T.description) }) : null));
      const facts = h('div.test-facts',
        fact(count, 'questions'), fact(EL.settings.get('testTimer') ? T.minutes + ' min' : 'untimed', 'time limit'), fact(T.pass + '%', 'to pass'), fact(pool.length, 'in the question pool'));
      box.appendChild(facts);
      box.appendChild(h('ul.test-rules',
        h('li', 'Move between questions freely and flag any you want to revisit.'),
        h('li', 'Answers are graded only when you submit, or when time runs out.'),
        h('li', 'Numeric answers accept prefixes like 4.7k or 2.5m. Each question says how close your answer must be, so keep at least three significant figures.')));
      if (!count) box.appendChild(h('div.empty', 'This test has no questions yet — its lessons are planned for a later stage.'));
      else box.appendChild(EL.ui.button('Start test', start, 'primary lg', 'play'));
      if (hist.length) {
        const t = h('table.md-table.compact', h('thead', h('tr', h('th', 'Date'), h('th', 'Score'), h('th', 'Time'), h('th', 'Result'))));
        const tb = h('tbody');
        let linked = 0;
        hist.slice().reverse().slice(0, 10).forEach((r) => {
          const when = new Date(r.at).toLocaleString();
          const saved = EL.answers && EL.answers.has(T.id, r.at);
          if (saved) linked++;
          tb.appendChild(h('tr',
            h('td', saved ? h('a', { href: '#attempt-' + T.id + '-' + r.at, title: 'Review the questions and your answers' }, when) : when),
            h('td.num', r.score + '/' + r.total + ' (' + r.pct + '%)'), h('td.num', U.fmtTime(r.time || 0)), h('td', (r.pass != null ? r.pass : r.pct >= T.pass) ? 'Pass' : 'Not yet')));
        });
        t.appendChild(tb);
        box.appendChild(h('section.test-history', h('h2', 'Your attempts'), h('div.table-wrap', t),
          linked ? h('p.muted.small', 'Select a date to review that attempt’s questions and your answers. They are kept for your last ' + EL.answers.KEEP + ' attempts at each test.') : null));
      }
    }
    function fact(v, l) {
      return h('div.fact', h('b', String(v)), h('span', l));
    }

    function start() {
      const rng = U.rng();
      const pool = rng.shuffle(buildPool(T));
      const list = pool.slice(0, Math.min(T.count, pool.length)).map((q, i) => Object.assign(EL.quiz.resolve(q, rng.int(1, 1e9) + i), { _sub: q._sub, _lesson: q._lesson, _qi: q._qi, _tq: q._tq }));
      const answers = list.map(() => undefined);
      const flags = list.map(() => false);
      let idx = 0;
      const t0 = Date.now();
      const limit = EL.settings.get('testTimer') ? T.minutes * 60 : 0;
      box.innerHTML = '';
      const top = h('div.test-top', h('b', T.title));
      const timer = h('span.test-timer', { html: EL.icon('clock') + '<span></span>' });
      if (limit) top.appendChild(timer);
      const navGrid = h('div.test-nav-grid', { 'aria-label': 'Questions' });
      const stage = h('div.test-stage');
      const ctr = h('div.test-ctrls');
      box.append(top, h('div.test-layout', h('div.test-main', stage, ctr), h('aside.test-side', h('h4', 'Questions'), navGrid, h('div.test-legend', h('span.lg-ans', 'answered'), h('span.lg-flag', 'flagged')), EL.ui.button('Submit test', () => submit(false), 'primary'))));
      const renders = list.map((q, i) => {
        const r = EL.quiz.render(q, { number: i + 1, rng, test: true });
        r.el.addEventListener('qchange', () => {
          answers[i] = r.value();
          drawNav();
        });
        return r;
      });
      function drawNav() {
        navGrid.innerHTML = '';
        list.forEach((_, i) => {
          const b = h('button', { type: 'button', class: (i === idx ? 'cur ' : '') + (renders[i].answered() ? 'ans ' : '') + (flags[i] ? 'flag' : '') }, String(i + 1));
          b.onclick = () => {
            idx = i;
            show();
          };
          navGrid.appendChild(b);
        });
      }
      function show() {
        stage.innerHTML = '';
        stage.appendChild(renders[idx].el);
        ctr.innerHTML = '';
        const flag = EL.ui.button(flags[idx] ? 'Unflag' : 'Flag for review', () => {
          flags[idx] = !flags[idx];
          show();
        }, 'small ghost', 'star');
        ctr.append(
          EL.ui.button('Previous', () => { if (idx > 0) { idx--; show(); } }, 'small'),
          flag,
          idx < list.length - 1 ? EL.ui.button('Next', () => { idx++; show(); }, 'small primary', 'arrowRight') : EL.ui.button('Review & submit', () => submit(false), 'small primary')
        );
        ctr.firstChild.disabled = idx === 0;
        drawNav();
      }
      let iv = null;
      if (limit) {
        const tick = () => {
          const left = limit - (Date.now() - t0) / 1000;
          timer.querySelector('span').textContent = U.fmtTime(left);
          timer.classList.toggle('low', left < 60);
          if (left <= 0) submit(true);
        };
        tick();
        iv = setInterval(tick, 500);
        EL.ui.onCleanup(() => clearInterval(iv));
      }
      async function submit(timeUp) {
        if (!timeUp) {
          const missing = renders.filter((r) => !r.answered()).length;
          const ok = await EL.ui.confirm('Submit test?', missing ? missing + ' question(s) are unanswered. Unanswered questions count as wrong.' : 'You have answered every question.', 'Submit');
          if (!ok) return;
        }
        if (iv) clearInterval(iv);
        const correct = list.map((q, i) => renders[i].answered() && EL.quiz.check(q, renders[i].value()));
        const score = correct.filter(Boolean).length;
        const pct = Math.round((score / list.length) * 100);
        const time = Math.round((Date.now() - t0) / 1000);
        const at = Date.now();
        const info = { score, total: list.length, pct, time, pass: pct >= T.pass };
        EL.progress.recordTest(T.id, Object.assign({ at }, info));
        if (EL.answers) {
          try { EL.answers.record(T.id, at, info, list, renders.map((r) => (r.answered() ? r.value() : null)), correct); } catch (e) { console.error('Test answers could not be saved', e); }
        }
        list.forEach((q, i) => EL.quiz.emitResult(q, correct[i], q._lesson != null ? { kind: 'test', test: T.id, lesson: q._lesson, i: q._qi } : q._tq != null ? { kind: 'test', test: T.id, tq: q._tq } : { kind: 'test', test: T.id }));
        results(list, renders, correct, score, pct, time, timeUp);
      }
      show();
    }

    function results(list, renders, correct, score, pct, time, timeUp) {
      box.innerHTML = '';
      const pass = pct >= T.pass;
      box.appendChild(h('div.test-result' + (pass ? '.pass' : '.fail'),
        EL.ui.ring(pct, 110, 'Score'),
        h('div', h('h1', pass ? 'Passed' : 'Not passed yet'), h('p.lead', score + ' of ' + list.length + ' correct · ' + U.fmtTime(time) + (timeUp ? ' · time ran out' : '')),
          h('p', pass ? 'You reached the passing score of ' + T.pass + ' %.' : 'The passing score is ' + T.pass + ' %. Use the breakdown below to see which areas need another look.'))));
      // breakdown by subcategory
      const by = {};
      list.forEach((q, i) => {
        const k = q._sub || 'other';
        by[k] = by[k] || { n: 0, ok: 0 };
        by[k].n++;
        if (correct[i]) by[k].ok++;
      });
      const bd = h('div.breakdown');
      Object.keys(by).forEach((k) => {
        const s = R.subcategories[k];
        const p = (by[k].ok / by[k].n) * 100;
        bd.appendChild(h('div.bd-row', h('a', { href: s ? '#sub-' + k : '#tests' }, s ? s.title : 'Other'), EL.ui.progressBar(p), h('span.num', by[k].ok + '/' + by[k].n)));
      });
      box.appendChild(h('section', h('h2', 'By topic'), bd));
      EL.ext.run('testResult', box, { test: T, score, total: list.length, pct, pass, time });
      const rev = h('div.quiz-review');
      list.forEach((q, i) => {
        const r = EL.quiz.render(q, { number: i + 1, review: true });
        r.reveal(renders[i].value());
        if (q._lesson && R.lessons[q._lesson]) r.el.appendChild(h('a.small.q-src', { href: '#lesson-' + q._lesson }, 'From the lesson: ' + R.lessons[q._lesson].title));
        rev.appendChild(r.el);
      });
      box.appendChild(h('section', h('h2', 'Review'), EL.answers ? h('p.muted', 'You can come back to this review later: select this attempt’s date under “Your attempts” on the test’s page.') : null, rev));
      box.appendChild(h('div.quiz-nav', EL.ui.button('Back to test overview', intro, '', 'reset'), h('a.btn', { href: '#tests' }, 'All tests')));
      window.scrollTo(0, 0);
    }
  };

  /* ----------------------------------------------- a past test attempt
   * #attempt-<test>-<at>: the questions of one submitted attempt with the learner's answers,
   * rebuilt from the answers saved by js/core/answers.js. */
  EL.router.prefixes.push('attempt');
  EL.router.groups.attempt = 'tests';
  EL.router.titles.attempt = 'Test attempt';
  P.attempt = function (view, arg) {
    const k = String(arg || '').lastIndexOf('-');
    const id = k > 0 ? arg.slice(0, k) : '';
    const at = k > 0 ? Number(arg.slice(k + 1)) : 0;
    const T = R.tests[id];
    if (!T || !(at > 0)) return P.notfound(view, 'attempt-' + arg);
    view.dataset.title = T.title + ' — attempt';
    view.classList.add('cat-' + (T.category || 'analog'));
    const when = new Date(at).toLocaleString();
    view.appendChild(h('nav.crumbs', h('a', { href: '#tests' }, 'Tests'), h('a', { href: '#test-' + T.id }, T.title), h('span', when)));
    const set = EL.answers && EL.answers.get(T.id, at);
    const rec = EL.progress.tests(T.id).find((r) => r.at === at) || set;
    if (!set) {
      view.appendChild(h('header.page-head', h('h1', T.title), h('p.lead', 'Attempt of ' + when)));
      view.appendChild(h('div.empty', 'The questions and answers of this attempt were not saved. They are kept for your last ' + (EL.answers ? EL.answers.KEEP : 5) + ' attempts at each test, from the day this feature was added.'));
      view.appendChild(h('div.quiz-nav', h('a.btn', { href: '#test-' + T.id }, 'Back to the test')));
      return;
    }
    const pass = rec.pass != null ? rec.pass : rec.pct >= T.pass;
    view.appendChild(h('header.page-head', h('h1', T.title),
      h('p.lead', 'Attempt of ' + when + ' · ' + rec.score + ' of ' + rec.total + ' correct (' + rec.pct + ' %) · ' + U.fmtTime(rec.time || 0) + ' · ' + (pass ? 'Passed' : 'Not passed yet'))));
    const wrong = set.items.filter((it) => !it.ok).length;
    let only = false;
    const list = h('div.quiz-review.attempt-review');
    const tools = h('div.filter-row', EL.ui.segmented({
      label: 'Show',
      options: [['all', 'All questions (' + set.items.length + ')'], ['wrong', 'Marked wrong (' + wrong + ')']],
      value: 'all',
      onChange: (v) => { only = v === 'wrong'; draw(); },
    }));
    if (wrong && wrong < set.items.length) view.appendChild(tools);
    view.appendChild(list);
    function draw() {
      list.innerHTML = '';
      set.items.forEach((it, i) => {
        if (only && it.ok) return;
        const b = EL.answers.build(it);
        if (!b.q) {
          list.appendChild(h('div.question.q-gone', h('div.q-head', h('span.q-num', String(i + 1)), h('div.q-text',
            h('p', b.changed ? 'This question has been changed in the course since you took the test, so it can’t be shown as you saw it.' : 'This question is no longer in the course.'),
            h('p.muted', it.ok ? 'You answered it correctly.' : 'Your answer was marked wrong.')))));
          return;
        }
        const r = EL.quiz.render(b.q, { number: i + 1, review: true });
        r.reveal(b.value);
        if (b.lesson && R.lessons[b.lesson]) r.el.appendChild(h('a.small.q-src', { href: '#lesson-' + b.lesson }, 'From the lesson: ' + R.lessons[b.lesson].title));
        list.appendChild(r.el);
      });
    }
    draw();
    view.appendChild(h('div.quiz-nav', h('a.btn', { href: '#test-' + T.id }, 'Back to the test'), h('a.btn', { href: '#tests' }, 'All tests')));
  };

  /* ---------------------------------------------------------------- sims */
  P.sims = function (view) {
    view.appendChild(h('header.page-head', h('h1', 'Simulators & animations'), h('p.lead', 'Every animation and interactive tool on the site in one place. Animations show the process hidden inside a component; interactives let you change values and watch the circuit respond; tools help with everyday calculations.')));
    let filter = 'all';
    const seg = EL.ui.segmented({ label: 'Show', options: [['all', 'All'], ['animation', 'Animations'], ['interactive', 'Interactive'], ['tool', 'Tools'], ['bench', 'Lab benches']], value: 'all', onChange: (v) => { filter = v; draw(); } });
    view.appendChild(h('div.filter-row', seg));
    const out = h('div');
    view.appendChild(out);
    function draw() {
      out.innerHTML = '';
      groupBy(Object.values(R.sims).filter((s) => !s.hidden && (filter === 'all' || s.kind === filter)), out, (s) =>
        h('a.card.sim-card', { href: '#sim-' + s.id },
          h('div.card-top', h('span.card-ic', { html: EL.icon(s.kind === 'tool' ? 'grid' : s.kind === 'animation' ? 'wave' : s.kind === 'bench' ? 'flask' : 'chip') }), h('span.sim-kind.kind-' + s.kind, { animation: 'Animation', interactive: 'Interactive', tool: 'Tool', bench: 'Lab bench' }[s.kind] || s.kind)),
          h('h3', s.title), h('p', { html: EL.inlinePlain(s.description || '') })), 'Nothing here yet.');
    }
    draw();
  };

  /* --------------------------------------------------------------- tools */
  /** The big workbenches, each with its own route (#circuits, #builder, #cpu, #hdl, #multimeter) and a card on #tools.
   *  One with `page` brings its own page (#components: content/extra/components/page.js). */
  const WORKBENCHES = [
    { route: 'circuits', sim: 'analog-builder', icon: 'wave', title: 'Analog circuit builder',
      blurb: 'Place resistors, capacitors, diodes, transistors, op-amps and sources on a grid, wire them up and watch the voltages and currents.',
      points: ['Live DC, transient and AC simulation', 'Voltmeters, ammeters, an oscilloscope and a Bode plot', 'Example circuits from the lessons; save and export your own'] },
    { route: 'builder', sim: 'logic-builder', icon: 'gate', title: 'Logic circuit builder',
      blurb: 'Drag gates, switches, clocks, flip-flops and displays onto a grid, wire them up and watch the circuit run.',
      points: ['Live simulation with gate delays', 'Truth table and the minimal sum of products', 'Timing view; save and export your circuits'] },
    { route: 'cpu', sim: 'cpu-sim', icon: 'cpu', title: 'CPU simulator',
      blurb: 'Write a program in assembly for a small processor and step through it one clock cycle at a time.',
      points: ['See the datapath, registers and memory change', 'Fetch, decode and execute in register transfers', 'Example programs; save your own'] },
    { route: 'hdl', sim: 'hdl-sim', icon: 'code', title: 'HDL simulator',
      blurb: 'Write VHDL or Verilog and a testbench, run the simulation and read the waveforms.',
      points: ['VHDL and Verilog side by side', 'Waveform viewer with cursor and radix', 'Example designs and testbenches'] },
    { route: 'multimeter', sim: 'multimeter-bench', icon: 'meter', title: 'Multimeter bench',
      blurb: 'Practice with a digital and an analog multimeter: turn the dial, place the probes on a part and read the display or the needle.',
      points: ['Volts, ohms, amps, continuity, diode, capacitance and temperature', 'Twelve bench parts to probe, from a battery to a transistor', 'Every dial position, button and jack explained on a labeled diagram'] },
    { route: 'breadboard', sim: 'breadboard-bench', icon: 'board', title: 'Breadboard bench',
      blurb: 'Build on a virtual breadboard: push in parts and jumpers, switch on the power and measure any hole.',
      points: ['LEDs, buttons, sensors, a transistor, a 555 and a logic chip', 'See the hidden strips, the voltages and what a mistake does', 'The lesson has seven guided builds and eleven boards to repair'] },
    { route: 'components', sim: 'component-gallery', page: true, icon: 'part', title: 'Component gallery',
      blurb: 'See what electronic components look like, and their circuit symbols. Click one to read what it does.',
      points: ['Resistors to vacuum tubes, sorted into categories', 'One switch between real parts and symbols', 'Where each part is used and how to recognize it'] },
  ];

  P.tools = function (view) {
    view.appendChild(h('header.page-head', h('h1', 'Tools'), h('p.lead', 'Workbenches for building and running your own designs, plus the calculators and explorers from the lessons.')));
    const grid = h('div.tool-grid');
    WORKBENCHES.filter((w) => R.sims[w.sim]).forEach((w) =>
      grid.appendChild(h('a.card.tool-card', { href: '#' + w.route },
        h('span.tool-ic', { html: EL.icon(w.icon) }),
        h('h2', w.title),
        h('p', w.blurb),
        h('ul', w.points.map((t) => h('li', t))),
        h('span.tool-open', 'Open', h('span', { html: EL.icon('chevron') })))));
    view.appendChild(grid);
    const big = new Set(WORKBENCHES.map((w) => w.sim));
    const rest = Object.values(R.sims).filter((s) => !s.hidden && !s.aliasOf && s.kind === 'tool' && !big.has(s.id));
    if (rest.length) {
      view.appendChild(h('h2.tool-more', 'Calculators and explorers'));
      groupBy(rest, view, (s) =>
        h('a.card.sim-card', { href: '#sim-' + s.id },
          h('div.card-top', h('span.card-ic', { html: EL.icon('grid') }), h('span.sim-kind.kind-tool', 'Tool')),
          h('h3', s.title), h('p', { html: EL.inlinePlain(s.description || '') })), '');
    }
  };

  WORKBENCHES.filter((w) => !w.page).forEach((w) => {
    /* #circuits, #builder, #cpu, #hdl, #multimeter: the workbench as a full page (same as #sim-<id>, filed under Tools). */
    P[w.route] = function (view) {
      P.sim(view, w.sim, { crumb: ['#tools', 'Tools'] });
    };
  });

  P.sim = function (view, id, opts) {
    const S = R.sims[id];
    if (!S) return P.notfound(view, 'sim-' + id);
    const crumb = (opts && opts.crumb) || ['#sims', 'Simulators'];
    view.dataset.title = S.title;
    view.classList.add('cat-' + (S.category || 'analog'));
    view.appendChild(h('nav.crumbs', h('a', { href: crumb[0] }, crumb[1]), h('span', S.title)));
    view.appendChild(h('header.page-head', h('h1', S.title), S.description ? h('p.lead', { html: EL.inline(S.description) }) : null));
    const stage = h('div.sim-page');
    view.appendChild(stage);
    EL.simHost.mount(stage, id, { hideHead: false });
    if (S.howto) view.appendChild(h('section.prose.sim-howto', { html: EL.md(S.howto) }));
    const uses = Object.values(R.lessons).filter((l) => l.blocks.some((b) => b.type === 'sim' && b.id === id));
    const labs = Object.values(R.labs).filter((l) => l.sim && l.sim.id === id);
    if (uses.length || labs.length) {
      const g = h('div.related-grid');
      uses.forEach((l) => g.appendChild(h('a.related-card', { href: '#lesson-' + l.id, html: EL.icon('book') + '<b>Lesson</b><span>' + esc(l.title) + '</span>' })));
      labs.forEach((l) => g.appendChild(h('a.related-card', { href: '#lab-' + l.id, html: EL.icon('flask') + '<b>Lab</b><span>' + esc(l.title) + '</span>' })));
      view.appendChild(h('section.lesson-related', h('h2', 'Used in'), g));
    }
  };
})();
