#!/usr/bin/env node
/* Electronics Online — calculator-keys check.
 *
 * Lists the numeric questions and practice generators that show no calculator keys yet (no `calc`),
 * and every `calc` that fails or does not give the question's answer. The numeric questions inside
 * guided labs (a step's `question`) are checked the same way and counted on their own line, "labs: …";
 * the last line counts lessons and practice only, and its "wrong" count includes a wrong lab key.
 *
 *   node tools/calc-check.js                 every area
 *   node tools/calc-check.js basics ac       only these subcategories (ids from content/curriculum.js)
 *   QUIET=1 node tools/calc-check.js         only problems, no "missing" lists
 *
 * Generators are run 40 times each (RUNS=200 for more) with different numbers; a generator whose numeric
 * variants only sometimes have keys is listed as "partly". Exits 1 if any calc is wrong.
 */
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const only = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 30000 });
  let res = await page.evaluate(({ only, RUNS }) => {
    const R = EL.registry;
    const inArea = (sub) => !only.length || only.includes(sub);
    const rows = {};
    const row = (sub) => (rows[sub] = rows[sub] || { numeric: 0, withCalc: 0, missing: [], bad: [] });
    Object.values(R.lessons).forEach((l) => {
      if (!inArea(l.subcategory)) return;
      const qs = (l.quiz || []).map((q, i) => [q, 'quiz #' + (i + 1)]).concat((l.blocks || []).map((b, i) => [b.type === 'check' ? b.question : null, 'quick check (block ' + (i + 1) + ')']).filter((x) => x[0]));
      qs.forEach(([q, where]) => {
        if (!q || q.type !== 'numeric') return;
        const r = row(l.subcategory);
        r.numeric++;
        if (q.calc == null) { r.missing.push('lesson ' + l.id + ' ' + where); return; }
        r.withCalc++;
        const e = EL.calc.verify(q);
        if (e) r.bad.push('lesson ' + l.id + ' ' + where + ': ' + e);
      });
    });
    Object.values(R.exercises).forEach((ex) => {
      if (!inArea(ex.subcategory)) return;
      let numeric = false, calc = false, bad = '', without = 0, sample = '';
      for (let k = 0; k < RUNS; k++) {
        let q;
        try { q = EL.quiz.generate(ex, 1000 + k * 7919); } catch (e) { bad = 'generator failed: ' + e.message; break; }
        if (q.type !== 'numeric') continue;
        numeric = true;
        if (q.calc == null) { without++; if (!sample) sample = String(q.q).slice(0, 70); continue; }
        calc = true;
        const e = EL.calc.verify(q);
        if (e) { bad = e; break; }
      }
      if (!numeric && !bad) return;
      const r = row(ex.subcategory);
      r.numeric++;
      if (calc) r.withCalc++;
      else if (!bad) r.missing.push('practice ' + ex.id);
      if (calc && without) r.missing.push('practice ' + ex.id + ' (partly: ' + without + ' of ' + RUNS + ' runs had no keys, e.g. "' + sample + '…")');
      if (bad) r.bad.push('practice ' + ex.id + ': ' + bad);
    });
    // guided labs: a step may ask a question (EL.lab steps[].question)
    const labs = { numeric: 0, withCalc: 0, missing: [], bad: [] };
    Object.values(R.labs).forEach((lab) => {
      if (!inArea(lab.subcategory)) return;
      (lab.steps || []).forEach((st, i) => {
        if (!st.question) return;
        const where = 'lab ' + lab.id + ' step ' + (i + 1);
        let q;
        try { q = EL.quiz.resolve(st.question); } catch (e) { labs.bad.push(where + ': question failed: ' + e.message); return; }
        if (!q || q.type !== 'numeric') return;
        labs.numeric++;
        if (q.calc == null) { labs.missing.push(where); return; }
        labs.withCalc++;
        const e = EL.calc.verify(q);
        if (e) labs.bad.push(where + ': ' + e);
      });
    });
    return { rows, labs };
  }, { only, RUNS: Number(process.env.RUNS) || 40 });
  const labs = res.labs;
  res = res.rows;
  let bad = 0, total = 0, have = 0;
  Object.keys(res).sort().forEach((sub) => {
    const r = res[sub];
    total += r.numeric;
    have += r.withCalc;
    bad += r.bad.length;
    if (process.env.QUIET && !r.bad.length) return;
    console.log(sub + ': ' + r.withCalc + ' of ' + r.numeric + ' numeric questions and generators have calculator keys' + (r.bad.length ? ', ' + r.bad.length + ' wrong' : ''));
    r.bad.forEach((b) => console.log('   WRONG ' + b));
    if (!process.env.QUIET) r.missing.forEach((m) => console.log('   missing ' + m));
  });
  bad += labs.bad.length;
  if (labs.numeric && !(process.env.QUIET && !labs.bad.length)) {
    console.log('labs: ' + labs.withCalc + ' of ' + labs.numeric + ' have keys (numeric questions inside guided labs)' + (labs.bad.length ? ', ' + labs.bad.length + ' wrong' : ''));
    labs.bad.forEach((b) => console.log('   WRONG ' + b));
    if (!process.env.QUIET) labs.missing.forEach((m) => console.log('   missing ' + m));
  } else labs.bad.forEach((b) => console.log('   WRONG ' + b));
  errs.forEach((e) => console.log('page error: ' + e));
  console.log('\n' + have + ' of ' + total + ' have calculator keys; ' + bad + ' wrong.');
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
