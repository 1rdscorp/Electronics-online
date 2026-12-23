/* Electronics Online — smoke test.
 * Opens the site in headless Chromium, visits every route (lessons, labs, sims, practice, tests, pages)
 * and reports JavaScript errors and content warnings. Exit code 1 when anything fails.
 * It also steps through every guided lab (using each step's "Do it for me" patch and expected
 * readings) and scans all text for unknown formula commands and [[glossary]] links without an entry.
 *
 *   node tools/smoke-test.js              # test everything
 *   node tools/smoke-test.js lesson-ohms-law sim-pn-junction   # test only these routes
 *       (the quiz, formula and glossary-link checks then cover only the lessons, labs, practice sets and
 *        sims named; content warnings only those that mention a named id; `glossary` checks the glossary)
 *   SHOTS=1 node tools/smoke-test.js ...   # also save screenshots to tools/shots/
 *   THEME=dark SHOTS=1 node tools/smoke-test.js ...   # same, in dark mode (shots get a -dark suffix)
 *   WIDTH=390 SHOTS=1 node tools/smoke-test.js ...    # phone-sized viewport
 *   PARTS=real node tools/smoke-test.js ...         # circuit diagrams drawn with real components (shots get -real)
 *   FULL=1 SHOTS=1 node tools/smoke-test.js ...      # whole-page screenshots (sims pause off screen)
 *   SHOTDIR=/some/folder SHOTS=1 node tools/smoke-test.js ...   # save the screenshots there instead
 *
 * Needs Playwright (npm i -D playwright) — or any environment where require('playwright') works.
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

/** Step through the lab on screen using its own "Do it for me" patches and expected readings. */
async function autoplayLab(page) {
  const steps = await page.evaluate(() => {
    const A = EL.labRunner.active;
    return A ? A.lab.steps.length : -1;
  });
  if (steps < 0) return 'lab runner did not start';
  for (let i = 0; i < steps; i++) {
    const r = await page.evaluate((i) => {
      const A = EL.labRunner.active;
      const s = A.lab.steps[i];
      if (A.step() !== i) return { err: 'expected to be on step ' + (i + 1) + ', runner is on ' + (A.step() + 1) };
      if (s.apply && A.sim) A.apply(s.apply);   // "Do it for me" is offered on every step that has an apply, checked or not
      return { check: !!s.check, apply: !!s.apply };
    }, i);
    if (r.err) return r.err;
    if (r.check) {
      let ok = false;
      for (let t = 0; t < 25 && !ok; t++) {
        ok = await page.evaluate((i) => EL.labRunner.active.check(EL.labRunner.active.lab.steps[i].check), i);
        if (!ok) await page.waitForTimeout(200);
      }
      if (!ok) return 'step ' + (i + 1) + ': ' + (r.apply ? 'check not met after "Do it for me"' : 'check not met and the step has no apply, so "Do it for me" cannot finish it');
    }
    const rec = await page.evaluate((i) => {
      const A = EL.labRunner.active;
      const s = A.lab.steps[i];
      if (!s.record) return '';
      const inputs = document.querySelectorAll('.lab-step.active .ls-record input');
      // one field at a time, as the lab does, so a reading may depend on an earlier one in the same step
      s.record.forEach((r, k) => {
        const v = r.expect != null ? A.expect(r.expect) : 1;
        if (inputs[k]) inputs[k].value = isFinite(v) ? String(v) : '1';
        A.data[r.key] = isFinite(v) ? v : 1;
      });
      const btn = Array.from(document.querySelectorAll('.lab-step.active .ls-record button')).find((b) => /Record/.test(b.textContent));
      if (!btn) return 'no Record button';
      btn.click();
      const bad = document.querySelector('.lab-step.active .rec-msg.bad');
      return bad ? 'reading rejected: ' + bad.textContent : '';
    }, i);
    if (rec) return 'step ' + (i + 1) + ': ' + rec;
    await page.evaluate(() => EL.labRunner.active.advance());
    await page.waitForTimeout(60);
  }
  const fin = await page.evaluate(() => !!document.querySelector('.lab-finish'));
  return fin ? '' : 'lab did not reach its finish screen';
}

