/* Electronics Online — progress sync with the learner's Claude account, and merging (Stage 6).
 *
 * 1. Merging. EL.sync.snapshot() takes a plain-JSON copy of what this browser has learned;
 *    EL.sync.mergeIn(snapshot) merges a copy from somewhere else (another device, a transfer code,
 *    a backup file) into this browser. Merging never wipes anything: the rules below are
 *    commutative (A into B gives what B into A gives) and idempotent (merging twice changes
 *    nothing). The rules, per store:
 *      progress  lessons: union; visited earliest, lastSeen latest; completed the earliest time that
 *                is newer than the latest "marked not done" (uncompleted); quiz attempts and best the
 *                larger, last from the newer attempt (quiz.at).
 *                labs: union; completed the earliest time; other fields from the newer `updated`.
 *                tests: union of attempts (identical ones once), by time, the last 30.
 *                practice: the whole record with more attempts (newer `at` on a tie).
 *                days: union, sorted, the last 400.  last: the newer.
 *                resetAt: the newer; anything older than it, from either side, is left out.
 *      review    per card the newer version (`last`); deletions win over older cards (tomb, kept
 *                60 days); clearedAt and resetAt drop older cards; mastered counts per device.
 *      settings  per key the newer change (EL.settings.times()); keys in EL.settings.DEVICE never
 *                travel. Keys from before change times existed lose to any timed change.
 *      studio    per lesson, practice set and test the newer `updated`; deletions win (tomb, 60 days).
 *      codeLang  the newer choice.
      answers   saved test answers (js/core/answers.js): every saved attempt from either side (a saved
                attempt never changes), the newest 5 per test, none older than the later reset.
 *    Ties are settled by comparing the two versions' JSON, so every device picks the same one.
 *    Tool saves (circuit builder, CPU and HDL simulators) are not merged: those tools keep their own
 *    state and have no deletion records, so deleted saves would come back.
 *
 * 2. Sign-in sync. Inside the claude.ai artifact viewer, a signed-in learner who turns sync on gets
 *    their progress stored privately in their Claude account (db documents under
 *    data/users/<id>/: progress, review, settings, studio, answers, meta; each {v:1, updatedAt, data}).
 *    Each document is read once definitively, merged in, written back if this browser added
 *    something, and followed live. Local changes are written 2 s after the last change, one write
 *    at a time per document, and only when the content changed.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h } = U;

  /* ================================================================ helpers */
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const badKey = (k) => k === '__proto__' || k === 'constructor' || k === 'prototype';
  const keysOf = (o) => (isObj(o) ? Object.keys(o).filter((k) => !badKey(k)) : []);
  const union = (a, b) => Array.from(new Set(keysOf(a).concat(keysOf(b))));
  /** A non-negative whole number (timestamps, counters); anything else is 0. */
  const t = (v) => {
    const n = Math.round(Number(v));
    return isFinite(n) && n > 0 ? n : 0;
  };
  /** A "completed" value as a time: a timestamp, or 1 for a bare `true`. */
  const ct = (v) => (v === true ? 1 : t(v));
  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const DAY = 864e5;
  const TOMB_MS = 60 * DAY;

  /** JSON with sorted keys and without undefined values: the same data always gives the same text. */
  function stable(v) {
    if (typeof v === 'function' || v === undefined) return undefined;
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map((x) => { const s = stable(x); return s === undefined ? 'null' : s; }).join(',') + ']';
    return '{' + Object.keys(v).sort().map((k) => {
      const s = stable(v[k]);
      return s === undefined ? null : JSON.stringify(k) + ':' + s;
    }).filter(Boolean).join(',') + '}';
  }
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const cmp = (a, b) => {
    const x = stable(a);
    const y = stable(b);
    return x < y ? -1 : x > y ? 1 : 0;
  };
  /** Of two versions with times ta and tb, the newer; on a tie the larger by stable JSON. */
  const newer = (a, ta, b, tb) => (ta > tb ? a : tb > ta ? b : cmp(a, b) >= 0 ? a : b);
  /** Copy of a plain object without dangerous keys. */
  const own = (o) => {
    const out = {};
    keysOf(o).forEach((k) => { out[k] = o[k]; });
    return out;
  };
  const minPos = (...xs) => {
    const v = xs.map(t).filter(Boolean);
    return v.length ? Math.min(...v) : 0;
  };
  const maxOf = (...xs) => Math.max(0, ...xs.map(t));
  const set = (o, k, v) => {
    if (v) o[k] = v;
    else delete o[k];
  };

  /* ========================================================= progress rules */
  function normP(p) {
    p = isObj(p) ? p : {};
    return {
      lessons: isObj(p.lessons) ? p.lessons : {},
      labs: isObj(p.labs) ? p.labs : {},
      tests: isObj(p.tests) ? p.tests : {},
      practice: isObj(p.practice) ? p.practice : {},
      days: Array.isArray(p.days) ? p.days.filter(isDay) : [],
      last: isObj(p.last) ? p.last : null,
      resetAt: t(p.resetAt),
      resetDay: isDay(p.resetDay) ? p.resetDay : '',
    };
  }

  function normQuiz(q) {
    if (!isObj(q)) return undefined;
    const o = { attempts: t(q.attempts), best: Math.min(100, t(q.best)) };
    if (q.last != null) o.last = Math.min(100, t(q.last));
    set(o, 'at', t(q.at));
    return o;
  }
  /** attempts and best: the larger; last: from the newer attempt (the larger on a tie). */
  function mergeQuiz(p, q) {
    p = normQuiz(p);
    q = normQuiz(q);
    if (!p || !q) return p || q;
    const o = { attempts: Math.max(p.attempts, q.attempts), best: Math.max(p.best, q.best) };
    const pa = t(p.at);
    const qa = t(q.at);
    const pl = p.last == null ? -1 : p.last;
    const ql = q.last == null ? -1 : q.last;
    const last = pa !== qa ? (pa > qa ? pl : ql) : Math.max(pl, ql);
    if (last >= 0) o.last = last;
    set(o, 'at', Math.max(pa, qa));
    return o;
  }

  /*
   * Completing a lesson is kept as three exact registers, so merging gives the same result in any
   * order: E, the earliest completion (doneFirst), D, the latest (doneLast), and U, the latest
   * "mark as not done" (uncompleted). `completed` is worked out from them: done when D is newer
   * than U (and than a reset), at E if E is newer too, else at D. doneFirst and doneLast are
   * stored only when they differ from `completed`, so most records carry neither.
   */
  function regs(l) {
    const c = ct(l.completed);
    return { E: minPos(l.doneFirst, c), D: Math.max(t(l.doneLast), c), U: t(l.uncompleted) };
  }
  /** One lesson record, tidied, and with everything older than a reset at R taken out (null if nothing is left). */
  function cleanLesson(l, R) {
    R = R || 0;
    const o = own(l);
    let { E, D, U } = regs(l);
    let visited = t(l.visited);
    let lastSeen = t(l.lastSeen);
    let quiz = normQuiz(l.quiz);
    if (R) {
      if (D < R) D = 0;
      if (U < R) U = 0;
      if (E < R) E = 0;
      if (lastSeen < R) lastSeen = 0;
      if (visited < R) visited = 0;
      if (quiz && t(quiz.at) < R) quiz = undefined;
      if (!lastSeen && !D && !U && !quiz) return null;
      if (!visited) visited = lastSeen;
    }
    const Ueff = Math.max(U, R);
    const C = D && D > Ueff ? (E && E > Ueff ? E : D) : 0;
    set(o, 'visited', visited);
    set(o, 'lastSeen', lastSeen);
    set(o, 'uncompleted', U);
    if (C) o.completed = C;
    else if ('completed' in l || E || D) o.completed = null;
    else delete o.completed;
    set(o, 'doneFirst', E && E !== C ? E : 0);
    set(o, 'doneLast', D && D !== C ? D : 0);
    if (quiz) o.quiz = quiz;
    else delete o.quiz;
    return o;
  }
  function mergeLesson(x, y, R) {
    x = isObj(x) ? x : null;
    y = isObj(y) ? y : null;
    if (!x || !y) return x || y ? cleanLesson(x || y, R) : null;
    const a = regs(x);
    const b = regs(y);
    // earliest-of values: leave out each side's values from before a reset first, then take the earliest
    const cut = (v) => (R && t(v) < R ? 0 : t(v));
    const live = (q) => (q && (!R || t(q.at) >= R) ? q : undefined);
    const o = Object.assign({}, own(y), own(x)); // other fields (none today): either side's
    o.visited = minPos(cut(x.visited), cut(y.visited));
    o.lastSeen = maxOf(x.lastSeen, y.lastSeen);
    o.uncompleted = Math.max(a.U, b.U);
    o.doneFirst = minPos(cut(a.E), cut(b.E));
    o.doneLast = Math.max(a.D, b.D);
    if ('completed' in x || 'completed' in y) o.completed = null;
    else delete o.completed;
    o.quiz = mergeQuiz(live(normQuiz(x.quiz)), live(normQuiz(y.quiz)));
    return cleanLesson(o, R);
  }

  /* Labs: completed is the earliest completion; the other fields come from the newer save. */
  const labContent = (l) => {
    const o = own(l);
    delete o.completed;
    delete o.updated;
    return o;
  };
  function cleanLab(l, R) {
    R = R || 0;
    const up = t(l.updated);
    if (R && up < R) return null;
    const o = labContent(l);
    const c = ct(l.completed);
    if ('completed' in l || c) o.completed = c && c >= R ? c : null;
    set(o, 'updated', up);
    return o;
  }
  function mergeLab(x, y, R) {
    x = isObj(x) ? x : null;
    y = isObj(y) ? y : null;
    if (!x || !y) return x || y ? cleanLab(x || y, R) : null;
    const cx = labContent(x);
    const cy = labContent(y);
    const o = newer(cx, t(x.updated), cy, t(y.updated)) === cx ? cx : cy;
    const cut = (v) => (R && ct(v) < R ? 0 : ct(v));
    o.completed = minPos(cut(x.completed), cut(y.completed)) || null;
    if (!o.completed && !('completed' in x) && !('completed' in y)) delete o.completed;
    o.updated = maxOf(x.updated, y.updated);
    return cleanLab(o, R);
  }

  function mergeAttempts(xa, ya, R) {
    const seen = new Map();
    [].concat(Array.isArray(xa) ? xa : [], Array.isArray(ya) ? ya : []).forEach((a) => {
      if (!isObj(a)) return;
      const o = own(a);
      o.at = t(a.at);
      if (R && o.at < R) return;
      const s = stable(o);
      if (!seen.has(s)) seen.set(s, o);
    });
    return Array.from(seen.entries())
      .sort((p, q) => p[1].at - q[1].at || (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0))
      .map((e) => e[1])
      .slice(-30);
  }

  function cleanPractice(p) {
    const o = own(p);
    ['attempts', 'correct', 'streak', 'best'].forEach((k) => { o[k] = t(p[k]); });
    set(o, 'at', t(p.at));
    return o;
  }
  function pickPractice(x, y) {
    x = isObj(x) ? cleanPractice(x) : null;
    y = isObj(y) ? cleanPractice(y) : null;
    if (!x || !y) return x || y;
    if (x.attempts !== y.attempts) return x.attempts > y.attempts ? x : y;
    return newer(x, t(x.at), y, t(y.at));
  }

  /** Merge two progress records (see the rules at the top). Pure: neither argument is changed. */
  function mergeProgress(a, b) {
    a = normP(a);
    b = normP(b);
    const R = Math.max(a.resetAt, b.resetAt);
    let rDay = '';
    if (R) {
      const days = [a, b].filter((s) => s.resetAt === R && s.resetDay).map((s) => s.resetDay).sort();
      rDay = days.length ? days[days.length - 1] : localDay(R);
    }
    const out = { lessons: {}, labs: {}, tests: {}, practice: {}, days: [], last: null };

    union(a.lessons, b.lessons).forEach((id) => {
      const m = mergeLesson(a.lessons[id], b.lessons[id], R);
      if (m) out.lessons[id] = m;
    });
    union(a.labs, b.labs).forEach((id) => {
      const m = mergeLab(a.labs[id], b.labs[id], R);
      if (m) out.labs[id] = m;
    });
    union(a.tests, b.tests).forEach((id) => {
      const list = mergeAttempts(a.tests[id], b.tests[id], R);
      if (list.length) out.tests[id] = list;
    });
    union(a.practice, b.practice).forEach((id) => {
      let x = a.practice[id];
      let y = b.practice[id];
      if (R) {
        if (isObj(x) && t(x.at) < R) x = null;
        if (isObj(y) && t(y.at) < R) y = null;
      }
      const m = pickPractice(x, y);
      if (m) out.practice[id] = m;
    });
    // days: after a reset, only days from the reset day on; the reset day itself only from a side
    // that already knew about the reset (its list holds activity after the reset only)
    const days = new Set();
    [a, b].forEach((s) => s.days.forEach((d) => {
      if (!R || d > rDay || (d === rDay && s.resetAt === R)) days.add(d);
    }));
    out.days = Array.from(days).sort().slice(-400);
    let la = a.last && t(a.last.at) >= R ? own(a.last) : null;
    let lb = b.last && t(b.last.at) >= R ? own(b.last) : null;
    if (la) la.at = t(la.at);
    if (lb) lb.at = t(lb.at);
    out.last = la && lb ? newer(la, la.at, lb, lb.at) : la || lb || null;
    if (R) {
      out.resetAt = R;
      if (rDay) out.resetDay = rDay;
    }
    return out;
  }
  function localDay(ms) {
    const d = new Date(ms);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* =========================================================== review rules */
  const cardTime = (c) => maxOf(c.last, c.added);
  /** A deck, checked (like EL.review.sanitize, but without reading the clock for missing values). */
  function normDeck(d, now) {
    d = isObj(d) ? d : {};
    const out = { v: 1, cards: {}, tomb: {}, clearedAt: t(d.clearedAt), resetAt: t(d.resetAt), mbase: 0, mdev: {} };
    keysOf(d.cards).forEach((k) => {
      const c = d.cards[k];
      if (!isObj(c) || !/^[LTX]:./.test(k)) return;
      const box = Math.round(Number(c.box));
      if (!(box >= 1 && box <= 5) || !isDay(c.due)) return;
      out.cards[k] = { box, due: c.due, added: t(c.added), last: t(c.last), lapses: t(c.lapses), reviews: t(c.reviews), sig: c.sig == null ? '' : String(c.sig) };
    });
    const since = now - TOMB_MS;
    keysOf(d.tomb).forEach((k) => {
      const v = t(d.tomb[k]);
      if (v > since && /^[LTX]:./.test(k)) out.tomb[k] = v;
    });
    if (isObj(d.mdev)) {
      out.mbase = t(d.mbase);
      keysOf(d.mdev).forEach((dev) => {
        const e = d.mdev[dev];
        if (isObj(e) && t(e.n)) out.mdev[dev] = { n: t(e.n), at: t(e.at) };
      });
    } else out.mbase = t(d.mastered);
    return out;
  }
  const masteredOf = (d) => d.mbase + keysOf(d.mdev).reduce((s, k) => s + d.mdev[k].n, 0);
  /** Merge two review decks. `now` decides which deletion records are old enough to forget. */
  function mergeReview(a, b, now) {
    now = t(now) || Date.now();
    a = normDeck(a, now);
    b = normDeck(b, now);
    const R = Math.max(a.resetAt, b.resetAt);
    const C = Math.max(R, a.clearedAt, b.clearedAt);
    const out = { v: 1, cards: {}, tomb: {}, clearedAt: Math.max(a.clearedAt, b.clearedAt), resetAt: R, mbase: 0, mdev: {}, mastered: 0 };
    union(a.tomb, b.tomb).forEach((k) => {
      const v = Math.max(t(a.tomb[k]), t(b.tomb[k]));
      if (v > C) out.tomb[k] = v;
    });
    union(a.cards, b.cards).forEach((k) => {
      const x = a.cards[k];
      const y = b.cards[k];
      const c = x && y ? newer(x, cardTime(x), y, cardTime(y)) : x || y;
      const ctime = cardTime(c);
      if (ctime <= C) return;
      if (out.tomb[k] && out.tomb[k] >= ctime) return;
      delete out.tomb[k];
      out.cards[k] = Object.assign({}, c);
    });
    union(a.mdev, b.mdev).forEach((dev) => {
      let x = a.mdev[dev];
      let y = b.mdev[dev];
      if (x && x.at < R) x = null;
      if (y && y.at < R) y = null;
      const e = x && y ? (x.n !== y.n ? (x.n > y.n ? x : y) : x.at >= y.at ? x : y) : x || y;
      if (e) out.mdev[dev] = { n: e.n, at: e.at };
    });
    out.mbase = R ? 0 : Math.max(a.mbase, b.mbase);
    out.mastered = masteredOf(out);
    return out;
  }

  /* ========================================================= settings rules */
  const deviceKey = (k) => !!(EL.settings && EL.settings.isDeviceKey && EL.settings.isDeviceKey(k));
  /** a, b: {values, times}. Returns {values, times} for the keys that travel. */
  function mergeSettings(a, b) {
    a = isObj(a) ? a : {};
    b = isObj(b) ? b : {};
    const va = isObj(a.values) ? a.values : {};
    const vb = isObj(b.values) ? b.values : {};
    const ta = isObj(a.times) ? a.times : {};
    const tb = isObj(b.times) ? b.times : {};
    const D = (EL.settings && EL.settings.DEFAULTS) || {};
    const out = { values: {}, times: {} };
    union(va, vb).forEach((k) => {
      if (deviceKey(k)) return;
      const hasA = k in va;
      const hasB = k in vb;
      const xa = t(ta[k]);
      const xb = t(tb[k]);
      let v;
      if (!hasA || !hasB) v = hasA ? va[k] : vb[k];
      else if (xa !== xb) v = xa > xb ? va[k] : vb[k];
      else if (stable(va[k]) === stable(vb[k])) v = va[k];
      else {
        // same time (usually: both saved before change times existed): a chosen value beats the default
        const da = stable(va[k]) === stable(D[k]);
        const db = stable(vb[k]) === stable(D[k]);
        v = da !== db ? (da ? vb[k] : va[k]) : cmp(va[k], vb[k]) >= 0 ? va[k] : vb[k];
      }
      if (v === undefined) return;
      out.values[k] = clone(v);
      const tm = Math.max(xa, xb);
      if (tm) out.times[k] = tm;
    });
    return out;
  }

  function mergeLang(a, b) {
    a = isObj(a) && typeof a.value === 'string' && a.value ? { value: a.value, at: t(a.at) } : null;
    b = isObj(b) && typeof b.value === 'string' && b.value ? { value: b.value, at: t(b.at) } : null;
    if (!a || !b) return a || b;
    return newer(a, a.at, b, b.at);
  }

  /* =========================================================== studio rules */
  const KINDS = ['lessons', 'exercises', 'tests'];
  function normStudio(s) {
    s = isObj(s) ? s : {};
    const out = { version: 1, lessons: {}, exercises: {}, tests: {}, subcategories: {}, tomb: {} };
    KINDS.forEach((kind) => keysOf(s[kind]).forEach((id) => {
      const d = s[kind][id];
      if (isObj(d) && d.id === id) out[kind][id] = d;
    }));
    keysOf(s.subcategories).forEach((id) => {
      const d = s.subcategories[id];
      if (isObj(d) && d.id === id) out.subcategories[id] = d;
    });
    keysOf(s.tomb).forEach((k) => {
      const v = t(s.tomb[k]);
      if (v && /^(lessons|exercises|tests)\/./.test(k)) out.tomb[k] = v;
    });
    return out;
  }
  function mergeStudio(a, b, now) {
    now = t(now) || Date.now();
    a = normStudio(a);
    b = normStudio(b);
    const out = { version: 1, lessons: {}, exercises: {}, tests: {}, subcategories: {}, tomb: {} };
    const since = now - TOMB_MS;
    union(a.tomb, b.tomb).forEach((k) => {
      const v = Math.max(t(a.tomb[k]), t(b.tomb[k]));
      if (v > since) out.tomb[k] = v;
    });
    KINDS.forEach((kind) => union(a[kind], b[kind]).forEach((id) => {
      const x = a[kind][id];
      const y = b[kind][id];
      const c = x && y ? newer(x, t(x.updated), y, t(y.updated)) : x || y;
      const key = kind + '/' + id;
      if (out.tomb[key] && out.tomb[key] >= t(c.updated)) return;
      delete out.tomb[key];
      out[kind][id] = clone(c);
    }));
    union(a.subcategories, b.subcategories).forEach((id) => {
      const x = a.subcategories[id];
      const y = b.subcategories[id];
      out.subcategories[id] = clone(x && y ? newer(x, t(x.updated), y, t(y.updated)) : x || y);
    });
    return out;
  }
  const studioCount = (s) => (isObj(s) ? KINDS.reduce((n, k) => n + keysOf(s[k]).length, 0) : 0);

  /* ====================================================== reading this browser */
  function settingsPart() {
    const all = EL.settings.all();
    const times = EL.settings.times ? EL.settings.times() : {};
    const values = {};
    const ts = {};
    keysOf(all).forEach((k) => {
      if (deviceKey(k) || all[k] === undefined) return;
      values[k] = all[k];
      if (t(times[k])) ts[k] = t(times[k]);
    });
    return { values, times: ts };
  }
  function langPart() {
    const v = EL.store.get('codeLang', '');
    if (typeof v !== 'string' || !v) return null;
    return { value: v, at: t(EL.store.get('codeLangAt', 0)) };
  }
  function deckPart() {
    if (!EL.review || !EL.review.data) return null;
    const d = clone(EL.review.data());
    delete d.removed; // a note for this browser only
    return d;
  }
  function studioPart() {
    return EL.studio && EL.studio.data ? EL.studio.data() : null;
  }

  /** A test attempt passed: recorded as passed, or (older records) by its percentage. */
  function passed(a, id) {
    if (!isObj(a) || !(Number(a.total) > 0)) return false;
    if (a.pass != null) return a.pass === true;
    const T = EL.registry.tests[id];
    return Number(a.pct) >= Number((T && T.pass) || 70);
  }

  /**
   * A plain-JSON copy of this browser's progress, review deck, settings that travel, Content Studio
   * work and code language. opts.studio === false leaves the Studio out; opts.tests === 'best' keeps
   * only the best passed attempt of each test (shorter transfer codes); saved test answers are left
   * out then, and when opts.answers === false.
   */
  function snapshot(opts) {
    opts = opts || {};
    const snap = { app: 'electronics-online', kind: 'snapshot', v: 1, at: Date.now() };
    snap.progress = clone(EL.progress.data());
    if (opts.tests === 'best' && isObj(snap.progress.tests)) {
      const tests = {};
      keysOf(snap.progress.tests).forEach((id) => {
        let best = null;
        (snap.progress.tests[id] || []).forEach((a) => {
          if (passed(a, id) && (!best || a.pct > best.pct || (a.pct === best.pct && t(a.at) < t(best.at)))) best = a;
        });
        if (best) tests[id] = [best];
      });
      snap.progress.tests = tests;
    }
    const deck = deckPart();
    if (deck) snap.review = deck;
    const st = settingsPart();
    snap.settings = st.values;
    snap.settingsAt = st.times;
    if (opts.studio !== false) {
      const s = studioPart();
      if (s && (studioCount(s) || keysOf(s.tomb).length)) snap.studio = clone(s);
    }
    const lang = langPart();
    if (lang) snap.codeLang = lang;
    if (opts.answers !== false && opts.tests !== 'best' && EL.answers) {
      const ans = EL.answers.data();
      if (keysOf(ans.sets).length || ans.resetAt) snap.answers = clone(ans);
    }
    return snap;
  }

  /** Counts for a preview: {lessons, started, labs, tests, practice, cards, studio, at}. */
  function summary(snap) {
    snap = isObj(snap) ? snap : {};
    const p = normP(snap.progress);
    let lessons = 0;
    let started = 0;
    keysOf(p.lessons).forEach((id) => {
      const l = p.lessons[id];
      if (!isObj(l)) return;
      started++;
      if (ct(l.completed)) lessons++;
    });
    const labs = keysOf(p.labs).filter((id) => isObj(p.labs[id]) && ct(p.labs[id].completed)).length;
    const taken = keysOf(p.tests).filter((id) => Array.isArray(p.tests[id]) && p.tests[id].length);
    const tests = taken.length; // tests taken at least once
    const attempts = taken.reduce((n, id) => n + p.tests[id].length, 0);
    const practice = keysOf(p.practice).filter((id) => isObj(p.practice[id]) && t(p.practice[id].attempts)).length;
    const cards = isObj(snap.review) ? keysOf(snap.review.cards).length : 0;
    return { lessons, started, labs, tests, attempts, practice, cards, studio: studioCount(snap.studio), at: t(snap.at) };
  }

  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  /** "23 lessons, 4 tests, 31 review cards" (only the parts that are not zero). */
  function describe(s) {
    if (!isObj(s)) return '';
    // the short form names lessons, tests and review cards; the rest only when those are all zero
    const parts = [];
    if (s.lessons) parts.push(plural(s.lessons, 'lesson'));
    else if (s.started) parts.push(plural(s.started, 'lesson') + ' started');
    if (s.tests) parts.push(plural(s.tests, 'test'));
    if (s.cards) parts.push(plural(s.cards, 'review card'));
    if (!parts.length) {
      if (s.labs) parts.push(plural(s.labs, 'lab'));
      if (s.practice) parts.push(plural(s.practice, 'practice set'));
      if (s.studio) parts.push(plural(s.studio, 'Content Studio item'));
    }
    return parts.join(', ');
  }
  const hasAny = (s) => !!describe(s);
  /** "12 Dec 2026". */
  function fmtDay(ms) {
    try {
      return new Date(ms).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return localDay(ms);
    }
  }

  /* ================================================================ mergeIn */
  let quietLang = false;

  /**
   * Merge a snapshot (or an older backup file) into this browser: every module's memory and
   * localStorage get the merged data and the usual events fire. opts.from: 'account' | 'code' |
   * 'file' (a file import re-renders its own page). Returns
   * {changed, stores, news, before, after}: `stores` were rewritten, `news` brought something new.
   */
  function mergeIn(snap, opts) {
    opts = opts || {};
    if (!isObj(snap) || (snap.app != null && snap.app !== 'electronics-online')) throw new Error('This is not Electronics Online progress.');
    const now = Date.now();
    const stores = [];
    const news = [];
    const before = summary(snapshot());
    const note = (name, merged, local, self) => {
      if (stable(merged) === stable(local)) return false;
      stores.push(name);
      if (stable(merged) !== stable(self)) news.push(name);
      return true;
    };

    // Studio first, so cards for Studio questions find their lessons
    if (isObj(snap.studio) && EL.studio && EL.studio.replaceStore) {
      const local = studioPart();
      const merged = mergeStudio(local, snap.studio, now);
      if (note('studio', merged, local, mergeStudio(local, null, now))) EL.studio.replaceStore(merged);
    }
    if (isObj(snap.progress)) {
      const local = EL.progress.data();
      const merged = mergeProgress(local, snap.progress);
      if (note('progress', merged, local, mergeProgress(local, null))) EL.progress.replace(merged);
    }
    if (isObj(snap.review) && EL.review && EL.review.replace) {
      const local = deckPart();
      const merged = mergeReview(local, snap.review, now);
      if (note('review', merged, local, mergeReview(local, null, now))) EL.review.replace(merged);
    }
    if (isObj(snap.answers) && EL.answers) {
      const local = EL.answers.norm(EL.answers.data());
      const merged = EL.answers.merge(local, snap.answers);
      if (note('answers', merged, local, EL.answers.merge(local, null))) EL.answers.replace(merged);
    }
    if (isObj(snap.settings)) {
      const local = settingsPart();
      const merged = mergeSettings(local, { values: snap.settings, times: isObj(snap.settingsAt) ? snap.settingsAt : {} });
      if (note('settings', merged, local, mergeSettings(local, null))) EL.settings.take(merged.values, merged.times);
    }
    if (isObj(snap.codeLang)) {
      const local = langPart();
      const merged = mergeLang(local, snap.codeLang);
      if (merged && note('codeLang', merged, local, local)) {
        EL.store.set('codeLangAt', merged.at);
        if (!local || local.value !== merged.value) {
          EL.store.set('codeLang', merged.value);
          quietLang = true;
          try { document.dispatchEvent(new CustomEvent('el-code-lang', { detail: merged.value })); } catch (e) { /* old browsers */ }
          quietLang = false;
        }
      }
    }
    const after = summary(snapshot());
    if (stores.length && opts.from !== 'file' && stores.some((s) => s !== 'settings' && s !== 'codeLang')) gentleRerender();
    return { changed: stores.length > 0, stores, news, before, after };
  }

  /* A gentle re-render after a merge: only on Home, My progress and Review, never during a review
   * session or while a question, form field or dialog is in use. Elsewhere events do the work. */
  let rrTimer = 0;
  let rrTries = 0;
  function gentleRerender() {
    clearTimeout(rrTimer);
    rrTimer = setTimeout(() => {
      const r = EL.router && EL.router.current;
      if (!r || !/^(home|progress|review)$/.test(r.page)) return;
      const view = document.getElementById('view');
      if (!view || view.querySelector('.rv-session, .quiz, .q-card, .q-input:not([type=search])')) return;
      const ae = document.activeElement;
      const busy = (ae && ae !== document.body && view.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) || document.querySelector('#modal-root .modal-back');
      if (busy) {
        if (++rrTries < 40) gentleRerender();
        return;
      }
      rrTries = 0;
      const y = window.scrollY;
      EL.router.render();
      window.scrollTo(0, y);
    }, 400);
  }

  /* Remember when the code language was chosen, for merging. */
  document.addEventListener('el-code-lang', () => {
    if (quietLang) return;
    EL.store.set('codeLangAt', Date.now());
    dirty('settings');
  });

  /* ================================================================ sign-in sync */
  const DOCS = ['progress', 'review', 'settings', 'studio', 'answers', 'meta'];
  const LIMIT = 200 * 1024; // bytes per document (the store allows 256 KiB)
  const TOAST_TEXT = 'Progress updated from your other device';
  const S = {
    mode: 'none',       // none | checking | signedout | ready | starting | on | offline | viewonly | stopped | newer
    on: false,
    db: null,
    uid: null,
    refs: {},
    unsub: {},
    remote: {},         // last definitive data per document (null: none there)
    remoteStable: {},
    definitive: {},
    writing: {},
    again: {},
    dirty: new Set(),
    skipped: {},        // name -> 'size' | 'quota'
    sizes: {},
    blocked: {},        // documents written by a newer version of the course
    account: undefined, // the account's summary for the consent card (null: nothing there or unknown)
    timer: 0,
    loadTimer: 0,
    retryTimer: 0,
    lastToast: 0,
    lastSync: 0,
  };
  const pref = () => {
    const p = EL.store.get('sync', null);
    return isObj(p) ? p : {};
  };
  const savePref = (patch) => EL.store.set('sync', Object.assign(pref(), patch));
  S.lastSync = t(pref().lastSync);

  const SEG = /^[A-Za-z0-9_\-.~:@+]+$/;
  const path = (name) => 'data/users/' + S.uid + '/' + name;
  function ref(name) {
    if (!S.refs[name]) S.refs[name] = S.db.doc(path(name));
    return S.refs[name];
  }
  const errCode = (e) => (e && (e.code || (e.error && e.error.code))) || '';
  const STOP = { revoked: 1, not_granted: 1, capability_disabled: 1, capability_removed: 1 };

  function setMode(m) {
    if (S.mode !== m) {
      S.mode = m;
      render();
    }
  }

  function detect() {
    let c = null;
    try { c = window.claude; } catch (e) { c = null; }
    if (!c || typeof c.use !== 'function') return setMode('none');
    setMode('checking');
    const use = (name) => Promise.resolve().then(() => c.use(name)).catch(() => null);
    Promise.all([use('db'), use('user')]).then(async ([db, user]) => {
      if (!db || !user || typeof db.doc !== 'function' || typeof user.id !== 'function') return setMode('signedout');
      let id = null;
      try { id = await user.id(); } catch (e) { id = null; }
      if (!id || typeof id !== 'string' || !SEG.test(id)) return setMode('signedout');
      S.db = db;
      S.uid = id;
      if (pref().choice === 'on') start();
      else {
        setMode('ready');
        readAccount();
      }
    }).catch(() => setMode('signedout'));
  }

  function subscribe(name) {
    if (S.unsub[name]) return;
    try {
      S.unsub[name] = ref(name).onSnapshot((snap) => onSnap(name, snap), (err) => onSnapError(name, err));
    } catch (e) {
      onSnapError(name, e);
    }
  }
  function unsubscribeAll() {
    Object.keys(S.unsub).forEach((n) => {
      try { if (typeof S.unsub[n] === 'function') S.unsub[n](); } catch (e) { /* already gone */ }
    });
    S.unsub = {};
    S.definitive = {};
    S.remote = {};
    S.remoteStable = {};
    S.blocked = {};
  }

  /* Before the learner chooses: read the account's summary (meta) for the consent card. */
  let accountTimer = 0;
  function readAccount() {
    subscribe('meta');
    clearTimeout(accountTimer);
    accountTimer = setTimeout(() => {
      if (S.account === undefined) {
        S.account = null;
        render();
      }
    }, 10000);
  }

  function partFor(name, data) {
    if (name === 'progress') return { progress: data };
    if (name === 'review') return { review: data };
    if (name === 'studio') return { studio: data };
    if (name === 'answers') return { answers: data };
    if (name === 'settings') return { settings: isObj(data) ? data.values : null, settingsAt: isObj(data) ? data.times : null, codeLang: isObj(data) ? data.codeLang : null };
    return {};
  }

  function onSnap(name, snap) {
    const md = (snap && snap.metadata) || {};
    if (md.hasPendingWrites) return; // this browser's own write, not yet stored
    if (md.fromCache) return;        // may be older than the account copy: never treated as an answer
    let body = null;
    try { body = snap.exists ? clone(snap.data()) : null; } catch (e) { body = null; }
    const first = !S.definitive[name];
    S.definitive[name] = true;
    if (body && Number(body.v) > 1) {
      // saved by a newer version of the course: leave it alone until this page is updated
      S.blocked[name] = true;
      setMode('newer');
      return;
    }
    const data = isObj(body) && 'data' in body ? body.data : null;
    S.remote[name] = data;
    S.remoteStable[name] = data == null ? null : stable(data);
    if (name === 'meta') {
      S.account = isObj(data) && isObj(data.summary) ? data.summary : null;
      if (isObj(data) && t(body.updatedAt)) S.account = Object.assign({}, S.account, { at: t(body.updatedAt) });
    }
    if (S.on && name !== 'meta' && data != null) {
      let res = null;
      try { res = mergeIn(partFor(name, data), { from: 'account' }); } catch (e) { console.error('Sync: could not merge ' + name, e); }
      if (res && res.news.length) {
        const now = Date.now();
        if (now - S.lastToast > 60000) {
          S.lastToast = now;
          EL.ui.toast(TOAST_TEXT, 'info', 3200);
        }
      }
    }
    if (S.on) {
      S.dirty.add(name);
      if (name !== 'meta') S.dirty.add('meta');
      schedule(first ? 300 : 2000); // never write from inside this callback
    }
    checkLoaded();
    render();
  }

  function onSnapError(name, err) {
    const code = errCode(err);
    if (STOP[code]) return stopQuietly();
    S.unsub[name] = S.unsub[name] || null;
    if (S.on) setMode('offline');
    else if (name === 'meta' && S.account === undefined) {
      S.account = null;
      render();
    }
  }

  const allDefinitive = () => DOCS.every((n) => S.definitive[n]);
  function checkLoaded() {
    if (!S.on) return;
    if (allDefinitive()) {
      clearTimeout(S.loadTimer);
      if (S.mode === 'starting' || (S.mode === 'offline' && !S.failing)) {
        S.lastSync = Date.now();
        savePref({ lastSync: S.lastSync });
        setMode('on');
      }
    }
  }

  function start() {
    S.on = true;
    setMode('starting');
    DOCS.forEach(subscribe);
    DOCS.forEach((n) => { if (S.definitive[n]) S.dirty.add(n); });
    clearTimeout(S.loadTimer);
    S.loadTimer = setTimeout(() => {
      if (S.on && !allDefinitive()) setMode('offline');
    }, 10000);
    checkLoaded();
    if (S.dirty.size) schedule(300);
  }

  function dirty(name) {
    if (!S.on) return;
    S.dirty.add(name);
    S.dirty.add('meta');
    schedule(2000);
  }
  EL.on('progress', () => dirty('progress'));
  EL.on('review', () => dirty('review'));
  EL.on('settings', () => dirty('settings'));
  EL.on('studio', () => dirty('studio'));
  EL.on('answers', () => dirty('answers'));

  function schedule(ms) {
    clearTimeout(S.timer);
    S.timer = setTimeout(flushAll, ms);
  }
  function flushAll() {
    Array.from(S.dirty).forEach((n) => flush(n));
  }

  const emptyProgress = (p) => {
    const n = normP(p);
    return !keysOf(n.lessons).length && !keysOf(n.labs).length && !keysOf(n.tests).length && !keysOf(n.practice).length && !n.days.length && !n.resetAt;
  };
  const emptyDeck = (d) => !keysOf(d.cards).length && !keysOf(d.tomb).length && !d.mastered && !d.clearedAt && !d.resetAt;

  /** The document to store for `name`: this browser merged with the last account copy, or null for nothing to store. */
  function buildDoc(name) {
    const now = Date.now();
    const remote = S.remote[name];
    const fresh = remote == null; // nothing stored yet: never store starter or empty data
    if (name === 'progress') {
      const d = mergeProgress(EL.progress.data(), remote);
      return fresh && emptyProgress(d) ? null : d;
    }
    if (name === 'review') {
      const d = mergeReview(deckPart(), remote, now);
      return fresh && emptyDeck(d) ? null : d;
    }
    if (name === 'settings') {
      const r = isObj(remote) ? remote : {};
      const s = mergeSettings(settingsPart(), { values: r.values, times: r.times });
      const lang = mergeLang(langPart(), r.codeLang);
      const d = { values: s.values, times: s.times };
      if (lang) d.codeLang = lang;
      const D = (EL.settings && EL.settings.DEFAULTS) || {};
      const chosen = keysOf(s.times).length || keysOf(s.values).some((k) => stable(s.values[k]) !== stable(D[k]));
      return fresh && !chosen && !lang ? null : d;
    }
    if (name === 'studio') {
      const d = mergeStudio(studioPart(), remote, now);
      return fresh && !studioCount(d) && !keysOf(d.tomb).length ? null : d;
    }
    if (name === 'answers') {
      if (!EL.answers) return null;
      const d = EL.answers.merge(EL.answers.data(), remote);
      return fresh && !keysOf(d.sets).length && !d.resetAt ? null : d;
    }
    if (name === 'meta') {
      if (!allDefinitive()) return undefined; // after every other document has answered
      const sum = summary(snapshot());
      delete sum.at;
      const d = { app: 'electronics-online', summary: sum, left: Object.keys(S.skipped).sort() };
      return fresh && !hasAny(sum) ? null : d;
    }
    return null;
  }

  const byteSize = (s) => {
    try { return new TextEncoder().encode(s).length; } catch (e) { return s.length * 2; }
  };

  async function flush(name) {
    if (!S.on || S.mode === 'viewonly' || S.mode === 'stopped') return;
    if (!S.definitive[name] || S.blocked[name]) return; // never before the first definitive read
    if (S.writing[name]) {
      S.again[name] = true;
      return;
    }
    S.dirty.delete(name);
    let data;
    try { data = buildDoc(name); } catch (e) {
      console.error('Sync: could not build ' + name, e);
      return;
    }
    if (data === undefined) {
      S.dirty.add(name);
      return;
    }
    if (data === null) return settle();
    const s = stable(data);
    if (s === S.remoteStable[name]) return settle();
    const body = { v: 1, updatedAt: Date.now(), data };
    const size = byteSize(JSON.stringify(body));
    S.sizes[name] = size;
    if (size > LIMIT) {
      if (S.skipped[name] !== 'size') {
        S.skipped[name] = 'size';
        S.dirty.add('meta');
        render();
      }
      return settle();
    }
    if (S.skipped[name] === 'size') {
      delete S.skipped[name];
      S.dirty.add('meta');
    }
    S.writing[name] = true;
    render();
    try {
      await write(ref(name), body);
      S.remote[name] = data;
      S.remoteStable[name] = s;
      S.failing = false;
      if (S.skipped[name] === 'quota') delete S.skipped[name];
      S.lastSync = Date.now();
      savePref({ lastSync: S.lastSync });
      if (S.mode === 'offline' && allDefinitive()) setMode('on');
    } catch (e) {
      onWriteError(name, e);
    } finally {
      S.writing[name] = false;
      if (S.again[name]) {
        S.again[name] = false;
        S.dirty.add(name);
        schedule(2000);
      }
      render();
    }
  }
  function settle() {
    if (S.on && S.mode === 'on' && !S.dirty.size && !Object.keys(S.writing).some((n) => S.writing[n])) {
      S.lastSync = Date.now();
      savePref({ lastSync: S.lastSync });
      render();
    }
  }
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  async function write(r, body) {
    try {
      await r.set(body);
    } catch (e) {
      if (errCode(e) !== 'unavailable') throw e;
      await pause(400 + Math.random() * 1200); // one retry after a short random delay
      await r.set(body);
    }
  }
  function onWriteError(name, e) {
    const code = errCode(e);
    if (code === 'invalid_argument') {
      // viewers and commenters cannot write at all, not even their own documents
      setMode('viewonly');
      clearTimeout(S.timer);
      return;
    }
    if (STOP[code]) return stopQuietly();
    if (code === 'quota_exceeded') {
      S.skipped[name] = 'quota';
      render();
      return;
    }
    S.dirty.add(name);
    S.failing = true;
    setMode('offline');
    clearTimeout(S.retryTimer);
    S.retryTimer = setTimeout(() => { if (S.on) flushAll(); }, code === 'resource_exhausted' ? 30000 : 60000);
  }
  window.addEventListener('online', () => {
    if (S.on && S.dirty.size) schedule(1000);
  });

  function stopQuietly() {
    S.on = false;
    clearTimeout(S.timer);
    clearTimeout(S.loadTimer);
    clearTimeout(S.retryTimer);
    unsubscribeAll();
    setMode('stopped');
  }

  /* ------------------------------------------------------------ learner actions */
  function turnOn() {
    if (!S.db || !S.uid) return;
    savePref({ choice: 'on' });
    start();
    EL.ui.toast('Sync is on', 'good');
  }
  function notNow() {
    savePref({ choice: 'later' });
    render();
  }
  async function syncNow() {
    if (!S.on) return;
    if (S.mode === 'offline') setMode('starting');
    await Promise.all(DOCS.filter((n) => !S.definitive[n]).map(async (n) => {
      try {
        const snap = await Promise.race([ref(n).get(), pause(10000).then(() => null)]);
        if (snap) onSnap(n, snap);
      } catch (e) { /* the live subscription keeps trying */ }
    }));
    if (!allDefinitive()) {
      setMode('offline');
      return;
    }
    DOCS.forEach((n) => S.dirty.add(n));
    S.failing = false;
    if (S.mode !== 'viewonly' && S.mode !== 'newer') setMode('on');
    schedule(0);
  }
  function askTurnOff() {
    const body = h('div.sync-off',
      h('p', 'Your progress stays in this browser. What should happen to the copy in your Claude account?'),
      h('p.muted.small', 'Other devices that still have sync on will save their copy there again.'));
    EL.ui.modal({
      title: 'Turn off sync?',
      body,
      actions: [
        { label: 'Cancel' },
        { label: 'Delete the account copy', kind: 'danger', onClick: () => { turnOff(true); } },
        { label: 'Keep the account copy', kind: 'primary', onClick: () => { turnOff(false); } },
      ],
    });
  }
  async function turnOff(del) {
    savePref({ choice: 'off' });
    const wasOn = S.on;
    S.on = false;
    clearTimeout(S.timer);
    clearTimeout(S.loadTimer);
    clearTimeout(S.retryTimer);
    S.dirty.clear();
    unsubscribeAll();
    S.account = undefined;
    setMode(S.db ? 'ready' : S.mode);
    if (!del || !S.db) {
      EL.ui.toast('Sync is off. Your account keeps its copy.');
      return;
    }
    // wait for writes in progress, then delete each document, one at a time
    for (let i = 0; i < 50 && Object.keys(S.writing).some((n) => S.writing[n]); i++) await pause(200);
    let failed = 0;
    for (const n of DOCS) {
      try { await ref(n).delete(); } catch (e) { failed++; }
    }
    S.account = null;
    render();
    if (failed && wasOn) EL.ui.toast('Sync is off, but the account copy could not be deleted right now.', 'bad', 4500);
    else EL.ui.toast('Sync is off. The copy in your account was deleted.');
  }

  /* ------------------------------------------------------------------ the interface */
  EL.icons.cloud = EL.icons.cloud || '<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.4 8.6 4.75 4.75 0 0 0 7 18z"/>';
  EL.icons.cloudSync = EL.icons.cloudSync || '<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.4 8.6 4.75 4.75 0 0 0 7 18z"/><path d="M9.5 13.5a2.6 2.6 0 0 1 4.6-1.4M14.5 13.5a2.6 2.6 0 0 1-4.6 1.4"/><path d="M14.4 10.6v1.6h-1.6M9.6 16.4v-1.6h1.6"/>';
  EL.icons.cloudOff = EL.icons.cloudOff || '<path d="M7 18h10.5a4 4 0 0 0 1.2-.2M20.9 14.6A4 4 0 0 0 18.1 10.05 6 6 0 0 0 9.2 6.5M6.4 8.6A4.75 4.75 0 0 0 7 18"/><path d="M3 3l18 18"/>';

  const NOT_HERE = 'Not available here (open the course at its claude.ai link while signed in)';
  function ago(ms) {
    if (!ms) return '';
    const s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 45) return 'just now';
    if (s < 5400) return Math.max(1, Math.round(s / 60)) + ' min ago';
    if (s < 86400 * 1.5) return Math.round(s / 3600) + (Math.round(s / 3600) === 1 ? ' hour ago' : ' hours ago');
    return 'on ' + fmtDay(ms);
  }
  const busy = () => DOCS.some((n) => S.writing[n]);

  /** {text, tone, icon} for the status line. */
  function status() {
    switch (S.mode) {
      case 'checking': return { text: 'Checking your Claude account…', tone: '', icon: 'clock' };
      case 'ready': return { text: 'Off', tone: '', icon: 'cloud' };
      case 'starting': return { text: 'Syncing…', tone: 'accent', icon: 'cloudSync' };
      case 'on': return busy() ? { text: 'Syncing…', tone: 'accent', icon: 'cloudSync' } : { text: 'On · last synced ' + (ago(S.lastSync) || 'just now'), tone: 'good', icon: 'check' };
      case 'offline': return { text: 'Can’t reach your account right now; changes will sync later', tone: 'warn', icon: 'cloudOff' };
      case 'viewonly': return { text: 'View-only access', tone: 'warn', icon: 'eye' };
      case 'newer': return { text: 'Your account copy was saved by a newer version of the course', tone: 'warn', icon: 'warn' };
      default: return { text: NOT_HERE, tone: '', icon: 'cloudOff' };
    }
  }
  function skippedNote() {
    const parts = [];
    if (S.skipped.studio === 'size') parts.push('Your Content Studio work is too big to sync (' + fmtSize(S.sizes.studio) + '), so it stays on this device. A transfer code can still move it.');
    Object.keys(S.skipped).forEach((n) => {
      if (n === 'studio' && S.skipped[n] === 'size') return;
      const what = { progress: 'Your progress', review: 'Your review deck', settings: 'Your settings', studio: 'Your Content Studio work', meta: 'A summary' }[n] || n;
      parts.push(S.skipped[n] === 'quota' ? what + ' could not be saved: your account has no room left for this course.' : what + ' is too big to sync, so it stays on this device.');
    });
    return parts.join(' ');
  }
  const fmtSize = (n) => (n < 1000 ? n + ' bytes' : (n / 1000).toFixed(n < 10000 ? 1 : 0) + ' kB');

  function consentText() {
    const s = S.account;
    if (hasAny(s)) return 'Your Claude account has progress from another device: ' + describe(s) + '. Bring it here and keep both in step?';
    return 'Save your progress privately in your Claude account, so it follows you to any device where you open this course signed in.';
  }
  const PRIVACY = 'Your progress is stored privately in your Claude account. The course’s owner can’t see it.';

  /* Settings section (Settings page and gear drawer): built once, filled on every change. */
  function buildPrefs() {
    const box = h('div.sync-box');
    const icon = h('span.sync-ic');
    const label = h('span.sync-label', { role: 'status' });
    const st = h('p.sync-status', icon, label);
    const detail = h('p.sync-detail');
    const b = {
      on: EL.ui.button('Turn on sync', turnOn, 'primary small', 'cloudSync'),
      later: EL.ui.button('Not now', notNow, 'ghost small'),
      now: EL.ui.button('Sync now', syncNow, 'small', 'reset'),
      off: EL.ui.button('Turn off', askTurnOff, 'ghost small', 'cloudOff'),
    };
    const actions = h('div.btn-row.sync-actions', b.on, b.later, b.now, b.off);
    const privacy = h('p.sync-note', PRIVACY);
    box.append(st, detail, actions, privacy);
    box._s = { icon, label, st, detail, b, actions, privacy, iconName: '' };
    fillPrefs(box);
    return box;
  }
  function fillPrefs(box) {
    const p = box._s;
    if (!p) return;
    const s = status();
    if (p.iconName !== s.icon) {
      p.icon.innerHTML = EL.icon(s.icon);
      p.iconName = s.icon;
    }
    p.st.className = 'sync-status' + (s.tone ? ' sync-' + s.tone : '');
    if (p.label.textContent !== s.text) p.label.textContent = s.text;
    const m = S.mode;
    let detail = '';
    if (m === 'ready') detail = consentText();
    else if (m === 'viewonly') detail = 'You can open this course but not save to it, so your progress can’t be kept in your account. Ask the course’s owner for Contributor access, or use a transfer code.';
    else if (m === 'newer') detail = 'Reload the page to get the latest version, then sync again.';
    else if (m === 'on' || m === 'offline' || m === 'starting') detail = skippedNote();
    p.detail.textContent = detail;
    p.detail.hidden = !detail;
    p.b.on.hidden = m !== 'ready';
    p.b.later.hidden = !(m === 'ready' && !pref().choice);
    p.b.now.hidden = !(m === 'on' || m === 'offline');
    p.b.off.hidden = !(m === 'on' || m === 'offline' || m === 'starting' || m === 'viewonly' || m === 'newer');
    p.actions.hidden = p.b.on.hidden && p.b.later.hidden && p.b.now.hidden && p.b.off.hidden;
    p.privacy.hidden = m === 'none' || m === 'signedout' || m === 'stopped' || m === 'checking' || m === 'viewonly';
  }

  /* Home: a one-time consent card, the first time sync is available in this browser. */
  function fillHome(slot) {
    const show = S.mode === 'ready' && !pref().choice && S.account !== undefined;
    if (!show) {
      if (!slot.hidden || slot.firstChild) {
        slot.hidden = true;
        slot.innerHTML = '';
      }
      return;
    }
    const text = consentText();
    if (slot._text === text && slot.firstChild) return;
    slot._text = text;
    slot.innerHTML = '';
    slot.hidden = false;
    slot.appendChild(h('section.sync-home', { 'aria-label': 'Sync with your Claude account' },
      h('span.sync-home-ic', { html: EL.icon('cloudSync') }),
      h('div.sync-home-text',
        h('b', hasAny(S.account) ? 'Bring your progress here' : 'Keep your progress in step across devices'),
        h('span', text),
        h('span.sync-home-note', PRIVACY)),
      h('div.sync-home-btns',
        EL.ui.button('Turn on sync', turnOn, 'primary', 'cloudSync'),
        EL.ui.button('Not now', notNow, 'ghost'))));
  }

  /* My progress: one compact line, only where sync can work (inside the viewer). */
  function fillLine(line) {
    const m = S.mode;
    if (m === 'none') {
      line.hidden = true;
      return;
    }
    line.hidden = false;
    const s = status();
    line.className = 'sync-line' + (s.tone ? ' sync-' + s.tone : '');
    line.innerHTML = '';
    let text;
    if (m === 'ready') text = 'Sync with your Claude account is off. ';
    else if (m === 'signedout' || m === 'stopped') text = 'Sync with your Claude account: not available here. ';
    else text = 'Sync with your Claude account: ' + s.text + '. ';
    line.append(h('span.sync-line-ic', { html: EL.icon(s.icon) }), h('span', text, h('a', { href: '#prefs' }, m === 'ready' ? 'Turn it on in Settings' : 'Settings')));
  }

  let ticker = 0;
  function render() {
    try {
      document.querySelectorAll('.sync-box').forEach(fillPrefs);
      document.querySelectorAll('.sync-home-slot').forEach(fillHome);
      document.querySelectorAll('.sync-line').forEach(fillLine);
    } catch (e) { /* not on screen */ }
    // keep "3 min ago" current while a status is on screen (display only, never a write)
    if (!ticker && S.mode === 'on') {
      ticker = setInterval(() => {
        if (S.mode !== 'on' || !document.querySelector('.sync-box, .sync-line')) {
          clearInterval(ticker);
          ticker = 0;
          return;
        }
        render();
      }, 30000);
    }
  }

  EL.ext.add('home', (view) => {
    const slot = h('div.sync-home-slot', { hidden: true });
    view.appendChild(slot);
    fillHome(slot);
  });
  EL.ext.add('prefs', (form, { sec }) => sec('Sync with your Claude account', buildPrefs()));
  EL.ext.add('progress', (view) => {
    const line = h('p.sync-line', { hidden: true });
    view.appendChild(line);
    fillLine(line);
  });

  /* ======================================================================= API */
  EL.sync = {
    snapshot,
    summary,
    describe,
    fmtDay,
    mergeIn,
    stable,
    /** The merge rules, pure functions, for tests and other modules. */
    merge: { progress: mergeProgress, review: mergeReview, settings: mergeSettings, studio: mergeStudio, codeLang: mergeLang, answers: (a, b) => EL.answers.merge(a, b) },
    /** True while sync with the Claude account is on in this browser. */
    isOn: () => S.on && S.mode !== 'viewonly' && S.mode !== 'stopped',
    /** {mode, on, lastSync, skipped, sizes}: for status displays and tests. */
    state: () => ({ mode: S.mode, on: S.on, lastSync: S.lastSync, skipped: Object.assign({}, S.skipped), sizes: Object.assign({}, S.sizes), account: S.account }),
    syncNow,
  };

  // the viewer answers some time after load; ask now and light the feature up when it does
  try { detect(); } catch (e) { S.mode = 'none'; }
})();
