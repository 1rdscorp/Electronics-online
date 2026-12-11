/* Electronics Online — smoke test.
 * Opens the site in headless Chromium, visits every route (lessons, labs, sims, practice, tests, pages)
 * and reports JavaScript errors and content warnings. Exit code 1 when anything fails.
 *
 *   node tools/smoke-test.js              # test everything
 *   node tools/smoke-test.js lesson-ohms-law sim-pn-junction   # test only these routes
 *   SHOTS=1 node tools/smoke-test.js ...   # also save screenshots to tools/shots/
 *   THEME=dark SHOTS=1 node tools/smoke-test.js ...   # same, in dark mode (shots get a -dark suffix)
 *   WIDTH=390 SHOTS=1 node tools/smoke-test.js ...    # phone-sized viewport
 *
 * Needs Playwright (npm i -D playwright) — or any environment where require('playwright') works.
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const url = 'file://' + path.join(root, 'index.html');
  const only = process.argv.slice(2);
  const shots = process.env.SHOTS;
  const browser = await chromium.launch();
  const theme = process.env.THEME || '';
  const page = await browser.newPage({ viewport: { width: Number(process.env.WIDTH || 1360), height: 900 } });
  if (theme) await page.addInitScript((t) => { try { localStorage.setItem('el.settings', JSON.stringify({ theme: t })); } catch (e) {} }, theme);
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
        .concat(['cat-analog', 'cat-digital'])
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
      return out;
    });
    bad.forEach((b) => errors.push('[' + r + '] ' + b));
    if (r.startsWith('practice-')) {
      // generate a few problems to exercise the generator
      for (let k = 0; k < 5; k++) {
        const ok = await page.evaluate((id) => {
          try {
            const q = EL.quiz.generate(EL.registry.exercises[id], Math.floor(Math.random() * 1e9));
            if (q.type === 'numeric' && !isFinite(Number(q.answer))) return 'non-numeric answer ' + q.answer;
            if (q.type === 'mcq' && (!q.choices || q.answer == null || q.answer >= q.choices.length)) return 'bad mcq';
            return '';
          } catch (e) { return e.message; }
        }, r.slice(9));
        if (ok) { errors.push('[' + r + '] generator: ' + ok); break; }
      }
    }
    if (shots) await page.screenshot({ path: path.join(__dirname, 'shots', r + (theme ? '-' + theme : '') + (process.env.WIDTH ? '-' + process.env.WIDTH : '') + '.png'), fullPage: false });
  }
  // validate quiz questions
  const qerr = await page.evaluate(() => {
    const out = [];
    Object.values(EL.registry.lessons).forEach((l) => (l.quiz || []).forEach((q, i) => {
      const where = l.id + ' quiz #' + (i + 1);
      if (!q.q && q.type !== 'gen') out.push(where + ': no question text');
      if (q.type === 'mcq' && (!Array.isArray(q.choices) || typeof q.answer !== 'number' || q.answer >= q.choices.length)) out.push(where + ': bad mcq answer');
      if (q.type === 'multi' && (!Array.isArray(q.answer) || q.answer.some((a) => a >= q.choices.length))) out.push(where + ': bad multi answer');
      if (q.type === 'tf' && typeof q.answer !== 'boolean') out.push(where + ': tf answer must be boolean');
      if (q.type === 'numeric' && typeof q.answer !== 'number') out.push(where + ': numeric answer must be a number');
      if (q.type === 'gen' && !EL.registry.exercises[q.exercise]) out.push(where + ': unknown exercise ' + q.exercise);
      if (!['mcq', 'multi', 'tf', 'numeric', 'text', 'order', 'match', 'gen'].includes(q.type)) out.push(where + ': unknown type ' + q.type);
    }));
    return out;
  });
  qerr.forEach((e) => errors.push('[quiz] ' + e));
  info.warnings.forEach((w) => errors.push('[content warning] ' + w));
  await browser.close();
  console.log('Lessons: ' + info.lessons.length + ', labs: ' + info.labs.length + ', sims: ' + info.sims.length + ', exercises: ' + info.exercises.length + ', tests: ' + info.tests.length);
  console.log('Routes checked: ' + routes.length);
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
