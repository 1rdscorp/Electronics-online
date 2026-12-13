/* Electronics Online — saved test answers, so a past attempt can be reviewed (#attempt-<test>-<at>).
 *
 * When a test is submitted, each question and the learner's answer are saved. A question is kept
 * as where it came from, with the review deck's card keys (js/core/review.js), not as a copy:
 *   L:<lesson>:<i>   item i of a lesson's quiz
 *   T:<test>:<tq>    the test's own question tq
 *   X:<exercise>     a generated question with no lesson behind it
 * plus the item's signature at the time, so a question that was changed since is shown as changed
 * rather than as something the learner never saw. A generated question also keeps its seed, which
 * rebuilds the same numbers, and a short hash of what was asked, in case the generator changed.
 *
 * Stored with EL.store('testAnswers'):
 *   {v:1, sets:{'<test>@<at>': {test, at, score, total, pct, time, pass, items:[{k, s, a, ok, seed, g}]}},
 *    resetAt}
 *   k  card key (null if the question's origin is unknown)   s  signature of the item when answered
 *   a  the answer, compact: mcq index, multi indices, tf true/false, numeric/text string, order and
 *      match as indices into items / pairs (−1: no choice); null when not answered
 *   ok 1 if it was marked correct      seed, g  generated questions only
 * A saved set never changes. Only the newest KEEP sets of each test are kept, and at most MAX_BYTES
 * in all (the oldest go first), so the store stays well inside one sync document.
 * resetAt: when all progress was reset; sets older than that are left out, also when merging.
 * js/core/sync.js syncs the store as the document 'answers' and merges with EL.answers.merge.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const STORE = 'testAnswers';
  const KEEP = 5;
  const MAX_BYTES = 150 * 1024;

  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const badKey = (k) => k === '__proto__' || k === 'constructor' || k === 'prototype';
  const keysOf = (o) => (isObj(o) ? Object.keys(o).filter((k) => !badKey(k)) : []);
  const t = (v) => {
    const n = Math.round(Number(v));
    return isFinite(n) && n > 0 ? n : 0;
  };
  /** JSON with sorted keys: the same data always gives the same text. */
  function stable(v) {
    if (typeof v === 'function' || v === undefined) return undefined;
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map((x) => { const s = stable(x); return s === undefined ? 'null' : s; }).join(',') + ']';
    return '{' + Object.keys(v).sort().map((k) => {
      const s = stable(v[k]);
      return s === undefined ? null : JSON.stringify(k) + ':' + s;
    }).filter(Boolean).join(',') + '}';
  }
  const setKey = (test, at) => test + '@' + at;
  const empty = () => ({ v: 1, sets: {}, resetAt: 0 });

  /* --------------------------------------------------------- checking */
  function normAnswer(a) {
    if (a === null || a === undefined) return null;
    if (typeof a === 'boolean') return a;
    if (typeof a === 'number') return isFinite(a) ? a : null;
    if (typeof a === 'string') return a.slice(0, 200);
    if (Array.isArray(a)) return a.slice(0, 50).map((x) => (typeof x === 'number' && isFinite(x) ? Math.round(x) : -1));
    return null;
  }
  function normItem(it) {
    if (!isObj(it)) return null;
    const o = { k: typeof it.k === 'string' && /^[LTX]:./.test(it.k) ? it.k.slice(0, 200) : null, a: normAnswer(it.a), ok: it.ok ? 1 : 0 };
    if (typeof it.s === 'string' && it.s) o.s = it.s.slice(0, 20);
    if (t(it.seed)) o.seed = t(it.seed);
    if (typeof it.g === 'string' && it.g) o.g = it.g.slice(0, 20);
    return o;
  }
  /** A saved set, checked; null if it is not one. */
  function normSet(s) {
    if (!isObj(s) || typeof s.test !== 'string' || !s.test || badKey(s.test) || !t(s.at) || !Array.isArray(s.items)) return null;
    const total = t(s.total);
    const o = { test: s.test.slice(0, 200), at: t(s.at), score: Math.max(0, Math.round(Number(s.score) || 0)), total, pct: Math.max(0, Math.round(Number(s.pct) || 0)), time: Math.max(0, Math.round(Number(s.time) || 0)), pass: s.pass === true, items: [] };
    s.items.slice(0, 500).forEach((it) => {
      const n = normItem(it);
      if (n) o.items.push(n);
    });
    return o.items.length ? o : null;
  }
  /** The store, checked: bad sets are left out, each kept under its own key. */
  function norm(d) {
    const out = empty();
    if (!isObj(d)) return out;
    out.resetAt = t(d.resetAt);
    keysOf(d.sets).forEach((k) => {
      const s = normSet(d.sets[k]);
      if (s) out.sets[setKey(s.test, s.at)] = s;
    });
    return out;
  }

  /** Keep the newest KEEP sets of each test, at most MAX_BYTES in all, none older than resetAt. */
  function trim(d) {
    const order = keysOf(d.sets)
      .filter((k) => d.sets[k].at >= d.resetAt)
      .sort((x, y) => d.sets[y].at - d.sets[x].at || (x < y ? 1 : x > y ? -1 : 0));
    const per = {};
    let bytes = 0;
    const sets = {};
    order.forEach((k) => {
      const s = d.sets[k];
      per[s.test] = (per[s.test] || 0) + 1;
      if (per[s.test] > KEEP) return;
      const size = JSON.stringify(s).length + k.length + 6;
      if (bytes + size > MAX_BYTES) return;
      bytes += size;
      sets[k] = s;
    });
    return { v: 1, sets, resetAt: d.resetAt };
  }

  /**
   * Merge two stores (pure): every saved set from either side, the newest KEEP per test, none older
   * than the later reset. A set never changes once saved, so two copies of one are the same; if
   * they ever differ, both sides keep the same one. Commutative and idempotent.
   */
  function merge(a, b) {
    a = norm(a);
    b = norm(b);
    const out = { v: 1, sets: {}, resetAt: Math.max(a.resetAt, b.resetAt) };
    new Set(keysOf(a.sets).concat(keysOf(b.sets))).forEach((k) => {
      const x = a.sets[k];
      const y = b.sets[k];
      out.sets[k] = x && y ? (stable(x) >= stable(y) ? x : y) : x || y;
    });
    return trim(out);
  }

  /* --------------------------------------------------------- storage */
  let D = trim(norm(EL.store.get(STORE, null)));
  function save() {
    EL.store.set(STORE, D);
    EL.emit('answers', D);
  }
  /** Follow a reset made on another device (it arrives with the progress, e.g. by transfer code). */
  function followReset() {
    const r = EL.progress && EL.progress.data ? t(EL.progress.data().resetAt) : 0;
    if (r > D.resetAt) {
      D = trim(Object.assign({}, D, { resetAt: r }));
      save();
    }
  }
  EL.on('progress', followReset);

  /* ------------------------------------------------- packing answers */
  /** Where a test question came from, as a review-deck card key. */
  function keyOf(test, q) {
    if (q._lesson != null && q._qi != null) return 'L:' + q._lesson + ':' + q._qi;
    if (q._tq != null) return 'T:' + test + ':' + q._tq;
    if (q.exercise) return 'X:' + q.exercise;
    return null;
  }
  /** What a generated question asked, as a short hash (to notice a generator that changed). */
  const genSig = (q) => EL.review.hash(JSON.stringify([q.q, q.type, q.answer, q.choices || null, q.unit || null]));

  function pack(q, v) {
    if (v == null) return null;
    switch (q.type) {
      case 'mcq': return isFinite(Number(v)) ? Number(v) : null;
      case 'multi': return Array.isArray(v) ? v.map(Number) : null;
      case 'tf': return v === true || v === false ? v : null;
      case 'numeric':
      case 'text': return String(v).slice(0, 200);
      case 'order': return Array.isArray(v) ? v.map((x) => (q.items || []).indexOf(x)) : null;
      case 'match': return Array.isArray(v) ? v.map((x) => (x == null ? -1 : (q.pairs || []).findIndex((p) => p[1] === x))) : null;
      default: return null;
    }
  }
  function unpack(q, a) {
    if (a == null) return q.type === 'multi' ? [] : null;
    switch (q.type) {
      case 'mcq': return typeof a === 'number' ? a : null;
      case 'multi': return Array.isArray(a) ? a : [];
      case 'tf': return a === true || a === false ? a : null;
      case 'numeric':
      case 'text': return String(a);
      case 'order': return Array.isArray(a) ? a.map((i) => (q.items || [])[i]).filter((x) => x != null) : null;
      case 'match': return Array.isArray(a) ? a.map((i) => ((q.pairs || [])[i] ? q.pairs[i][1] : null)) : null;
      default: return null;
    }
  }

  /* --------------------------------------------------------------- API */
  EL.answers = {
    KEEP,
    MAX_BYTES,
    /**
     * Save a submitted test. list: the questions as asked (resolved, with _lesson/_qi/_tq);
     * values: the learner's answers (render.value(), undefined or null when not answered);
     * correct: the marks. info: {score, total, pct, time, pass}.
     */
    record(test, at, info, list, values, correct) {
      if (!test || !t(at) || !Array.isArray(list) || !list.length) return;
      const items = list.map((q, i) => {
        const k = keyOf(test, q);
        const it = { k, a: pack(q, values[i]), ok: correct[i] ? 1 : 0 };
        const s = k && EL.review ? EL.review.signature(k) : null;
        if (s) it.s = s;
        if (q.exercise && q.seed != null) {
          it.seed = q.seed;
          it.g = genSig(q);
        }
        return it;
      });
      const set = normSet(Object.assign({}, info, { test, at: t(at), items }));
      if (!set) return;
      D.sets[setKey(set.test, set.at)] = set;
      D = trim(D);
      save();
    },
    /** The saved set of one attempt, or null. */
    get(test, at) {
      const s = D.sets[setKey(test, t(at))];
      return s && s.at >= D.resetAt ? s : null;
    },
    has(test, at) {
      return !!EL.answers.get(test, at);
    },
    /**
     * Rebuild a saved question from the current content: {q, value} (value as for render.reveal),
     * {changed: true} when the question was edited since, or {missing: true} when it is gone.
     * lesson: the lesson it came from, if any.
     */
    build(it) {
      if (!it || !it.k || !EL.review || !EL.quiz) return { missing: true };
      const loc = EL.review.locate(it.k);
      const sig = EL.review.signature(it.k);
      if (!loc || !sig) return { missing: true };
      if (it.s && sig !== it.s) return { changed: true };
      let q;
      try {
        q = loc.type === 'X' ? EL.quiz.generate(loc.raw, it.seed) : EL.quiz.resolve(loc.raw, it.seed);
      } catch (e) {
        console.error('Saved question ' + it.k + ' could not be built', e);
        return { missing: true };
      }
      if (!q) return { missing: true };
      if (it.g && q.exercise && genSig(q) !== it.g) return { changed: true };
      return { q, value: unpack(q, it.a), lesson: loc.type === 'L' ? loc.id : null };
    },
    /** The stored data (read-only, please). */
    data: () => D,
    norm,
    merge,
    /** Take merged data in (from js/core/sync.js): saves it and emits 'answers' if it changed. */
    replace(next) {
      const n = trim(norm(next));
      if (stable(n) === stable(D)) return false;
      D = n;
      save();
      return true;
    },
  };

  /* ------------------------------------------------------------ backups */
  EL.ext.add('progressImport', (d) => {
    if (!d || d.merged || !isObj(d.answers)) return; // js/core/sync.js merges files itself
    EL.answers.replace(merge(D, d.answers));
  });
  EL.ext.add('progressReset', () => {
    D = empty();
    D.resetAt = Date.now();
    save();
  });
})();