(async () => {
  // SITE_ROOT=dist checks the built copy of the site (tools/build-dist.js)
  const root = path.resolve(path.resolve(__dirname, '..'), process.env.SITE_ROOT || '.');
  const url = 'file://' + path.join(root, 'index.html');
  const only = process.argv.slice(2);
  const shots = process.env.SHOTS;
  const browser = await chromium.launch();
  const theme = process.env.THEME || '';
  const page = await browser.newPage({ viewport: { width: Number(process.env.WIDTH || 1360), height: 900 } });
  const parts = process.env.PARTS || '';
  const preset = Object.assign({}, theme ? { theme } : {}, parts ? { parts } : {});
  if (theme || parts) await page.addInitScript((o) => { try { localStorage.setItem('el.settings', JSON.stringify(o)); } catch (e) {} }, preset);
  const errors = [];
  let current = 'boot';
  page.on('pageerror', (e) => errors.push('[' + current + '] ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('[' + current + '] console: ' + m.text());
  });
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 20000 });
  const info = await page.evaluate(() => ({
    lessons: Object.keys(EL.registry.lessons),
    labs: Object.keys(EL.registry.labs),
    sims: Object.keys(EL.registry.sims),
    exercises: Object.keys(EL.registry.exercises),
    tests: Object.keys(EL.registry.tests),
    warnings: EL.registry.warnings,
  }));
  let routes = only.length
    ? only
    : ['home', 'learn', 'labs', 'practice', 'tests', 'sims', 'glossary', 'progress', 'prefs', 'about', 'studio', 'search']
        .concat(['cat-analog', 'cat-digital', 'cat-calculator', 'tools', 'builder', 'review', 'certificate-electricity-fundamentals', 'attempt-electricity-fundamentals-1'])
        .concat(info.sims.includes('analog-builder') ? ['circuits'] : [])
        .concat(info.sims.includes('cpu-sim') ? ['cpu'] : [])
        .concat(info.sims.includes('hdl-sim') ? ['hdl'] : [])
        .concat(info.sims.includes('multimeter-bench') ? ['multimeter'] : [])
        .concat(info.sims.includes('breadboard-bench') ? ['breadboard'] : [])
        .concat(info.sims.includes('component-gallery') ? ['components', 'component-led'] : [])
        .concat(info.lessons.map((x) => 'lesson-' + x))
        .concat(info.labs.map((x) => 'lab-' + x))
        .concat(info.sims.map((x) => 'sim-' + x))
        .concat(info.exercises.map((x) => 'practice-' + x))
        .concat(info.tests.map((x) => 'test-' + x));
  if (shots) fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
  for (const r of routes) {
    current = r;
    await page.evaluate((h) => (location.hash = h), r);
    await page.waitForTimeout(350);
    const bad = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('.sim-missing').forEach((s) => out.push('missing/broken sim: ' + s.dataset.sim));
      document.querySelectorAll('.blk-unknown').forEach((s) => out.push('bad block: ' + s.textContent));
      if (document.querySelector('.view .empty h2') && /went wrong/.test(document.querySelector('.view .empty h2').textContent)) out.push('page crashed');
      if (document.querySelector('.view .empty h2') && /not found/i.test(document.querySelector('.view .empty h2').textContent)) out.push('page not found');
      return out;
    });
    bad.forEach((b) => errors.push('[' + r + '] ' + b));
    if (r.startsWith('lab-')) {
      const msg = await autoplayLab(page);
      if (msg) errors.push('[' + r + '] ' + msg);
    }
    if (r.startsWith('practice-') && (await page.evaluate((id) => !!EL.registry.exercises[id], r.slice(9)))) {
      // generate a few problems to exercise the generator
      for (let k = 0; k < 5; k++) {
        const ok = await page.evaluate((id) => {
          try {
            const q = EL.quiz.generate(EL.registry.exercises[id], Math.floor(Math.random() * 1e9));
            if (q.type === 'numeric' && !isFinite(Number(q.answer))) return 'non-numeric answer ' + q.answer;
            if (q.type === 'mcq' && (!q.choices || q.answer == null || q.answer >= q.choices.length)) return 'bad mcq';
            const cv = EL.calc.verify(q);
            if (cv) return 'calculator keys: ' + cv;
            return '';
          } catch (e) { return e.message; }
        }, r.slice(9));
        if (ok) { errors.push('[' + r + '] generator: ' + ok); break; }
      }
    }
    if (shots) await page.screenshot({ path: path.join(process.env.SHOTDIR || path.join(__dirname, 'shots'), r + (theme ? '-' + theme : '') + (parts ? '-' + parts : '') + (process.env.WIDTH ? '-' + process.env.WIDTH : '') + '.png'), fullPage: !!process.env.FULL });
  }
  // Site-wide checks below cover everything on a full run, and only the named routes on a filtered run.
  const scope = only.length
    ? {
        lessons: only.filter((r) => r.startsWith('lesson-')).map((r) => r.slice(7)),
        labs: only.filter((r) => r.startsWith('lab-')).map((r) => r.slice(4)),
        exercises: only.filter((r) => r.startsWith('practice-')).map((r) => r.slice(9)),
        sims: only.filter((r) => r.startsWith('sim-')).map((r) => r.slice(4)),
        glossary: only.includes('glossary'),
      }
    : null;
  // validate quiz questions
  const qerr = await page.evaluate((scope) => {
    const out = [];
    Object.values(EL.registry.lessons).filter((l) => !scope || scope.lessons.includes(l.id)).forEach((l) => (l.quiz || []).forEach((q, i) => {
      const where = l.id + ' quiz #' + (i + 1);
      if (!q.q && q.type !== 'gen') out.push(where + ': no question text');
      if (q.type === 'mcq' && (!Array.isArray(q.choices) || typeof q.answer !== 'number' || q.answer >= q.choices.length)) out.push(where + ': bad mcq answer');
      if (q.type === 'multi' && (!Array.isArray(q.answer) || q.answer.some((a) => a >= q.choices.length))) out.push(where + ': bad multi answer');
      if (q.type === 'tf' && typeof q.answer !== 'boolean') out.push(where + ': tf answer must be boolean');
      if (q.type === 'numeric' && typeof q.answer !== 'number') out.push(where + ': numeric answer must be a number');
      if (q.type === 'gen' && !EL.registry.exercises[q.exercise]) out.push(where + ': unknown exercise ' + q.exercise);
      if (!['mcq', 'multi', 'tf', 'numeric', 'text', 'order', 'match', 'gen'].includes(q.type)) out.push(where + ': unknown type ' + q.type);
    }));
    // calculator keys: q.calc must give the answer; keys blocks must work
    Object.values(EL.registry.lessons).filter((l) => !scope || scope.lessons.includes(l.id)).forEach((l) => {
      (l.quiz || []).forEach((q, i) => { const e = EL.calc.verify(q); if (e) out.push(l.id + ' quiz #' + (i + 1) + ': calculator keys: ' + e); });
      (l.blocks || []).forEach((b, i) => {
        if (b.type === 'check' && b.question) { const e = EL.calc.verify(b.question); if (e) out.push(l.id + ' quick check (block ' + (i + 1) + '): calculator keys: ' + e); }
        if (b.type === 'keys') { try { EL.calc.plan(b.calc, { unit: b.unit }); } catch (e) { out.push(l.id + ' keys block ' + (i + 1) + ': ' + e.message); } }
      });
    });
    return out;
  }, scope);
  qerr.forEach((e) => errors.push('[quiz] ' + e));
  // scan all content text for unknown formula commands and [[glossary]] links without an entry
  const textErr = await page.evaluate((scope) => {
    const out = new Set();
    const pick = (list, key) => (scope ? list.filter((x) => scope[key].includes(x.id)) : list);
    const R = EL.registry;
    const SKIP = { code: 1, svg: 1, id: 1, type: 1, source: 1, sim: 1, exercise: 1, lesson: 1, subcategory: 1, category: 1, book: 1, vars: 1, derived: 1, expect: 1, key: 1, calc: 1 };
    const probe = document.createElement('div');
    function test(where, html) {
      probe.innerHTML = html;
      probe.querySelectorAll('.fx-unknown').forEach((u) => out.add(where + ': unknown formula command ' + u.textContent));
      probe.querySelectorAll('a.gloss').forEach((a) => {
        if (!R.glossary[String(a.dataset.term).toLowerCase()]) out.add(where + ': no glossary entry for [[' + a.dataset.term + ']]');
      });
    }
    function walk(where, v, key) {
      if (v == null || SKIP[key] || typeof v === 'function') return;
      if (typeof v === 'string') {
        // a single backslash in a quoted formula (\tau, \frac, \beta) turns into a tab, form feed or backspace
        const ctl = /[\t\f\b\v\r\0]/.exec(v);
        if (ctl) out.add(where + ': control character in text near "' + v.slice(Math.max(0, ctl.index - 20), ctl.index + 12).replace(/[\t\f\b\v\r\0]/g, '?') + '" (write formulas with double backslashes)');
        return test(where, key === 'tex' ? EL.fx(v, true) : EL.md(v));
      }
      if (Array.isArray(v)) {
        if (key === 'where') return v.forEach((w) => Array.isArray(w) && (test(where, EL.fx(String(w[0]))), test(where, EL.md(String(w[1] || '')))));
        return v.forEach((x) => walk(where, x, ''));
      }
      if (typeof v === 'object') for (const k in v) walk(where, v[k], k);
    }
    pick(Object.values(R.lessons), 'lessons').forEach((x) => walk('lesson ' + x.id, x, ''));
    pick(Object.values(R.labs), 'labs').forEach((x) => walk('lab ' + x.id, x, ''));
    pick(Object.values(R.exercises), 'exercises').forEach((x) => walk('exercise ' + x.id, x, ''));
    pick(Object.values(R.sims), 'sims').forEach((x) => walk('sim ' + x.id, { description: x.description, howto: x.howto }, ''));
    if (!scope || scope.glossary) Object.entries(R.glossary).forEach(([k, g]) => !g.alias && walk('glossary ' + g.term, { def: g.def }, ''));
    return Array.from(out);
  }, scope);
  textErr.forEach((e) => errors.push('[text] ' + e));
  const named = only.map((r) => r.replace(/^(lesson|lab|sim|practice|test|cat|certificate)-/, ''));
  // a warning belongs to a named route when it mentions that id as a whole word
  info.warnings
    .filter((w) => !scope || named.some((id) => w.split(/[\s"'“”,:;()]+/).includes(id)))
    .forEach((w) => errors.push('[content warning] ' + w));
  await browser.close();
  console.log('Lessons: ' + info.lessons.length + ', labs: ' + info.labs.length + ', sims: ' + info.sims.length + ', exercises: ' + info.exercises.length + ', tests: ' + info.tests.length);
  console.log('Routes checked: ' + routes.length + (scope ? ' (site-wide checks limited to these routes)' : ''));
  if (errors.length) {
    console.log('\n' + errors.length + ' problem(s):');
    errors.forEach((e) => console.log(' - ' + e));
    process.exit(1);
  }
  console.log('All good.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
