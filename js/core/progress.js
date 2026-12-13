/* Electronics Online — learner progress (lessons, quizzes, labs, tests, practice, streaks).
 *
 * Stored with EL.store('progress'):
 *   {lessons:{id:{visited, lastSeen, completed, uncompleted, doneFirst, doneLast, quiz:{attempts, best, last, at}}},
 *    labs:{id:{step, data, completed, updated}}, tests:{id:[{at, score, total, pct, time, pass}]},
 *    practice:{id:{attempts, correct, streak, best, at}}, days:['YYYY-MM-DD'], last:{type, id, at},
 *    resetAt, resetDay}
 * Times are ms timestamps. They let js/core/sync.js merge two copies of this record (another
 * device, a transfer code, a backup file): `uncompleted` is when a lesson was last marked not done,
 * doneFirst / doneLast the earliest and latest completion when they differ from `completed`
 * (only after a lesson was marked not done), `quiz.at`, lab `updated` and practice `at` the last
 * change, and `resetAt` / `resetDay` when "Reset all progress" was used, so older records from
 * elsewhere are left out when merging.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;

  const empty = () => ({ lessons: {}, labs: {}, tests: {}, practice: {}, days: [], last: null });
  let P = Object.assign(empty(), EL.store.get('progress', {}));

  const save = () => {
    EL.store.set('progress', P);
    EL.emit('progress', P);
  };
  const touchDay = () => {
    const d = U.today();
    if (!P.days.includes(d)) {
      P.days.push(d);
      if (P.days.length > 400) P.days = P.days.slice(-400);
    }
  };

  EL.progress = {
    data: () => P,
    lesson(id) {
      return P.lessons[id] || {};
    },
    visitLesson(id) {
      const l = (P.lessons[id] = P.lessons[id] || {});
      l.visited = l.visited || Date.now();
      l.lastSeen = Date.now();
      P.last = { type: 'lesson', id, at: Date.now() };
      touchDay();
      save();
    },
    completeLesson(id, done = true) {
      const l = (P.lessons[id] = P.lessons[id] || {});
      // see the header: doneFirst / doneLast keep the earliest and latest completion for merging
      if (done) {
        if (!l.completed) {
          const first = Number(l.doneFirst) || 0;
          l.completed = Date.now();
          if (!(first && first < l.completed)) delete l.doneFirst;
          delete l.doneLast;
        }
      } else {
        if (l.completed) {
          if (l.doneFirst == null) l.doneFirst = l.completed;
          if (l.doneLast == null) l.doneLast = l.completed;
        }
        l.completed = null;
        l.uncompleted = Date.now(); // so this wins over an older "done" from another device
      }
      touchDay();
      save();
    },
    isDone(id) {
      return !!(P.lessons[id] && P.lessons[id].completed);
    },
    recordQuiz(id, score, total) {
      const l = (P.lessons[id] = P.lessons[id] || {});
      const pct = total ? Math.round((score / total) * 100) : 0;
      l.quiz = l.quiz || { attempts: 0, best: 0 };
      l.quiz.attempts++;
      l.quiz.last = pct;
      l.quiz.best = Math.max(l.quiz.best, pct);
      l.quiz.at = Date.now();
      touchDay();
      save();
      return pct;
    },
    lab(id) {
      return P.labs[id] || {};
    },
    saveLab(id, patch) {
      P.labs[id] = Object.assign(P.labs[id] || {}, patch, { updated: Date.now() });
      P.last = { type: 'lab', id, at: Date.now() };
      touchDay();
      save();
    },
    recordTest(id, result) {
      (P.tests[id] = P.tests[id] || []).push(Object.assign({ at: Date.now() }, result));
      if (P.tests[id].length > 30) P.tests[id] = P.tests[id].slice(-30);
      touchDay();
      save();
    },
    tests(id) {
      return P.tests[id] || [];
    },
    recordPractice(id, correct) {
      const p = (P.practice[id] = P.practice[id] || { attempts: 0, correct: 0, streak: 0, best: 0 });
      p.attempts++;
      if (correct) {
        p.correct++;
        p.streak++;
        p.best = Math.max(p.best, p.streak);
      } else p.streak = 0;
      p.at = Date.now();
      touchDay();
      save();
      return p;
    },
    practice(id) {
      return P.practice[id] || { attempts: 0, correct: 0, streak: 0, best: 0 };
    },
    /** Consecutive days with activity, ending today or yesterday. */
    streak() {
      const set = new Set(P.days);
      let n = 0;
      const d = new Date();
      if (!set.has(U.today())) d.setDate(d.getDate() - 1);
      for (;;) {
        const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        if (!set.has(k)) break;
        n++;
        d.setDate(d.getDate() - 1);
      }
      return n;
    },
    /** Completion % for a subcategory or category (written lessons only). */
    pctFor(kind, id) {
      const ls = kind === 'sub' ? EL.q.lessonsIn(id) : EL.q.lessonsInCategory(id);
      if (!ls.length) return 0;
      return (ls.filter((l) => EL.progress.isDone(l.id)).length / ls.length) * 100;
    },
    /** Replace the whole record with merged data (from js/core/sync.js), save it and emit 'progress'. */
    replace(data) {
      P = Object.assign(empty(), data && typeof data === 'object' ? data : {});
      save();
    },
    /** A random id for this browser, kept in EL.store('deviceId'). Used to count per device when merging. */
    deviceId() {
      let id = EL.store.get('deviceId', '');
      if (typeof id !== 'string' || !/^[a-z0-9]{6,24}$/.test(id)) {
        id = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        EL.store.set('deviceId', id);
      }
      return id;
    },
    /* Modules that keep their own records add them to the backup through the
     * 'progressExport' (backup object), 'progressImport' (backup object) and
     * 'progressReset' hooks.
     * The backup is a sync snapshot (see EL.sync.snapshot) plus the fields older copies of the
     * site read: kind 'progress', version 1, progress and the full settings object. */
    export() {
      const snap = EL.sync && EL.sync.snapshot ? EL.sync.snapshot({ studio: true }) : {};
      const d = Object.assign({}, snap, { app: 'electronics-online', kind: 'progress', version: 1, exported: new Date().toISOString(), progress: P, settings: EL.settings.all() });
      EL.ext.run('progressExport', d);
      return JSON.stringify(d, null, 2);
    },
    /** Import a backup file (old or new format). With js/core/sync.js loaded it merges: nothing here is lost. */
    import(text) {
      let d;
      try { d = JSON.parse(text); } catch (e) { d = null; }
      if (!d || typeof d !== 'object' || !(d.kind === 'progress' || d.kind === 'snapshot') || !d.progress || typeof d.progress !== 'object') throw new Error('This file is not an Electronics Online progress backup.');
      if (Number(d.version) > 1 || Number(d.v) > 1) throw new Error('This backup comes from a newer version of the course. Reload the page to update it, then try again.');
      if (EL.sync && EL.sync.mergeIn) {
        const res = EL.sync.mergeIn(d, { from: 'file' });
        d.merged = true; // hooks below: the stores above are already merged
        EL.ext.run('progressImport', d);
        return res;
      }
      P = Object.assign(empty(), d.progress);
      save();
      if (d.settings) EL.settings.set(d.settings);
      EL.ext.run('progressImport', d);
      return null;
    },
    reset() {
      P = empty();
      P.resetAt = Date.now();
      P.resetDay = U.today();
      save();
      EL.ext.run('progressReset');
    },
  };
})();
