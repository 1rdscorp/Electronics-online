/* Electronics Online — loads every content file listed in content/manifest.js, then starts the app.
 * Plain <script> injection is used (not fetch or ES modules) so the site also works when
 * index.html is opened straight from disk.
 *
 * A content file can pull in more files with EL.include(['a.js','b.js'], 'content/some/folder/').
 */
(function () {
  'use strict';
  const EL = window.EL;
  const queue = (EL.manifest || []).slice();
  let idx = 0;
  const failed = [];
  const bar = document.getElementById('boot-bar');
  const label = document.getElementById('boot-label');

  EL.include = function (files, base) {
    const list = [].concat(files).map((f) => (base ? base.replace(/\/?$/, '/') : '') + f);
    queue.splice(idx + 1, 0, ...list);
  };

  function next() {
    if (bar) bar.style.width = Math.round((idx / Math.max(1, queue.length)) * 100) + '%';
    if (idx >= queue.length) return done();
    const src = queue[idx];
    if (label) label.textContent = 'Loading ' + src.replace(/^content\//, '');
    const s = document.createElement('script');
    s.src = src + (EL.cacheBust ? '?v=' + EL.cacheBust : '');
    s.async = false;
    s.onload = () => {
      idx++;
      next();
    };
    s.onerror = () => {
      failed.push(src);
      EL.warn('Could not load ' + src);
      idx++;
      next();
    };
    document.body.appendChild(s);
  }

  function done() {
    try {
      if (EL.studio && EL.studio.loadCustom) EL.studio.loadCustom();
    } catch (e) {
      console.error('Custom content failed to load', e);
    }
    const boot = document.getElementById('boot');
    if (boot) boot.remove();
    if (failed.length) setTimeout(() => EL.ui.toast(failed.length + ' content file(s) could not be loaded. See the console for details.', 'bad', 5000), 500);
    EL.start();
  }

  next();
})();
