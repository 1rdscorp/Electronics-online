/* Electronics Online — spaced-repetition review deck of the questions a learner missed.
 *
 * Cards are keyed by where their question lives, and every question is rebuilt from the current
 * content when it is shown (never from a stored copy):
 *   L:<lesson>:<i>   item i of a lesson's quiz, whether it was missed in the lesson quiz or in a
 *                    test that drew it from that quiz (one question, one card)
 *   T:<test>:<tq>    the test's own question tq (R.tests[test].questions[tq])
 *   X:<exercise>     a practice problem, or a generated test question with no lesson behind it
 * Generated questions (type 'gen', and every X card) get fresh numbers each time.
 *
 * Each card stores a short signature of its raw item. When the item has gone or its signature
 * changed, the card is dropped quietly and counted ("removed"). A lesson or test question that only
 * moved (an item was inserted above it) keeps its card under its new index.
 *
 * Leitner schedule: boxes 1-5, due again after 1, 3, 7, 14 and 30 local calendar days.
 *   - a miss anywhere (new card or not): box 1, due tomorrow
 *   - right in a review session: up one box, due after that box's interval;
 *     right in box 5: mastered, the card leaves the deck (counted)
 *   - wrong in a review session: box 1, due tomorrow
 *   - answers outside a review session only add or reset cards; they never promote one
 *   - a review answer with `early` (practise everything now), or on a card not yet due, never
 *     promotes either; a miss still resets the card
 * Review answers are announced like any other question, with source {kind:'review', card, early}.
 *
 * Stored with EL.store('review'):
 *   {v:1, cards:{key:{box, due:'YYYY-MM-DD', added, last, lapses, reviews, sig}}, mastered, removed,
 *    tomb:{key: ms}, clearedAt, resetAt, mbase, mdev:{device:{n, at}}}
 * (added and last are timestamps in ms; lapses counts misses after the card was added.)
 * The last five fields let js/core/sync.js merge decks from other devices without bringing back
 * what was deleted here: `tomb` records when a card was removed or mastered (kept TOMB_DAYS days),
 * `clearedAt` when the deck was cleared and `resetAt` when all progress was reset (cards older than
 * either are left out). `mastered` is the total: `mbase` (the count from before this existed) plus
 * each device's own count in `mdev`. `removed` is a note for this browser only and never travels.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const R = EL.registry;
  const STORE = 'review';
  const INTERVALS = [0, 1, 3, 7, 14, 30]; // days until the next review, by box

  /* ----------------------------------------------------------- settings */
  EL.settings.DEFAULTS.reviewCollect = true; // add missed questions to the deck
  EL.settings.DEFAULTS.reviewSession = 20;   // cards per review session
  EL.settings.OPTIONS.reviewSession = [[10, '10'], [20, '20'], [40, '40']];

  /* -------------------------------------------- local calendar dates
   * Dates are 'YYYY-MM-DD' strings in local time, so "tomorrow" means the next calendar day,
   * not 24 hours from now. Date.now() is read so tests can move the clock. */
  const pad = (n) => String(n).padStart(2, '0');
  const dstr = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parts = (s) => String(s).split('-').map(Number);
  const today = () => dstr(new Date(Date.now()));
  const addDays = (s, n) => {
    const [y, m, d] = parts(s);
    return dstr(new Date(y, m - 1, d + n));
  };
  /** Whole calendar days from a to b (b − a). */
  const daysBetween = (a, b) => {
    const [y1, m1, d1] = parts(a);
    const [y2, m2, d2] = parts(b);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
  };
  const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

  /** "today", "tomorrow", "Tue 15 Dec", "Tue 15 Dec 2027". */
  function fmtDate(s) {
    const t = today();
    const n = daysBetween(t, s);
    if (n <= 0) return 'today';
    if (n === 1) return 'tomorrow';
    const [y, m, d] = parts(s);
    const opts = { weekday: 'short', day: 'numeric', month: 'short' };
    if (y !== parts(t)[0]) opts.year = 'numeric';
    try {
      return new Date(y, m - 1, d).toLocaleDateString('en-GB', opts).replace(',', '');
    } catch (e) {
      return s;
    }
  }
  /** "today", "tomorrow", "Tue 15 Dec (in 4 days)". */
  function fmtDue(s) {
    const n = daysBetween(today(), s);
    if (n <= 1) return fmtDate(s);
    return fmtDate(s) + ' (in ' + n + ' days)';
  }

  /* --------------------------------------------------------- signatures */
  /** JSON with sorted keys and no functions, so the same item always gives the same text. */
  function stable(v) {
    if (typeof v === 'function' || v === undefined) return undefined;
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map((x) => { const s = stable(x); return s === undefined ? 'null' : s; }).join(',') + ']';
    return '{' + Object.keys(v).sort().map((k) => {
      const s = stable(v[k]);
      return s === undefined ? null : JSON.stringify(k) + ':' + s;
    }).filter(Boolean).join(',') + '}';
  }
  /** FNV-1a, 32 bits, as up to 7 base-36 characters. */
  function hash(str, seed = 0x811c9dc5) {
    let x = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      x ^= str.charCodeAt(i);
      x = Math.imul(x, 0x01000193) >>> 0;
    }
    return x.toString(36);
  }
  // Commentary can be corrected without dropping cards; everything that defines the question counts.
  const SKIP = { explain: 1, hint: 1, solution: 1, placeholder: 1, calc: 1 };
  /** Signature of a quiz item or test question. */
  function itemSig(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.type === 'gen' && !R.exercises[raw.exercise]) return null;
    const o = {};
    Object.keys(raw).forEach((k) => {
      if (!SKIP[k] && k[0] !== '_') o[k] = raw[k];
    });
    return hash(stable(o));
  }
  /** Signature of a practice set: its title and, for templates, the question and answer. */
  function exSig(ex) {
    if (!ex) return null;
    const t = ex.template;
    return hash(stable(t ? { title: ex.title, q: t.q, answer: t.answer, type: t.type || 'numeric', choices: t.choices } : { title: ex.title, code: true }));
  }

  /* ---------------------------------------------------------- card keys */
  /** Card key for a question source (see EL.quiz.emitResult), or null. */
  function keyFor(s) {
    if (!s || typeof s !== 'object') return null;
    if ((s.kind === 'lesson-quiz' || s.kind === 'test') && s.lesson != null && s.i != null) return 'L:' + s.lesson + ':' + s.i;
    if (s.kind === 'test' && s.test != null && s.tq != null) return 'T:' + s.test + ':' + s.tq;
    if ((s.kind === 'test' || s.kind === 'practice') && s.exercise) return 'X:' + s.exercise;
    return null;
  }

  /** Where a key points in the current content: {type, id, n, parent, raw, list}. */
  function locate(key) {
    const m = /^([LTX]):(.+)$/.exec(String(key || ''));
    if (!m) return null;
    if (m[1] === 'X') {
      const ex = R.exercises[m[2]];
      return { type: 'X', id: m[2], parent: ex || null, raw: ex || null };
    }
    const k = m[2].lastIndexOf(':');
    if (k < 1) return null;
    const id = m[2].slice(0, k);
    const n = Number(m[2].slice(k + 1));
    if (!Number.isInteger(n) || n < 0) return null;
    const parent = (m[1] === 'L' ? R.lessons : R.tests)[id] || null;
    const list = parent ? (m[1] === 'L' ? parent.quiz : parent.questions) : null;
    return { type: m[1], id, n, parent, list: Array.isArray(list) ? list : null, raw: Array.isArray(list) ? list[n] || null : null };
  }
  const sigAt = (loc) => (!loc || !loc.raw ? null : loc.type === 'X' ? exSig(loc.raw) : itemSig(loc.raw));

  /* ------------------------------------------------------------- storage */
  const TOMB_DAYS = 60;
  const empty = () => ({ v: 1, cards: {}, mastered: 0, removed: 0, tomb: {}, clearedAt: 0, resetAt: 0, mbase: 0, mdev: {} });
  const count = (v) => Math.max(0, Math.round(Number(v) || 0));
  const time = (v) => Math.max(0, Math.round(Number(v) || 0));
  const badKey = (k) => k === '__proto__' || k === 'constructor' || k === 'prototype';

  /** Check a stored or imported deck; bad cards are left out. Returns null if it is not a deck. */
  function sanitize(d) {
    if (!d || typeof d !== 'object' || !d.cards || typeof d.cards !== 'object' || Array.isArray(d.cards)) return null;
    const out = empty();
    Object.keys(d.cards).forEach((k) => {
      const c = d.cards[k];
      if (!c || typeof c !== 'object' || !/^[LTX]:./.test(k)) return;
      const box = Math.round(Number(c.box));
      if (!(box >= 1 && box <= 5) || !isDate(c.due)) return;
      out.cards[k] = {
        box,
        due: c.due,
        added: Number(c.added) || Date.now(),
        last: Number(c.last) || 0,
        lapses: count(c.lapses),
        reviews: count(c.reviews),
        sig: c.sig == null ? '' : String(c.sig),
      };
    });
    out.removed = count(d.removed);
    // deletions (kept for TOMB_DAYS days), clear and reset times
    const since = Date.now() - TOMB_DAYS * 864e5;
    if (d.tomb && typeof d.tomb === 'object') {
      Object.keys(d.tomb).forEach((k) => {
        const t = time(d.tomb[k]);
        if (t > since && /^[LTX]:./.test(k)) out.tomb[k] = t;
      });
    }
    out.clearedAt = time(d.clearedAt);
    out.resetAt = time(d.resetAt);
    // mastered: older decks have one number; newer ones count per device
    if (d.mdev && typeof d.mdev === 'object' && !Array.isArray(d.mdev)) {
      out.mbase = count(d.mbase);
      Object.keys(d.mdev).forEach((dev) => {
        const e = d.mdev[dev];
        if (badKey(dev) || !e || typeof e !== 'object' || !count(e.n)) return;
        out.mdev[dev] = { n: count(e.n), at: time(e.at) };
      });
    } else out.mbase = count(d.mastered);
    out.mastered = out.mbase + Object.keys(out.mdev).reduce((a, k) => a + out.mdev[k].n, 0);
    return out;
  }

  let D = sanitize(EL.store.get(STORE, null)) || empty();
  function save() {
    EL.store.set(STORE, D);
    EL.emit('review', D);
  }

  /* -------------------------------------------------- keeping it current */
  /** True once the content is loaded and the app has started rendering pages. */
  const contentReady = () => !!(EL.router && EL.router.current);

  /**
   * Drop cards whose question has gone or changed; move cards whose question only moved within
   * its quiz. Returns the number dropped. Runs only after the content has loaded; if a content
   * file failed to load, cards whose whole lesson, test or practice set is missing are kept.
   * Cards whose keys are in `quiet` (a Set: cards just merged in from another device) are dropped
   * without being counted in `removed`.
   */
  function prune(quiet) {
    if (!contentReady()) return 0;
    const failed = R.warnings.some((w) => /^Could not load /.test(String(w)));
    const keys = Object.keys(D.cards);
    const next = {};
    const later = [];
    let dropped = 0;
    let moved = 0;
    let hushed = 0;
    const isQuiet = (key) => !!(quiet && quiet.has && quiet.has(key));
    keys.forEach((key) => {
      const c = D.cards[key];
      const loc = locate(key);
      if (!loc) { if (isQuiet(key)) hushed++; else dropped++; return; }
      if (!loc.parent && failed) { next[key] = c; return; }
      const sig = sigAt(loc);
      if (sig && sig === c.sig) next[key] = c;
      else later.push([key, c, loc]);
    });
    const sigCache = new Map();
    later.forEach(([key, c, loc]) => {
      let to = -1;
      if (loc.list && c.sig) {
        let sigs = sigCache.get(loc.list);
        if (!sigs) sigCache.set(loc.list, (sigs = loc.list.map(itemSig)));
        const pre = loc.type + ':' + loc.id + ':';
        to = sigs.findIndex((s, j) => s === c.sig && !next[pre + j]);
        if (to >= 0) {
          next[pre + to] = c;
          moved++;
          return;
        }
      }
      if (isQuiet(key)) hushed++;
      else dropped++;
    });
    if (dropped || moved || hushed) {
      D.cards = next;
      D.removed = (D.removed || 0) + dropped;
      save();
    }
    return dropped;
  }

  /* ---------------------------------------------------------- changes */
  /** Add a card, or send an existing one back to box 1, due tomorrow. Returns false if the question cannot be found. */
  function miss(key) {
    const loc = locate(key);
    const sig = sigAt(loc);
    if (!sig) return false;
    const due = addDays(today(), 1);
    const c = D.cards[key];
    if (c) {
      c.box = 1;
      c.due = due;
      c.last = Date.now();
      c.lapses = (c.lapses || 0) + 1;
      c.sig = sig;
    } else {
      D.cards[key] = { box: 1, due, added: Date.now(), last: Date.now(), lapses: 0, reviews: 0, sig };
    }
    save();
    return true;
  }

  /**
   * Grade a card in a review session. opts.early: a practice run that never promotes.
   * Returns {key, correct, from, to, due, mastered, early} (to = 1..5; mastered cards have to = null).
   */
  function answer(key, correct, opts = {}) {
    const c = D.cards[key];
    if (!c) return null;
    const t = today();
    const from = c.box;
    const early = !!opts.early || c.due > t;
    c.reviews = (c.reviews || 0) + 1;
    c.last = Date.now();
    let res;
    if (!correct) {
      c.box = 1;
      c.due = addDays(t, 1);
      c.lapses = (c.lapses || 0) + 1;
      res = { key, correct: false, from, to: 1, due: c.due, mastered: false, early };
    } else if (early) {
      res = { key, correct: true, from, to: from, due: c.due, mastered: false, early };
    } else if (from >= 5) {
      delete D.cards[key];
      const now = Date.now();
      D.tomb = D.tomb || {};
      D.tomb[key] = now; // so a copy on another device does not come back
      D.mdev = D.mdev || {};
      const dev = EL.progress && EL.progress.deviceId ? EL.progress.deviceId() : 'here';
      D.mdev[dev] = { n: ((D.mdev[dev] && D.mdev[dev].n) || 0) + 1, at: now };
      D.mastered = (D.mastered || 0) + 1;
      res = { key, correct: true, from, to: null, due: null, mastered: true, early };
    } else {
      c.box = from + 1;
      c.due = addDays(t, INTERVALS[c.box]);
      res = { key, correct: true, from, to: c.box, due: c.due, mastered: false, early };
    }
    save();
    API.last = res;
    return res;
  }

  /* ------------------------------------------------------- the listener */
  EL.on('question', (e) => {
    const s = e && e.source;
    if (!s) return;
    if (s.kind === 'review') {
      // a review answer moves its card and nothing else: it is never also collected as a miss
      if (s.card) answer(s.card, !!e.correct, { early: !!s.early });
      return;
    }
    if (e.correct || !EL.settings.get('reviewCollect')) return;
    const key = keyFor(s);
    if (key) miss(key);
  });

  /* ------------------------------------------------------------- reading */
  const sortDue = (a, b) => (a[1].due < b[1].due ? -1 : a[1].due > b[1].due ? 1 : (a[1].added || 0) - (b[1].added || 0) || (a[0] < b[0] ? -1 : 1));
  /** [key, card] pairs whose question can be shown now, oldest due first. */
  function entries() {
    prune();
    return Object.keys(D.cards)
      .map((k) => [k, D.cards[k]])
      .filter(([k]) => !!sigAt(locate(k)))
      .sort(sortDue);
  }

  /** Counts for the cards that can be shown now: {total, due, boxes[1..5], next, nextCount, mastered, removed, today}. */
  function stats() {
    const t = today();
    const boxes = [0, 0, 0, 0, 0, 0];
    let total = 0;
    let due = 0;
    let next = null;
    let nextCount = 0;
    entries().forEach(([, c]) => {
      total++;
      boxes[c.box]++;
      if (c.due <= t) due++;
      else if (!next || c.due < next) { next = c.due; nextCount = 1; } else if (c.due === next) nextCount++;
    });
    return { total, due, boxes, next, nextCount, mastered: D.mastered || 0, removed: D.removed || 0, today: t };
  }

  /** A plain-text question line for lists (markdown kept short). */
  function preview(raw, loc) {
    if (!raw) return '';
    if (loc.type === 'X') return 'A new problem with fresh numbers each time.';
    if (raw.type === 'gen') {
      const ex = R.exercises[raw.exercise];
      return 'A new problem with fresh numbers' + (ex ? ': ' + ex.title : '') + '.';
    }
    return String(raw.q || '').split(/\n\s*\n/)[0];
  }

  /** Where a card comes from, for showing: {type, kind, label, title, href, category, preview}. */
  function info(key) {
    const loc = locate(key);
    if (!loc) return null;
    const P = loc.parent;
    const base = { type: loc.type, preview: preview(loc.raw, loc), category: P ? P.category : null, exists: !!loc.raw };
    if (loc.type === 'L') return Object.assign(base, { kind: 'lesson', label: 'Lesson', title: P ? P.title : loc.id, href: '#lesson-' + loc.id, icon: 'book' });
    if (loc.type === 'T') return Object.assign(base, { kind: 'test', label: 'Test', title: P ? P.title : loc.id, href: '#test-' + loc.id, icon: 'clipboard' });
    return Object.assign(base, { kind: 'practice', label: 'Practice', title: P ? P.title : loc.id, href: '#practice-' + loc.id, icon: 'pencil' });
  }

  /** The question for a card, built from the current content (fresh numbers for generated ones). */
  function question(key, seed) {
    const loc = locate(key);
    if (!sigAt(loc) || !EL.quiz) return null;
    try {
      return loc.type === 'X' ? EL.quiz.generate(loc.raw, seed) : EL.quiz.resolve(loc.raw, seed);
    } catch (e) {
      console.error('Review card ' + key + ' could not be built', e);
      return null;
    }
  }

  /* ------------------------------------------------------------- backups */
  EL.ext.add('progressExport', (d) => {
    d.review = JSON.parse(JSON.stringify(D));
  });
  EL.ext.add('progressImport', (d) => {
    if (!d || d.review == null) return; // older backups have no deck: keep the one here
    if (d.merged) return; // js/core/sync.js has already merged the file's deck into this one
    const s = sanitize(d.review);
    if (!s) return;
    D = s;
    save();
  });
  EL.ext.add('progressReset', () => {
    D = empty();
    D.resetAt = Date.now();
    save();
  });

  /* ------------------------------------------------------------------ API */
  const API = (EL.review = {
    INTERVALS,
    today,
    addDays,
    daysBetween,
    fmtDate,
    fmtDue,
    keyFor,
    locate,
    signature: (key) => sigAt(locate(key)),
    hash,
    /** The stored deck (read-only, please). */
    data: () => D,
    get: (key) => D.cards[key] || null,
    has: (key) => !!D.cards[key],
    stats,
    entries,
    /** Keys due today or earlier, oldest due first, at most `limit`. */
    dueKeys(limit) {
      const t = today();
      const ks = entries().filter(([, c]) => c.due <= t).map(([k]) => k);
      return limit ? ks.slice(0, limit) : ks;
    },
    allKeys: () => entries().map(([k]) => k),
    info,
    question,
    miss,
    answer,
    /** The result of the last review answer (set synchronously by the 'question' listener). */
    last: null,
    remove(key) {
      if (!D.cards[key]) return false;
      delete D.cards[key];
      D.tomb = D.tomb || {};
      D.tomb[key] = Date.now();
      save();
      return true;
    },
    /** Remove every card. The mastered count stays. */
    clear() {
      D.cards = {};
      D.clearedAt = Date.now();
      D.tomb = {}; // clearedAt covers every card older than now
      save();
    },
    prune: () => prune(),
    TOMB_DAYS,
    /**
     * Take a merged deck in (from js/core/sync.js): checks it, keeps this browser's `removed` note,
     * quietly drops merged-in cards whose question is not in this copy of the course, saves and
     * emits 'review'.
     */
    replace(deck) {
      const s = sanitize(deck);
      if (!s) return false;
      const before = D.cards;
      const fresh = new Set(Object.keys(s.cards).filter((k) => !before[k]));
      s.removed = D.removed || 0;
      D = s;
      save();
      if (fresh.size) prune(fresh);
      return true;
    },
    /** Number of cards dropped since this was last called (for the "removed" note). */
    takeRemoved() {
      prune();
      const n = D.removed || 0;
      if (n) {
        D.removed = 0;
        save();
      }
      return n;
    },
    sanitize,
  });
})();
