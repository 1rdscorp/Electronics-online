/* Electronics Online — the #review page: a spaced-repetition deck of the questions the learner
 * missed (logic in js/core/review.js), plus its places elsewhere: a card on Home, a menu entry,
 * a section on My progress and a "Review" section in Settings. */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;
  const RV = EL.review;

  EL.icons.repeat = '<path d="M4 12a8 8 0 0 1 13.7-5.7"/><path d="M17.7 2.3v4h-4"/><path d="M20 12a8 8 0 0 1-13.7 5.7"/><path d="M6.3 21.7v-4h4"/>';
  EL.router.titles.review = 'Review';

  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  const BOX_DAYS = ['', '1 day', '3 days', '7 days', '14 days', '30 days'];
  const sessionSize = () => Number(EL.settings.get('reviewSession')) || 20;
  const note = (text, ...kids) => h('p.rv-note', h('span.rv-note-ic', { html: EL.icon('info') }), h('span', text, ...kids));

  /* ---------------------------------------------------------------- page */
  EL.pages.review = function (view) {
    view.dataset.title = 'Review';
    const root = h('div.rv-page');
    view.appendChild(root);
    overview(root);
  };

  function overview(root) {
    root.innerHTML = '';
    const removed = RV.takeRemoved();
    const st = RV.stats();
    root.appendChild(h('header.page-head', h('h1', 'Review'),
      h('p.lead', 'Questions you miss in quizzes, tests and practice come back here. Get one right and it waits longer before it returns: 1, 3, 7, 14, then 30 days. Miss it and it comes back tomorrow.')));
    if (removed) root.appendChild(note(removed === 1 ? '1 card was removed because its lesson changed.' : removed + ' cards were removed because their lesson changed.'));
    if (!EL.settings.get('reviewCollect')) root.appendChild(note('Collecting missed questions is turned off, so new misses are not added. ', h('a', { href: '#prefs' }, 'Change this in Settings')));

    if (!st.total) {
      root.appendChild(h('section.rv-empty',
        h('span.rv-empty-ic', { html: EL.icon(st.mastered ? 'trophy' : 'repeat') }),
        st.mastered ? h('h2', 'All clear') : h('h2', 'No cards yet'),
        st.mastered
          ? h('p', 'You have mastered ' + plural(st.mastered, 'card') + '. Nothing is waiting for review. New questions you miss will appear here.')
          : h('p', 'When you miss a question in a lesson quiz, a test or a practice set, it lands here as a card. It comes back tomorrow, then after a few days, then after a few weeks, until you know it.'),
        h('div.btn-row', h('a.btn.btn-primary', { href: '#learn' }, 'Go to the lessons'), h('a.btn', { href: '#practice' }, 'Practice'), h('a.btn', { href: '#tests' }, 'Tests'))));
      return;
    }

    const sumBox = h('div');
    root.appendChild(sumBox);
    const drawSummary = () => {
      sumBox.innerHTML = '';
      sumBox.appendChild(summaryPanel(root, RV.stats()));
    };
    drawSummary();

    // the cards
    const list = RV.entries();
    const LIMIT = 30;
    const ul = h('ul.rv-list');
    const sec = h('section.rv-cards',
      h('div.rv-cards-head', h('h2', 'Cards in your deck'), EL.ui.button('Clear the deck', () => clearDeck(root), 'small danger', 'trash')),
      h('p.muted.small', 'Oldest due first. Removing a card does not change your scores.'),
      ul);
    const onRemove = () => {
      if (!RV.stats().total) overview(root);
      else drawSummary();
    };
    const draw = (all) => {
      ul.innerHTML = '';
      (all ? list : list.slice(0, LIMIT)).forEach(([k, c]) => ul.appendChild(cardRow(k, c, onRemove)));
    };
    draw(false);
    if (list.length > LIMIT) {
      const more = h('button.link-btn.rv-more', { type: 'button' }, 'Show all ' + list.length + ' cards');
      more.onclick = () => {
        draw(true);
        more.remove();
      };
      sec.appendChild(more);
    }
    root.appendChild(sec);
  }

  function deckLine(st) {
    const bits = [plural(st.total, 'card') + ' in your deck'];
    if (st.mastered) bits.push(st.mastered + ' mastered');
    if (st.due && st.next) bits.push('next after today: ' + RV.fmtDate(st.next));
    return bits.join(' · ');
  }

  function summaryPanel(root, st) {
    const N = sessionSize();
    const panel = h('section.rv-summary');
    const head = h('div.rv-due');
    if (st.due) {
      head.append(h('b.rv-big', String(st.due)), h('div', h('h2', (st.due === 1 ? 'question' : 'questions') + ' to review today'), h('p.muted', deckLine(st))));
    } else {
      head.append(h('span.rv-big.rv-clear', { html: EL.icon('check') }),
        h('div', h('h2', 'Nothing due today'), h('p.muted', 'Next review: ' + RV.fmtDue(st.next) + ', ' + plural(st.nextCount, 'card') + '. ' + deckLine(st) + '.')));
    }
    const btns = h('div.btn-row.rv-actions');
    if (st.due) btns.appendChild(EL.ui.button(st.due > N ? 'Start review: ' + N + ' of ' + st.due : 'Start review', () => startSession(root, RV.dueKeys(N), false), 'primary lg', 'play'));
    btns.appendChild(EL.ui.button('Practise all cards now', () => startSession(root, RV.allKeys(), true), st.due ? 'ghost' : '', 'repeat'));
    panel.append(head, btns, h('p.rv-help', 'Practising all cards now does not move any card up a box. A wrong answer still sends a card back to box 1.'));

    const max = Math.max(1, ...st.boxes.slice(1));
    const boxes = h('div.rv-boxes', { role: 'list', 'aria-label': 'Cards per box' });
    for (let b = 1; b <= 5; b++) {
      boxes.appendChild(h('div.rv-box', { role: 'listitem', 'aria-label': 'Box ' + b + ': ' + plural(st.boxes[b], 'card') + ', back every ' + BOX_DAYS[b] },
        h('span.rv-box-bar', { 'aria-hidden': 'true' }, h('span', { style: { height: (st.boxes[b] ? Math.max(8, Math.round((st.boxes[b] / max) * 100)) : 0) + '%' } })),
        h('b.rv-box-n', String(st.boxes[b])),
        h('span.rv-box-name', 'Box ' + b),
        h('span.rv-box-days', BOX_DAYS[b])));
    }
    boxes.appendChild(h('div.rv-box.rv-box-done', { role: 'listitem', 'aria-label': plural(st.mastered, 'card') + ' mastered' },
      h('span.rv-box-ic', { html: EL.icon('trophy'), 'aria-hidden': 'true' }),
      h('b.rv-box-n', String(st.mastered)),
      h('span.rv-box-name', 'Mastered'),
      h('span.rv-box-days', 'left the deck')));
    panel.appendChild(boxes);
    return panel;
  }

  function cardRow(key, c, onRemove) {
    const inf = RV.info(key);
    const due = c.due <= RV.today();
    const rm = h('button.icon-btn.small.rv-remove', { type: 'button', 'aria-label': 'Remove this card', title: 'Remove this card', html: EL.icon('trash') });
    const li = h('li.rv-item' + (inf.category ? '.cat-' + inf.category : ''),
      h('div.rv-item-main',
        h('a.rv-src', { href: inf.href, html: EL.icon(inf.icon) + '<span>' + esc(inf.label) + ': ' + esc(inf.title) + '</span>' }),
        h('div.rv-q', { html: EL.inlinePlain(inf.preview) })),
      h('div.rv-item-meta',
        h('span.badge.rv-boxbadge', 'Box ' + c.box),
        h('span' + (due ? '.rv-due-now' : '.muted'), due ? 'due today' : 'due ' + RV.fmtDate(c.due))),
      rm);
    rm.onclick = () => {
      RV.remove(key);
      li.remove();
      EL.ui.toast('Card removed');
      onRemove();
    };
    return li;
  }

  async function clearDeck(root) {
    const n = RV.stats().total;
    const ok = await EL.ui.confirm('Clear the review deck?', 'All ' + plural(n, 'card') + ' leave the deck. Your quiz scores, test results and mastered count stay.', 'Clear the deck', true);
    if (!ok) return;
    RV.clear();
    EL.ui.toast('The review deck is empty');
    overview(root);
  }

  /* ------------------------------------------------------------- session */
  function startSession(root, keys, early) {
    keys = keys.filter((k) => RV.has(k) && RV.signature(k));
    if (!keys.length) {
      EL.ui.toast('There is nothing to review right now.');
      overview(root);
      return;
    }
    session(root, keys, early);
  }

  function moveText(res, ok) {
    if (!res) return ok ? 'Right.' : 'Not this time.';
    if (!ok) return 'Back to box 1. You will see it again tomorrow.';
    if (res.mastered) return 'Mastered! This card leaves your deck.';
    if (res.early) return 'Right. A practice run does not move cards, so it stays in box ' + res.to + '.';
    const n = RV.daysBetween(RV.today(), res.due);
    return 'Moved up to box ' + res.to + '. It comes back in ' + plural(n, 'day') + ', on ' + RV.fmtDate(res.due) + '.';
  }

  function session(root, keys, early) {
    root.innerHTML = '';
    window.scrollTo(0, 0);
    const done = [];
    let idx = 0;
    const rng = U.rng();
    const back = h('a', { href: '#review' }, 'Review');
    back.onclick = (e) => {
      e.preventDefault();
      overview(root);
    };
    root.appendChild(h('nav.crumbs', back, h('span', early ? 'Practice run' : 'Review session')));
    root.appendChild(h('header.page-head.rv-sess-head', h('h1', early ? 'Practice run' : 'Review session'),
      h('p.muted', early
        ? 'All ' + plural(keys.length, 'card') + ' in your deck. Right answers do not move cards up; a wrong answer sends a card back to box 1.'
        : plural(keys.length, 'card') + ', oldest due first. A right answer moves a card up a box; a wrong one sends it back to box 1.')));
    const wrap = h('div.quiz.rv-session' + (early ? '.rv-early' : ''));
    const count = h('span.quiz-count');
    const top = h('div.quiz-top', h('span.quiz-title', early ? 'Practice run' : 'Review'), count);
    const dots = h('div.quiz-dots', { 'aria-hidden': 'true' });
    keys.forEach(() => dots.appendChild(h('span.qdot')));
    const from = h('div.rv-from');
    const stage = h('div.quiz-stage');
    const move = h('div.rv-move', { 'aria-live': 'polite' });
    const nav = h('div.quiz-nav');
    wrap.append(top, dots, from, stage, move, nav);
    root.appendChild(wrap);

    function show() {
      const key = keys[idx];
      const q = RV.has(key) ? RV.question(key, rng.int(1, 1e9)) : null;
      if (!q) {
        // the card or its question went away during the session
        dots.children[idx].classList.add('done');
        return advance();
      }
      const inf = RV.info(key);
      const card = RV.get(key);
      wrap.dataset.card = key;
      count.textContent = 'Card ' + (idx + 1) + ' of ' + keys.length;
      dots.querySelectorAll('.qdot').forEach((d, k) => d.classList.toggle('current', k === idx));
      wrap.classList.remove('cat-analog', 'cat-digital');
      if (inf.category) wrap.classList.add('cat-' + inf.category);
      from.innerHTML = '';
      from.append(h('span.rv-from-ic', { html: EL.icon(inf.icon) }),
        h('span', inf.kind === 'practice' ? 'From practice: ' : 'From the ' + inf.kind + ': ', h('a', { href: inf.href }, inf.title)),
        card ? h('span.badge.rv-boxbadge', 'Box ' + card.box) : null);
      stage.innerHTML = '';
      move.innerHTML = '';
      move.className = 'rv-move';
      nav.innerHTML = '';
      const r = EL.quiz.render(q, { number: idx + 1, rng, instant: false });
      stage.appendChild(r.el);
      const last = idx === keys.length - 1;
      const check = EL.ui.button('Check answer', null, 'primary');
      const next = EL.ui.button(last ? 'See summary' : 'Next card', null, 'primary', 'arrowRight');
      next.hidden = true;
      const end = h('button.link-btn.rv-end', { type: 'button' }, 'End session');
      check.disabled = !r.answered();
      r.el.addEventListener('qchange', () => (check.disabled = !r.answered()));
      const doCheck = () => {
        if (!r.answered() || r.locked()) return;
        const ok = r.grade();
        RV.last = null;
        EL.quiz.emitResult(q, ok, { kind: 'review', card: key, early });
        // the deck's 'question' listener grades the card; answer directly only if it did not run
        const res = RV.last && RV.last.key === key ? RV.last : RV.answer(key, ok, { early });
        done.push({ key, correct: ok, res, inf });
        dots.children[idx].classList.remove('current');
        dots.children[idx].classList.add(ok ? 'right' : 'wrong');
        move.className = 'rv-move ' + (ok ? (res && res.mastered ? 'mastered' : 'up') : 'down');
        move.innerHTML = EL.icon(ok ? (res && res.mastered ? 'trophy' : 'arrowRight') : 'reset') + '<span>' + esc(moveText(res, ok)) + '</span>';
        check.hidden = true;
        next.hidden = false;
        next.focus({ preventScroll: true });
      };
      r.el.addEventListener('qsubmit', () => (r.locked() ? next.click() : doCheck()));
      check.onclick = doCheck;
      next.onclick = advance;
      end.onclick = finish;
      nav.append(check, next, end);
      const first = r.el.querySelector('input,select');
      if (first && idx > 0) first.focus({ preventScroll: true });
    }
    function advance() {
      if (idx < keys.length - 1) {
        idx++;
        show();
        wrap.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else finish();
    }
    function finish() {
      summary(root, done, early);
    }
    show();
  }

  function summary(root, done, early) {
    if (!done.length) return overview(root);
    root.innerHTML = '';
    window.scrollTo(0, 0);
    const right = done.filter((d) => d.correct).length;
    const pct = Math.round((right / done.length) * 100);
    const up = done.filter((d) => d.correct && d.res && !d.res.early && !d.res.mastered).length;
    const mastered = done.filter((d) => d.res && d.res.mastered).length;
    const reset = done.length - right;
    const bits = [];
    if (up) bits.push(plural(up, 'card') + ' moved up');
    if (mastered) bits.push(mastered + ' mastered');
    if (reset) bits.push(plural(reset, 'card') + ' back to box 1');
    if (early && right) bits.push('right answers stayed in their box');
    const back = h('a', { href: '#review' }, 'Review');
    back.onclick = (e) => {
      e.preventDefault();
      overview(root);
    };
    root.append(h('nav.crumbs', back, h('span', 'Summary')),
      h('header.page-head', h('h1', early ? 'Practice run done' : 'Review done')),
      h('div.quiz-result.rv-result', EL.ui.ring(pct, 84, 'Right'),
        h('div', h('h3', right + ' of ' + done.length + ' right'), h('p', bits.join(' · ') + '.'))));

    const ul = h('ul.rv-moves');
    done.forEach((d) => {
      const r = d.res;
      const txt = !r ? (d.correct ? 'right' : 'missed') : !d.correct ? (r.from > 1 ? 'box ' + r.from + ' → 1' : 'back to box 1') : r.mastered ? 'mastered' : r.early ? 'stays in box ' + r.to : 'box ' + r.from + ' → ' + r.to;
      ul.appendChild(h('li.' + (d.correct ? 'ok' : 'no'),
        h('span.rv-mv-ic', { html: EL.icon(d.correct ? 'check' : 'x') }),
        h('a', { href: d.inf.href }, d.inf.title),
        h('span.rv-mv', txt)));
    });
    root.appendChild(h('section.rv-sum-sec', h('h2', 'Card by card'), ul));

    const st = RV.stats();
    const N = sessionSize();
    let line;
    if (st.due) line = plural(st.due, 'card') + (st.due === 1 ? ' is' : ' are') + ' still due today.';
    else if (st.next) line = 'Nothing else is due today. Next review: ' + RV.fmtDue(st.next) + ', ' + plural(st.nextCount, 'card') + '.';
    else line = 'Your deck is empty. Well done!';
    const btns = h('div.btn-row');
    if (st.due && !early) btns.appendChild(EL.ui.button(st.due > N ? 'Review the next ' + N : 'Review ' + (st.due === 1 ? 'it' : 'them') + ' now', () => startSession(root, RV.dueKeys(N), false), 'primary', 'play'));
    btns.appendChild(EL.ui.button('Back to the deck', () => overview(root), st.due && !early ? '' : 'primary', 'repeat'));
    root.appendChild(h('section.rv-sum-sec', h('h2', 'What’s next'), h('p', line), btns));
  }

  /* --------------------------------------------------------- other pages */
  EL.ext.add('home', (view) => {
    const st = RV.stats();
    if (!st.total) return;
    if (st.due) {
      view.appendChild(h('section.rv-home',
        h('span.rv-home-ic', { html: EL.icon('repeat') }),
        h('div.rv-home-text', h('b', plural(st.due, 'question') + ' to review today'), h('span', 'Questions you missed come back until they stick.')),
        h('a.btn.btn-primary', { href: '#review', html: EL.icon('play') + '<span>Review</span>' })));
    } else {
      view.appendChild(h('p.rv-home-line', h('span.rv-home-line-ic', { html: EL.icon('repeat') }),
        h('span', 'Review deck: ' + plural(st.total, 'card') + ', next due ' + RV.fmtDate(st.next) + '. '),
        h('a', { href: '#review' }, 'Open the deck')));
    }
  });

  EL.ext.add('menu', (items) => {
    if (items.some((it) => it[0] === 'review')) return;
    const i = items.findIndex((it) => it[0] === 'practice');
    items.splice(i < 0 ? items.length : i + 1, 0, ['review', 'Review', 'repeat']);
  });

  // the header nav cannot take new items, so wide screens also reach the deck from the gear drawer
  EL.ext.add('drawerLinks', (foot, close) => foot.appendChild(h('a.btn.btn-small', { href: '#review', onclick: close }, 'Review deck')));

  EL.ext.add('progress', (view) => {
    const st = RV.stats();
    const sec = h('section.rv-prog',
      h('div.rv-prog-head', h('h2', 'Review deck'), h('a.btn.btn-small', { href: '#review', html: EL.icon('repeat') + '<span>Open the review deck</span>' })));
    if (!st.total && !st.mastered) {
      sec.appendChild(h('p.muted', 'No cards yet. Questions you miss in quizzes, tests and practice collect here, and come back on a schedule until you know them.'));
    } else {
      const mini = (v, l, cls) => h('div.rv-mini' + (cls || ''), h('b', String(v)), h('span', l));
      sec.appendChild(h('div.rv-prog-stats',
        mini(st.due, 'due today', st.due ? '.is-due' : ''),
        mini(st.total, st.total === 1 ? 'card in the deck' : 'cards in the deck'),
        mini(st.mastered, 'mastered'),
        mini(st.next ? RV.fmtDate(st.next) : '—', 'next after today')));
    }
    view.appendChild(sec);
  });

  EL.ext.add('prefs', (form, { sec, tog, seg }) => {
    sec('Review',
      tog('reviewCollect', 'Collect questions I miss for review', 'Missed questions from quizzes, tests and practice come back on a schedule.'),
      seg('reviewSession', 'Cards per review session'));
  });
})();
