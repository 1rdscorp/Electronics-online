/* Electronics Online — question renderer, quiz runner and exercise generators.
 *
 * Question shapes (all accept: q (markdown), explain (markdown), hint, figure (inline SVG string);
 * numeric and text also take placeholder, the form of the answer, shown under the empty answer box):
 *   {type:'mcq',     choices:[...], answer: 1}
 *   {type:'multi',   choices:[...], answer: [0,2]}
 *   {type:'tf',      answer: true}
 *   {type:'numeric', answer: 2.5, unit:'mA', tolerance: 0.02}   // relative tolerance
 *   {type:'text',    answer: ['ohm','ohms']}
 *   {type:'order',   items: ['first','second','third']}         // shown shuffled
 *   {type:'match',   pairs: [['V','volt'],['I','ampere']]}
 *   {type:'gen',     exercise: 'exercise-id'}                   // drawn from a generator
 * Any question may carry calc: the calculation behind its answer (see calc.js); its keys for the
 * site's engineering calculator are shown with the feedback, and before answering except in tests
 * (opts.test).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h, esc } = U;

  const Q = (EL.quiz = {});

  /* ------------------------------------------------------- generators */
  function pickVar(spec, rng) {
    if (Array.isArray(spec)) return rng.pick(spec);
    if (typeof spec === 'number') return spec;
    if (spec && spec.eseries) return rng.resistor(spec.min || 10, spec.max || 1e6, spec.eseries);
    if (spec && spec.list) return rng.pick(spec.list);
    if (spec && spec.min != null) {
      const step = spec.step || 1;
      return Number(rng.range(spec.min, spec.max, step).toFixed(6));
    }
    return 0;
  }

  /** Build a concrete question from an exercise definition. */
  function tolHelp(t) {
    if (t === 0) return ' The exact value is needed.';
    const pct = t == null ? 2 : t * 100;
    if (pct < 0.01) return ' The exact value is needed.';
    return ' Within ' + (+pct.toPrecision(2)) + ' % counts as correct.';
  }
  /** Text-only version of inline markup, for places that cannot hold HTML (select options). */
  const plain = (s) => {
    const d = document.createElement('div');
    d.innerHTML = EL.inline(String(s));
    return d.textContent;
  };

  Q.generate = function (ex, seed) {
    const rng = U.rng(seed);
    let p;
    if (typeof ex.generate === 'function') {
      p = ex.generate(rng, { fmt: U.fmt, sig: U.sig, ohm: U.ohm });
    } else if (ex.template) {
      const T = ex.template;
      const v = {};
      for (const k in T.vars || {}) v[k] = pickVar(T.vars[k], rng);
      for (const k in T.derived || {}) v[k] = U.evalExpr(T.derived[k], v);
      p = {
        q: U.fill(T.q, v),
        type: T.type || 'numeric',
        answer: T.type === 'mcq' ? T.answer : U.evalExpr(T.answer, v),
        unit: T.unit,
        tolerance: T.tolerance,
        choices: T.choices && T.choices.map((c) => U.fill(c, v)),
        solution: (T.solution || []).map((s) => U.fill(s, v)),
        hint: T.hint,
        placeholder: T.placeholder,
      };
      // calculator keys: the template's calc (or its answer expression) with the drawn numbers put in
      if (EL.calc && (T.type || 'numeric') === 'numeric') {
        const src = T.calc != null ? T.calc : typeof T.answer === 'string' ? T.answer : null;
        if (src != null) p.calc = EL.calc.fromTemplate(src, v, T.derived, T.q);
      }
    } else p = { q: 'This exercise has no generator.', type: 'tf', answer: true };
    p.type = p.type || 'numeric';
    p.solution = p.solution || [];
    p.explain = p.explain || (p.solution.length ? p.solution.join('\n\n') : '');
    p.exercise = ex.id;
    p.seed = rng.seed;
    return p;
  };

  /** Resolve 'gen' questions into concrete ones. */
  Q.resolve = function (q, seed) {
    if (q && q.type === 'gen') {
      const ex = EL.registry.exercises[q.exercise];
      if (!ex) return { type: 'tf', q: 'Missing exercise "' + q.exercise + '". Answer True to continue.', answer: true };
      return Q.generate(ex, seed);
    }
    return q;
  };

  /* --------------------------------------------------------- checking */
  Q.check = function (q, value) {
    switch (q.type) {
      case 'mcq':
        return value != null && Number(value) === Number(q.answer);
      case 'multi': {
        const a = (q.answer || []).map(Number).sort().join(',');
        return (value || []).map(Number).sort().join(',') === a;
      }
      case 'tf':
        return value != null && String(value) === String(q.answer);
      case 'numeric': {
        const n = U.parseNum(value, q.unit);
        return U.numEqual(n, Number(q.answer), q.tolerance == null ? 0.02 : q.tolerance);
      }
      case 'text': {
        const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ');
        // bit strings and codes: "1011 0101", "1011,0101" and "10110101" are the same answer
        const bits = (s) => (/^[\s,_0-9a-fA-FxXzZ]+$/.test(s) ? s.replace(/[\s,_]/g, '') : null);
        const ans = [].concat(q.answer);
        const v = norm(value);
        const same = (a, b) => (q.caseSensitive ? a === b : a.toLowerCase() === b.toLowerCase());
        return ans.some((a) => same(norm(a), v) || (bits(norm(a)) != null && bits(v) != null && same(bits(norm(a)), bits(v))));
      }
      case 'order':
        return Array.isArray(value) && value.join('\u0001') === q.items.join('\u0001');
      case 'match':
        return Array.isArray(value) && q.pairs.every((p, i) => value[i] === p[1]);
      default:
        return false;
    }
  };

  /** Human-readable correct answer. */
  Q.answerText = function (q) {
    switch (q.type) {
      case 'mcq': return q.choices[q.answer];
      case 'multi': return q.answer.map((i) => q.choices[i]).join('; ');
      case 'tf': return q.answer ? 'True' : 'False';
      case 'numeric': {
        const v = Number(q.answer);
        // exact integers (addresses, counts, capacities) are shown in full, not rounded to 4 figures
        const whole = Number.isInteger(v) && Math.abs(v) < 1e9;
        if (U.unitScale(q.unit)) return (whole ? String(v) : U.sig(v, 4)) + ' ' + q.unit;
        if (q.unit) return U.fmt(v, q.unit, { digits: 4 });
        // no unit: a plain number (no SI prefix); very large or small ones in powers of ten
        const a = Math.abs(v);
        if (whole) return String(v);
        if (!isFinite(v) || v === 0 || (a >= 1e-4 && a < 1e7)) return U.sig(v, 4);
        const e = Math.floor(Math.log10(a));
        return '$' + U.sig(v / Math.pow(10, e), 4) + ' \\times 10^{' + e + '}$';
      }
      case 'text': return [].concat(q.answer)[0];
      case 'order': return q.items.join(' → ');
      case 'match': return q.pairs.map((p) => p[0] + ' = ' + p[1]).join('; ');
      default: return '';
    }
  };

  /* -------------------------------------------------------- rendering */
  /**
   * Render one question. opts: {number, onAnswer(correct,value), instant (bool), rng, review}
   * Returns {el, value(), answered(), grade() -> correct, reveal()}
   */
  Q.render = function (q, opts = {}) {
    const el = h('div.question', { 'data-type': q.type });
    const rng = opts.rng || U.rng();
    let value = q.type === 'multi' ? [] : null;
    let locked = false;
    const head = h('div.q-head');
    if (opts.number) head.appendChild(h('span.q-num', String(opts.number)));
    head.appendChild(h('div.q-text', { html: EL.md(q.q) }));
    el.appendChild(head);
    if (q.figure) el.appendChild(h('div.q-figure', { html: EL.sanitizeSvg(q.figure) }));
    const body = h('div.q-body');
    el.appendChild(body);
    const changed = () => el.dispatchEvent(new CustomEvent('qchange'));

    if (q.type === 'mcq' || q.type === 'multi' || q.type === 'tf') {
      const choices = q.type === 'tf' ? ['True', 'False'] : q.choices || [];
      const order = q.type === 'tf' || q.fixedOrder ? choices.map((_, i) => i) : rng.shuffle(choices.map((_, i) => i));
      const name = U.uid('q');
      const list = h('div.choices', { role: q.type === 'multi' ? 'group' : 'radiogroup' });
      order.forEach((i, k) => {
        const id = name + '-' + i;
        const inp = h('input', { type: q.type === 'multi' ? 'checkbox' : 'radio', name, id, value: i });
        const lab = h('label.choice', { for: id }, inp, h('span.choice-key', String.fromCharCode(65 + k)), h('span.choice-text', { html: EL.inline(choices[i]) }));
        inp.addEventListener('change', () => {
          if (locked) return;
          if (q.type === 'multi') {
            value = Array.from(list.querySelectorAll('input:checked')).map((x) => Number(x.value));
          } else value = q.type === 'tf' ? (i === 0) : i;
          list.querySelectorAll('.choice').forEach((c) => c.classList.toggle('picked', c.querySelector('input').checked));
          changed();
          if (opts.instant && q.type !== 'multi') grade();
        });
        lab.dataset.idx = i;
        list.appendChild(lab);
      });
      body.appendChild(list);
      if (q.type === 'multi') body.appendChild(h('p.q-help', 'Select all that apply.'));
    } else if (q.type === 'numeric' || q.type === 'text') {
      const id = U.uid('qi');
      // The answer box is empty and plain: no example text inside it. What a question says about the form
      // of its answer (`placeholder`) is shown under the box instead.
      // a count ("How many gates…"): exact, no unit, a whole-number answer
      const count = q.type === 'numeric' && !q.unit && q.tolerance === 0 && Number.isInteger(Number(q.answer));
      const inp = h('input.q-input' + (q.type === 'numeric' ? '.q-number' : ''), {
        id,
        type: 'text',
        inputmode: q.type === 'numeric' ? 'decimal' : 'text',
        autocomplete: 'off',
        spellcheck: 'false',
        'aria-label': 'Your answer',
      });
      inp.addEventListener('input', () => {
        value = inp.value;
        changed();
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') el.dispatchEvent(new CustomEvent('qsubmit'));
      });
      const row = h('div.q-input-row', inp, q.unit ? h('span.q-unit', q.unit) : null);
      body.appendChild(row);
      if (q.type === 'numeric') body.appendChild(h('p.q-help', { html: count ? 'Type a whole number.' : 'Prefixes work: <code>4.7k</code>, <code>2.5m</code>, <code>10u</code>, <code>3e-3</code>.' + tolHelp(q.tolerance) }));
      // the form of the answer, where the question gives one: an example ("e.g. 3F", "1011 0010") or a
      // description ("4 bits", "name of the gate")
      const form = q.placeholder == null ? '' : String(q.placeholder).trim();
      const plain = form.replace(/^e\.g\.,?\s*/i, '');
      if (plain && !(count && /whole number/i.test(plain))) {
        const example = plain !== form || !/[a-z]{3,}/.test(plain);
        body.appendChild(example ? h('p.q-help', 'Write it like ', h('code', plain), '.') : h('p.q-help', 'Expected: ' + plain.replace(/\.$/, '') + '.'));
      }
    } else if (q.type === 'order') {
      let items = rng.shuffle(q.items.slice());
      if (items.join() === q.items.join() && items.length > 1) items = items.slice(1).concat(items[0]);
      value = items.slice();
      const ol = h('ol.order-list');
      const draw = () => {
        ol.innerHTML = '';
        value.forEach((it, i) => {
          const up = h('button.icon-btn.small', { type: 'button', 'aria-label': 'Move up', html: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 15 6-6 6 6"/></svg>' });
          const dn = h('button.icon-btn.small', { type: 'button', 'aria-label': 'Move down', html: EL.icon('chevronDown') });
          up.disabled = i === 0 || locked;
          dn.disabled = i === value.length - 1 || locked;
          up.onclick = () => { [value[i - 1], value[i]] = [value[i], value[i - 1]]; draw(); changed(); };
          dn.onclick = () => { [value[i + 1], value[i]] = [value[i], value[i + 1]]; draw(); changed(); };
          ol.appendChild(h('li', h('span.order-text', { html: EL.inline(it) }), h('span.order-btns', up, dn)));
        });
      };
      draw();
      body.appendChild(ol);
      el._redrawOrder = draw;
    } else if (q.type === 'match') {
      const rights = rng.shuffle(q.pairs.map((p) => p[1]));
      value = q.pairs.map(() => null);
      const tbl = h('div.match-grid');
      q.pairs.forEach((p, i) => {
        const sel = h('select', { 'aria-label': 'Match for ' + plain(p[0]) });
        sel.appendChild(h('option', { value: '' }, 'Choose…'));
        rights.forEach((r) => sel.appendChild(h('option', { value: r }, plain(r))));
        sel.addEventListener('change', () => {
          value[i] = sel.value || null;
          changed();
        });
        tbl.appendChild(h('div.match-left', { html: EL.inline(p[0]) }));
        tbl.appendChild(sel);
      });
      body.appendChild(tbl);
    }

    const fb = h('div.q-feedback', { 'aria-live': 'polite' });
    el.appendChild(fb);
    const calcOn = () => q.calc != null && EL.calc && EL.calc.enabled();
    let calcWrap = null;
    if (calcOn() && !opts.review && !opts.test) {
      const cb = h('button.link-btn.q-calc-btn', { type: 'button', html: EL.icon('calc') + ' Show the calculator keys' });
      let box = null;
      cb.onclick = () => {
        if (!box) {
          box = EL.calc.box(q.calc, { unit: q.unit, answer: q.answer });
          calcWrap.appendChild(box);
        } else box.hidden = !box.hidden;
        cb.lastChild.textContent = box.hidden ? ' Show the calculator keys' : ' Hide the calculator keys';
      };
      calcWrap = h('div.q-calc-wrap', cb);
      el.insertBefore(calcWrap, fb);
    }
    if (q.hint && EL.settings.get('showHints') && !opts.review) {
      const hb = h('button.link-btn.q-hint-btn', { type: 'button', html: EL.icon('bulb') + ' Show a hint' });
      const ht = h('div.q-hint', { html: EL.md(q.hint) });
      ht.hidden = true;
      hb.onclick = () => { ht.hidden = !ht.hidden; };
      el.insertBefore(h('div.q-hint-wrap', hb, ht), fb);
    }

    function answered() {
      if (q.type === 'multi') return value.length > 0;
      if (q.type === 'match') return value.every((v) => v);
      if (q.type === 'order') return true;
      return value != null && String(value).trim() !== '';
    }

    function showFeedback(correct) {
      fb.innerHTML = '';
      fb.className = 'q-feedback ' + (correct ? 'good' : 'bad');
      const title = h('div.fb-title', { html: EL.icon(correct ? 'check' : 'x') + '<span>' + (correct ? 'Correct' : 'Not quite') + '</span>' });
      fb.appendChild(title);
      if (!correct) fb.appendChild(h('div.fb-answer', { html: 'Answer: <b>' + EL.inline(Q.answerText(q)) + '</b>' }));
      if (q.explain) fb.appendChild(h('div.fb-explain', { html: EL.md(q.explain) }));
      if (q.solution && q.solution.length && !q.explain) fb.appendChild(h('div.fb-explain', { html: EL.md(q.solution.join('\n\n')) }));
      if (calcOn()) {
        if (calcWrap) { calcWrap.remove(); calcWrap = null; }
        fb.appendChild(EL.calc.box(q.calc, { unit: q.unit, answer: q.answer }));
      }
    }

    function lock(correct) {
      locked = true;
      el.classList.add('locked');
      el.querySelectorAll('input,select').forEach((i) => (i.disabled = true));
      if (q.type === 'mcq' || q.type === 'tf' || q.type === 'multi') {
        el.querySelectorAll('.choice').forEach((c) => {
          const i = Number(c.dataset.idx);
          const isAns = q.type === 'tf' ? (i === 0) === !!q.answer : q.type === 'multi' ? q.answer.includes(i) : i === Number(q.answer);
          if (isAns) c.classList.add('is-answer');
          else if (c.querySelector('input').checked) c.classList.add('is-wrong');
        });
      }
      if (el._redrawOrder) el._redrawOrder();
      el.classList.add(correct ? 'was-right' : 'was-wrong');
    }

    function grade() {
      if (locked) return Q.check(q, value);
      const correct = Q.check(q, value);
      lock(correct);
      showFeedback(correct);
      EL.ui.beep(correct);
      opts.onAnswer && opts.onAnswer(correct, value);
      return correct;
    }

    return {
      el,
      q,
      value: () => value,
      answered,
      grade,
      locked: () => locked,
      /** Lock and show the right answer without counting (used in review). */
      reveal(given) {
        if (given !== undefined) {
          value = given;
          // reflect the learner's answer in the inputs
          if (q.type === 'mcq' || q.type === 'tf' || q.type === 'multi') {
            el.querySelectorAll('.choice').forEach((c) => {
              const i = Number(c.dataset.idx);
              const on = q.type === 'multi' ? (given || []).includes(i) : q.type === 'tf' ? given != null && (i === 0) === !!given : Number(given) === i && given != null;
              c.querySelector('input').checked = on;
              c.classList.toggle('picked', on);
            });
          } else if (q.type === 'numeric' || q.type === 'text') {
            const inp = el.querySelector('.q-input');
            if (inp) inp.value = given == null ? '' : given;
          } else if (q.type === 'match') {
            el.querySelectorAll('.match-grid select').forEach((s, i) => (s.value = (given || [])[i] || ''));
          }
        }
        const correct = Q.check(q, value);
        lock(correct);
        showFeedback(correct);
        return correct;
      },
    };
  };

  /**
   * Announce a graded question: EL.emit('question', {q, correct, source}).
   * `source` says where the question lives so it can be shown again later (e.g. by the review deck):
   *   {kind:'lesson-quiz', lesson, i}          i = index in the lesson's quiz
   *   {kind:'test', test, lesson, i}            a lesson-quiz question drawn into a test
   *   {kind:'test', test, tq}                   tq = index in the test's own `questions`
   *   {kind:'practice', exercise}               a generated practice problem
   * A generated question (q.exercise set) can always be rebuilt as a fresh problem from its exercise.
   */
  Q.emitResult = function (q, correct, source, index) {
    if (!source) return;
    const src = Object.assign({}, source);
    if (index != null && src.i == null && src.kind === 'lesson-quiz') src.i = index;
    if (q && q.exercise && !src.exercise) src.exercise = q.exercise;
    EL.emit('question', { q, correct: !!correct, source: src });
  };

  /**
   * Run a set of questions one at a time.
   * opts: {title, feedback:'instant'|'end', shuffle, onFinish({score,total,pct,items}), intro, retry:true,
   *        source: {kind:'lesson-quiz', lesson} — tags EL 'question' events (see Q.emitResult)}
   */
  Q.run = function (container, questions, opts = {}) {
    const wrap = h('div.quiz');
    container.appendChild(wrap);
    const mode = opts.feedback || EL.settings.get('quizFeedback');

    function start() {
      wrap.innerHTML = '';
      const rng = U.rng();
      const origin = new Map(); // resolved question -> index in `questions` (for EL 'question' events)
      let list = questions.map((q, i) => {
        const r = Q.resolve(q, rng.int(1, 1e9) + i);
        origin.set(r, i);
        return r;
      });
      if (opts.shuffle !== false && EL.settings.get('shuffleQuestions')) list = rng.shuffle(list);
      if (opts.limit) list = list.slice(0, opts.limit);
      const results = [];
      let idx = 0;
      const bar = h('div.quiz-top', h('span.quiz-title', opts.title || 'Quiz'), h('span.quiz-count'));
      const dots = h('div.quiz-dots');
      list.forEach(() => dots.appendChild(h('span.qdot')));
      const stage = h('div.quiz-stage');
      const nav = h('div.quiz-nav');
      wrap.append(bar, dots, stage, nav);

      function show() {
        stage.innerHTML = '';
        nav.innerHTML = '';
        bar.querySelector('.quiz-count').textContent = 'Question ' + (idx + 1) + ' of ' + list.length;
        dots.querySelectorAll('.qdot').forEach((d, k) => d.classList.toggle('current', k === idx));
        const q = list[idx];
        const r = Q.render(q, { number: idx + 1, rng, instant: false });
        stage.appendChild(r.el);
        const checkBtn = EL.ui.button(mode === 'instant' ? 'Check answer' : idx === list.length - 1 ? 'Finish' : 'Next', null, 'primary');
        const nextBtn = EL.ui.button(idx === list.length - 1 ? 'See results' : 'Next question', null, 'primary', 'arrowRight');
        nextBtn.hidden = true;
        checkBtn.disabled = !r.answered();
        r.el.addEventListener('qchange', () => (checkBtn.disabled = !r.answered()));
        const doCheck = () => {
          if (!r.answered()) return;
          if (mode === 'instant') {
            if (r.locked()) return;
            const ok = r.grade();
            results[idx] = { q, value: r.value(), correct: ok };
            Q.emitResult(q, ok, opts.source, origin.get(q));
            dots.children[idx].classList.add(ok ? 'right' : 'wrong');
            checkBtn.hidden = true;
            nextBtn.hidden = false;
            nextBtn.focus();
          } else {
            const ok = Q.check(q, r.value());
            results[idx] = { q, value: r.value(), correct: ok };
            Q.emitResult(q, ok, opts.source, origin.get(q));
            dots.children[idx].classList.add('done');
            advance();
          }
        };
        r.el.addEventListener('qsubmit', () => (r.locked() ? nextBtn.click() : doCheck()));
        checkBtn.onclick = doCheck;
        nextBtn.onclick = advance;
        if (r.el.querySelector('.choice')) {
          // instant mode: picking a radio choice only selects; the button checks it
        }
        nav.append(checkBtn, nextBtn);
        const first = r.el.querySelector('input,select');
        if (first && opts.autofocus !== false && idx > 0) first.focus();
      }
      function advance() {
        if (idx < list.length - 1) {
          idx++;
          show();
          wrap.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else finish();
      }
      function finish() {
        const score = results.filter((x) => x && x.correct).length;
        const total = list.length;
        const pct = total ? Math.round((score / total) * 100) : 0;
        wrap.innerHTML = '';
        const msg = pct === 100 ? 'Perfect score!' : pct >= 80 ? 'Great work.' : pct >= 50 ? 'Good effort — review the ones you missed.' : 'Worth another look at the lesson, then try again.';
        const sum = h('div.quiz-result',
          EL.ui.ring(pct, 84, 'Score'),
          h('div', h('h3', score + ' / ' + total + ' correct'), h('p', msg))
        );
        wrap.appendChild(sum);
        const review = h('div.quiz-review');
        results.forEach((res, k) => {
          if (!res) return;
          const r = Q.render(res.q, { number: k + 1, review: true });
          r.reveal(res.value);
          review.appendChild(r.el);
        });
        const det = h('details.review-details', h('summary', 'Review answers'), review);
        if (mode === 'end') det.open = true;
        wrap.appendChild(det);
        if (opts.retry !== false) wrap.appendChild(h('div.quiz-nav', EL.ui.button('Try again', start, '', 'reset')));
        opts.onFinish && opts.onFinish({ score, total, pct, items: results });
      }
      show();
    }

    if (opts.intro) {
      const intro = h('div.quiz-intro', h('div', { html: EL.md(opts.intro) }), EL.ui.button('Start quiz', start, 'primary', 'play'));
      wrap.appendChild(intro);
    } else start();
    return wrap;
  };
})();
