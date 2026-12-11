/* Electronics Online — learner progress (lessons, quizzes, labs, tests, practice, streaks). */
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
      l.completed = done ? l.completed || Date.now() : null;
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
      touchDay();
      save();
      return pct;
    },
    lab(id) {
      return P.labs[id] || {};
    },
    saveLab(id, patch) {
      P.labs[id] = Object.assign(P.labs[id] || {}, patch);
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
    /* Modules that keep their own records add them to the backup through the
     * 'progressExport' (backup object), 'progressImport' (backup object) and
     * 'progressReset' hooks. */
    export() {
      const d = { app: 'electronics-online', kind: 'progress', version: 1, exported: new Date().toISOString(), progress: P, settings: EL.settings.all() };
      EL.ext.run('progressExport', d);
      return JSON.stringify(d, null, 2);
    },
    import(text) {
      const d = JSON.parse(text);
      if (!d || d.kind !== 'progress' || !d.progress) throw new Error('This file is not an Electronics Online progress backup.');
      P = Object.assign(empty(), d.progress);
      save();
      if (d.settings) EL.settings.set(d.settings);
      EL.ext.run('progressImport', d);
    },
    reset() {
      P = empty();
      save();
      EL.ext.run('progressReset');
    },
  };
})();
