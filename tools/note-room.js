/* Electronics Online — records the room each simulator's note needs, so that the note's box has its
 * full height from the start and the controls under it never jump.
 *
 *   node tools/note-room.js            # every sim; writes content/sims/note-room.js
 *   node tools/note-room.js relay      # only the sims whose id matches: adds to their entries, keeps the others
 *   node tools/note-room.js --check    # reports the sims whose note still grows; writes nothing
 *
 * It opens every sim in a headless browser, and again with the settings each lesson and lab embeds it
 * with, and tries its controls: each toggle,
 * each option of a segmented control or select, both ends of each slider, each button, the play bar's
 * Step, and each clickable switch of the diagram. The sim host (js/engines/sim.js) notes which text made
 * the box its tallest and which was the longest; those texts go to EL.noteRoom, and the host keeps room for
 * them when the sim starts, at whatever width the note then has.
 * The texts are used only to measure a height, never shown, so an entry that is out of date does no harm.
 * Run it again after changing a sim's note texts or adding a sim. What it cannot reach (a state that needs
 * several controls together) is covered at run time: the box keeps the height of the tallest text shown.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'content/sims/note-room.js');
const WORKERS = 6;
const KEEP = 4;      // texts kept for each sim
const NARROW = 620;  // embedded variants are tried in a column this wide, as in a lab
const args = process.argv.slice(2);
const check = args.includes('--check');
const only = args.filter((a) => !a.startsWith('--'));
// A note is 600 to 1600 px wide, with the window and the page (sim page, lesson, lab). Each sim is tried
// at these two window widths and its embedded variants in a narrow column; besides the text that was
// tallest there, the longest text is kept, which is the tallest at most other widths too.
const WIDTHS = [1360, 1000];

/* Runs in the page: try the sim's controls, then report how its note grew. */
async function explore(job) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let sim = document.querySelector('figure.sim') || document.querySelector('.sim');
  if (job.params) {
    // the sim as a lesson or lab embeds it: a second copy with those settings, in place of the page's own
    if (!sim) return null;
    const box = document.createElement('div');
    box.style.maxWidth = job.narrow + 'px';
    sim.parentNode.appendChild(box);
    sim.style.display = 'none';
    EL.simHost.mount(box, job.id, { params: job.params });
    sim = box.querySelector('figure.sim');
    await sleep(700);
  }
  const note = sim && sim.querySelector('.sim-note');
  if (!note) return null;
  const useRoom = job.check;
  const natural = () => {
    if (note.style.display === 'none') return 0;
    const m = note.style.minHeight;
    note.style.minHeight = '';
    const hgt = note.offsetHeight;
    note.style.minHeight = m;
    return hgt;
  };
  const here = location.hash;
  const start = useRoom ? note.offsetHeight : natural();
  const first = note.__long ? note.__long.md : '';
  const ctl = sim.querySelector('.sim-controls');
  if (ctl) {
    for (const inp of ctl.querySelectorAll('input[type=checkbox]')) {
      if (inp.disabled || !inp.offsetParent) continue;
      inp.click(); await sleep(350); inp.click(); await sleep(150);
    }
    for (const seg of ctl.querySelectorAll('.seg')) {
      const btns = [...seg.querySelectorAll('button')];
      const was = btns.find((x) => x.getAttribute('aria-pressed') === 'true');
      if (btns.length > 8) continue;
      for (const x of btns) { if (x === was || x.disabled || !x.offsetParent) continue; x.click(); await sleep(350); }
      if (was) { was.click(); await sleep(150); }
    }
    for (const sel of ctl.querySelectorAll('select')) {
      if (sel.disabled || !sel.offsetParent || sel.options.length > 10) continue;
      const was = sel.value;
      for (const o of sel.options) {
        if (o.value === was || o.disabled) continue;
        sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); await sleep(350);
      }
      sel.value = was; sel.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150);
    }
    for (const r of ctl.querySelectorAll('input[type=range]')) {
      if (r.disabled || !r.offsetParent) continue;
      const was = r.value;
      for (const v of [r.min, r.max, was]) {
        r.value = v;
        r.dispatchEvent(new Event('input', { bubbles: true }));
        r.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(v === was ? 120 : 300);
      }
    }
    for (const x of ctl.querySelectorAll('button')) {
      if (x.closest('.seg') || x.disabled || !x.offsetParent) continue;
      if (/download|export|open|full|copy|print|save|share|builder/i.test(x.textContent + ' ' + (x.getAttribute('aria-label') || ''))) continue;
      for (let k = 0; k < 3 && x.isConnected && !x.disabled && location.hash === here; k++) { x.click(); await sleep(300); }
    }
  }
  const step = sim.querySelector('button[aria-label="Step forward"]');
  if (step) for (let k = 0; k < 12 && location.hash === here; k++) { step.click(); await sleep(120); }
  for (const cv of sim.querySelectorAll('canvas')) {
    const sw = (cv.__elHits || []).filter((t) => t.kind === 'switch' && typeof t.toggle === 'function').map((t) => [t.cx, t.cy]);
    for (const [x, y] of sw) {
      const find = () => (cv.__elHits || []).find((t) => t.kind === 'switch' && typeof t.toggle === 'function' && Math.abs(t.cx - x) < 3 && Math.abs(t.cy - y) < 3);
      let t = find();
      if (!t) continue;
      const was = t.closed;
      t.toggle(); await sleep(750);
      t = find();
      if (t && t.closed !== was) { t.toggle(); await sleep(300); }
    }
  }
  await sleep(250);
  const length = (md) => { const d = document.createElement('div'); d.innerHTML = EL.md(md); return d.textContent.length; };
  const max = note.style.display === 'none' ? 0 : Math.max(note.offsetHeight, parseFloat(note.style.minHeight) || 0);
  const texts = [];
  // the text that made the box its tallest here, and the longest text shown if the note changed at all
  if (max > start + 3 && note.__tallMd) texts.push({ md: note.__tallMd, len: length(note.__tallMd), tall: true });
  if (note.__long && note.__long.md !== first) texts.push(note.__long);
  return { start, max, texts };
}

