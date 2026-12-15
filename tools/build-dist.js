/* Electronics Online — builds a copy of the site with fewer files, for hosts that limit the
 * number of files (the claude.ai artifact holds at most 512).
 *
 *   node tools/build-dist.js            # writes dist/
 *   node tools/build-dist.js out/site   # writes another folder
 *
 * Every "pack" (a content file that loads its folder's files with EL.include([...], 'folder/'))
 * is replaced by one file that holds those files in the same order, so the browser runs the same
 * code in the same order without loading them one by one. Each file runs in its own function, as
 * it would in its own <script>: a 'use strict' at its top stays its own, and an error in one file
 * is reported (EL.warn, as for a file that fails to load) without stopping the files after it.
 * Every other site file (index.html, css/, js/, assets/, the manifest and the content files no pack
 * loads) is copied unchanged. sw.js gets the offline list of the files in the copy.
 *
 * The repository keeps the separate files: edit those, then build again. To check the copy:
 *   SITE_ROOT=dist node tools/smoke-test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || 'dist');
const TOP_FILES = ['index.html', 'manifest.webmanifest', 'sw.js'];
const DIRS = ['css', 'js', 'content', 'assets'];
const SKIP = /^\.|~$|\.(swp|swo|tmp|bak|orig|rej)$|^(Thumbs\.db|desktop\.ini)$/i;

if (OUT === ROOT || !OUT.startsWith(ROOT + path.sep)) {
  console.error('The output folder must be inside the repository, and not the repository itself: ' + OUT);
  process.exit(1);
}

function walk(rel, out) {
  for (const name of fs.readdirSync(path.join(ROOT, rel))) {
    if (SKIP.test(name)) continue;
    const r = rel + '/' + name;
    const st = fs.statSync(path.join(ROOT, r));
    if (st.isDirectory()) walk(r, out);
    else if (st.isFile()) out.push(r);
  }
  return out;
}

/** The files a pack asks for, by running it with an EL.include that only records them. */
function packFiles(rel) {
  const files = [];
  const EL = { include: (list, base) => [].concat(list).forEach((f) => files.push((base ? base.replace(/\/?$/, '/') : '') + f)) };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), { EL, window: { EL } }, { filename: rel });
  return files;
}

// comments may mention EL.include (content/manifest.js does), so look at the code only
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const callsInclude = (src) => /\bEL\.include\s*\(/.test(code(src));
const isPack = (rel) => rel.startsWith('content/') && callsInclude(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

function bundle(rel, files) {
  const parts = files.map((f) => {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\s+$/, '');
    if (callsInclude(src)) throw new Error(f + ' (in ' + rel + ') loads more files; nested packs are not supported');
    if (/^\s*\/\/# sourceMappingURL/m.test(src)) throw new Error(f + ' has a source map comment');
    return '\n// ---- ' + f + '\nrun(' + JSON.stringify(f) + ', function () {\n' + src + '\n});\n';
  });
  return '/* ' + rel + ', built by tools/build-dist.js: ' + files.length + ' files in one. Edit the separate files in the repository, not this one. */\n' +
    '(function () {\n' +
    '  function run(name, fn) {\n' +
    '    try { fn.call(window); } catch (e) {\n' +
    '      console.error(e);\n' +
    '      if (window.EL && window.EL.warn) window.EL.warn(\'Could not run \' + name + \': \' + (e && e.message));\n' +
    '    }\n' +
    '  }\n' +
    parts.join('') +
    '})();\n';
}

fs.rmSync(OUT, { recursive: true, force: true });
const all = TOP_FILES.filter((f) => fs.existsSync(path.join(ROOT, f))).concat(...DIRS.map((d) => walk(d, [])));
const packs = all.filter((f) => f.endsWith('.js') && isPack(f));
const inPack = new Set();
const bundles = {};
for (const p of packs) {
  const files = packFiles(p);
  if (!files.length) throw new Error(p + ' looks like a pack but loads no files');
  files.forEach((f) => {
    if (!fs.existsSync(path.join(ROOT, f))) throw new Error(p + ' lists ' + f + ', which does not exist');
    if (inPack.has(f)) throw new Error(f + ' is listed by two packs');
    inPack.add(f);
  });
  bundles[p] = bundle(p, files);
}
let copied = 0;
for (const f of all) {
  if (inPack.has(f)) continue;
  const dest = path.join(OUT, f);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (bundles[f] != null) fs.writeFileSync(dest, bundles[f]);
  else fs.copyFileSync(path.join(ROOT, f), dest);
  copied++;
}
// the offline list must name the copy's files, not the repository's
execFileSync(process.execPath, [path.join(__dirname, 'gen-sw.js')], { env: Object.assign({}, process.env, { SITE_ROOT: OUT }), stdio: 'inherit' });
console.log('Wrote ' + path.relative(ROOT, OUT) + '/: ' + copied + ' files (' + all.length + ' in the repository; ' + packs.length + ' packs hold ' + inPack.size + ' files).');