(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + path.join(ROOT, 'index.html');
  const first = await browser.newPage();
  await first.goto(url);
  await first.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 20000 });
  const all = await first.evaluate(() => Object.keys(EL.registry.sims).filter((id) => !EL.registry.sims[id].aliasOf));
  const old = await first.evaluate(() => EL.noteRoom || {});
  // the settings lessons and labs give the sims they embed: a sim can show other texts with them
  const embeds = await first.evaluate(() => {
    const seen = new Map();
    const add = (id, params) => {
      if (typeof id !== 'string' || !params || !Object.keys(params).length || !EL.registry.sims[id]) return;
      seen.set(id + ' ' + JSON.stringify(params), { id, params });
    };
    const walk = (o, d) => {
      if (!o || typeof o !== 'object' || d > 8) return;
      if (Array.isArray(o)) return o.forEach((x) => walk(x, d + 1));
      if (o.type === 'sim') add(o.id, o.params);
      for (const k in o) if (o[k] && typeof o[k] === 'object') walk(o[k], d + 1);
    };
    Object.values(EL.registry.lessons).forEach((l) => walk(l, 0));
    Object.values(EL.registry.labs).forEach((l) => l.sim && add(l.sim.id, l.sim.params));
    return [...seen.values()];
  });
  await first.close();
  const ids = only.length ? all.filter((id) => only.some((o) => id.includes(o))) : all;
  const found = {};   // id -> texts
  const grows = [];
  const failed = [];
  // each sim on its own page at every width, then each embedded variant at the first width
  const rounds = WIDTHS.map((width) => ({ width, jobs: ids.map((id) => ({ id, check })) }))
    .concat([{ width: WIDTHS[0], jobs: embeds.filter((e) => ids.includes(e.id)).map((e) => ({ id: e.id, params: e.params, check, narrow: NARROW })) }]);
  for (const { width, jobs } of rounds) {
    let next = 0;
    const worker = async () => {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      // without the recorded texts, to see what each sim needs; with them (--check), to see what is left
      if (!check) await page.addInitScript(() => { window.__noNoteRoom = true; window.__noteProbe = true; });
      page.on('dialog', (d) => d.dismiss().catch(() => {}));
      while (next < jobs.length) {
        const job = jobs[next++];
        const id = job.id;
        const what = id + (job.params ? ' ' + JSON.stringify(job.params) : '');
        try {
          await page.goto(url + '#sim-' + id);
          await page.reload();
          await page.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 20000 });
          await page.waitForTimeout(700);
          const r = await page.evaluate(explore, job);
          if (!r) continue;
          if (process.env.DEBUG) console.log(what, width, r.start, r.max, r.texts.map((t) => t.len + (t.tall ? ' tall' : '')).join(', '));
          if (r.max > r.start + 3) grows.push(what + ' at ' + (job.params ? NARROW : width) + ' px: ' + r.start + ' → ' + r.max + ' px');
          r.texts.forEach((t) => {
            const list = found[id] || (found[id] = []);
            const had = list.find((x) => x.md === t.md);
            if (had) had.tall = had.tall || t.tall;
            else list.push(t);
          });
        } catch (e) {
          failed.push(what + ': ' + String(e.message).split('\n')[0]);
        }
      }
      await page.close();
    };
    await Promise.all(Array.from({ length: WORKERS }, worker));
  }
  await browser.close();
  if (failed.length) console.log('Could not check:\n  ' + failed.join('\n  '));
  if (check) {
    const n = rounds[rounds.length - 1].jobs.length;
    console.log(grows.length ? 'The note still grows in:\n  ' + grows.sort().join('\n  ') : 'No note grows: ' + ids.length + ' sims at ' + WIDTHS.join(' and ') + ' px, and ' + n + ' embedded with their lesson\'s or lab\'s settings.');
    process.exit(grows.length ? 1 : 0);
  }
  // a run limited to some sims keeps the others' entries, and adds to what is on record for its own
  // (a sim whose text depends on chance or on the moment of its animation can show a longer one on
  // another run); a full run starts afresh
  const room = {};
  all.forEach((id) => {
    const got = (found[id] || []).slice();
    if (!ids.includes(id) || only.length) (old[id] || []).forEach((md) => { if (!got.some((x) => x.md === md)) got.push({ md, len: md.length, tall: true }); });
    if (!got.length) return;
    // the tall ones first, then the longest: the box needs the height of the tallest one only
    got.sort((a, b) => (b.tall ? 1 : 0) - (a.tall ? 1 : 0) || b.len - a.len || (a.md < b.md ? -1 : 1));
    room[id] = got.slice(0, KEEP).map((x) => x.md);
  });
  const body = Object.keys(room).sort().map((id) => '  ' + JSON.stringify(id) + ': [\n' + room[id].map((t) => '    ' + JSON.stringify(t)).join(',\n') + '\n  ]').join(',\n');
  fs.writeFileSync(OUT,
    '/* Electronics Online — the room each simulator\'s note needs. Written by tools/note-room.js: do not edit.\n' +
    ' * For each sim, the texts that made its note tallest when its controls were tried. The sim host\n' +
    ' * (js/engines/sim.js) measures them once, unseen, and gives the note that height from the start, so the\n' +
    ' * controls under it do not jump. Run node tools/note-room.js again after changing a sim\'s notes. */\n' +
    'EL.noteRoom = window.__noNoteRoom ? {} : {\n' + body + '\n};\n');
  console.log('Wrote ' + path.relative(ROOT, OUT) + ': ' + Object.keys(room).length + ' of ' + all.length + ' sims need extra room (' + ids.length + ' checked).');
})();
