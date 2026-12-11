/* Electronics Online — offline install: service worker registration and status (Stage 6).
 *
 * When the course is served over http(s), this registers sw.js after the page has loaded, so the
 * browser saves a copy of the whole course for offline use, and it adds an "Offline and install"
 * section to Settings (the page and the gear drawer). Where service workers are not available
 * (file://, the Claude artifact viewer, private windows, old browsers) nothing is registered and
 * the section says why in one line: this file never throws and never shows a button that cannot work.
 *
 * Talks to sw.js with postMessage:
 *   from the worker  {eo:'progress', done, total}  {eo:'activated', files}  {eo:'failed'}
 *   to the worker    {eo:'skip-waiting'}  {eo:'info'} (answered on the MessageChannel port)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const { h } = EL.util;

  const TEXT = {
    checking: 'Checking…',
    'no-address': 'Offline use needs the course to be opened from its web address. It is not available when the file is opened directly or inside the Claude viewer.',
    insecure: 'Offline use needs a secure web address (one that starts with https), or localhost.',
    unsupported: 'This browser does not support offline use.',
    refused: 'This browser did not allow the course to be saved for offline use. Private windows often block it.',
    off: 'Offline use is off in this browser.',
    installing: 'Saving the course for offline use',
    ready: 'Ready to use offline',
    update: 'An update is ready',
    failed: 'Saving for offline use did not finish. It will try again the next time you open the course.',
  };

  const state = {
    mode: 'checking',
    done: 0,          // install progress, from the worker
    total: 0,
    files: 0,         // files in the saved copy, and their size
    bytes: 0,
    updating: false,  // a new version is being saved while the current one works
    prompt: null,     // the browser's install prompt (beforeinstallprompt), kept until used
    installed: false, // installed during this visit
  };
  let reg = null;
  let reloadWanted = false;
  const tracked = typeof WeakSet === 'function' ? new WeakSet() : null;

  const httpish = /^https?:$/.test(location.protocol);
  const scope = () => (reg && reg.scope) || new URL('./', location.href).href;
  const cachePrefix = () => 'electronics-online|' + scope() + '|';   // must match PREFIX in sw.js
  const framed = () => {
    try { return window.self !== window.top; } catch (e) { return true; }
  };
  const standalone = () => {
    try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; }
  };
  const isIOS = () => {
    try { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (e) { return false; }
  };
  const isOff = () => !!(EL.store.get('offline', {}) || {}).off;

  function setMode(m) {
    state.mode = m;
    render();
  }

  /* ----------------------------------------------------- service worker */

  function sw() {
    return navigator.serviceWorker;   // throws in a sandboxed frame without same-origin access
  }

  let listening = false;
  function listen() {
    if (listening) return;
    listening = true;
    const c = sw();
    c.addEventListener('message', onMessage);
    c.addEventListener('controllerchange', () => {
      if (reloadWanted) location.reload();
      else refresh();
    });
    if (typeof c.startMessages === 'function') c.startMessages();
  }

  function register() {
    try {
      listen();
      setMode('checking');
      Promise.resolve(sw().register('sw.js')).then(watch, refusedWith);
    } catch (e) {
      refusedWith(e);
    }
  }

  function refusedWith() {
    // Inside the Claude viewer (a sandboxed frame) registration is refused: the status says so.
    setMode(framed() || window.origin === 'null' ? 'no-address' : 'refused');
  }

  function watch(r) {
    reg = r;
    try {
      r.addEventListener('updatefound', () => {
        track(r.installing);
        refresh();
      });
      track(r.installing);
      track(r.waiting);
      refresh();
      askInfo();
    } catch (e) {
      refusedWith(e);
    }
  }

  function track(w) {
    if (!w || (tracked && tracked.has(w))) return;
    if (tracked) tracked.add(w);
    w.addEventListener('statechange', () => {
      if (w.state === 'activated') askInfo();
      refresh();
    });
  }

  /** Work out the status from the registration. */
  function refresh() {
    if (!reg || isOff()) return render();
    try {
      state.updating = false;
      if (reg.waiting && (reg.active || sw().controller)) state.mode = 'update';
      else if (reg.installing && reg.active) {
        state.mode = 'ready';
        state.updating = true;
      } else if (reg.installing || reg.waiting) state.mode = 'installing';
      else if (reg.active) state.mode = 'ready';
      else if (state.mode === 'installing') state.mode = 'failed';
    } catch (e) { /* keep the last status */ }
    render();
  }

  function onMessage(e) {
    const d = e.data || {};
    if (!d.eo) return;
    if (d.eo === 'progress') {
      state.done = d.done || 0;
      state.total = d.total || 0;
      if (state.mode === 'checking' || state.mode === 'failed') state.mode = 'installing';
      render();
    } else if (d.eo === 'activated') {
      if (d.files) state.files = d.files;
      if (d.bytes) state.bytes = d.bytes;
      refresh();
    } else if (d.eo === 'failed') {
      setTimeout(refresh, 50);
    }
  }

  function askInfo() {
    try {
      const w = reg && reg.active;
      if (!w || typeof MessageChannel !== 'function') return;
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) => {
        const d = e.data || {};
        if (d.files) state.files = d.files;
        if (d.bytes) state.bytes = d.bytes;
        render();
      };
      w.postMessage({ eo: 'info' }, [ch.port2]);
    } catch (e) { /* no answer: the count is just not shown */ }
  }

  function applyUpdate() {
    const w = reg && reg.waiting;
    if (!w) return location.reload();
    reloadWanted = true;
    try { w.postMessage({ eo: 'skip-waiting' }); } catch (e) { location.reload(); }
    setTimeout(() => location.reload(), 4000);   // in case the switch-over message never comes
  }

  async function removeCopy() {
    const ok = await EL.ui.confirm('Remove the offline copy?', 'The saved copy of the course is deleted from this browser, and it is not saved again until you turn offline use back on. Your progress and settings stay as they are.', 'Remove', true);
    if (!ok) return;
    const prefix = cachePrefix();
    const sc = scope();
    EL.store.set('offline', { off: true });
    try {
      const regs = await sw().getRegistrations();
      await Promise.all(regs.filter((r) => r === reg || r.scope === sc).map((r) => r.unregister()));
    } catch (e) { /* nothing registered */ }
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith(prefix)).map((k) => caches.delete(k)));
    } catch (e) { /* no caches */ }
    reg = null;
    state.files = 0;
    state.bytes = 0;
    setMode('off');
    EL.ui.toast('The offline copy is removed.', 'good');
  }

  function turnOn() {
    EL.store.set('offline', { off: false });
    state.done = 0;
    state.total = 0;
    register();
  }

  async function installApp() {
    const ev = state.prompt;
    state.prompt = null;
    render();
    if (!ev) return;
    try {
      await ev.prompt();
      const choice = await ev.userChoice;
      if (choice && choice.outcome === 'accepted') state.installed = true;
    } catch (e) { /* the browser declined to show it */ }
    render();
  }

  /* --------------------------------------------------------- start-up */

  function start() {
    if (!httpish) return setMode('no-address');
    if (window.origin === 'null') return setMode('no-address');   // sandboxed frame
    let has = false;
    try { has = 'serviceWorker' in navigator && !!sw(); } catch (e) { return setMode('no-address'); }
    if (!has) return setMode(framed() ? 'no-address' : window.isSecureContext === false ? 'insecure' : 'unsupported');
    if (isOff()) return setMode('off');
    // Register after the page has loaded, so the first visit is not slowed down.
    if (document.readyState === 'complete') setTimeout(register, 0);
    else window.addEventListener('load', () => setTimeout(register, 0), { once: true });
  }

  try {
    window.addEventListener('beforeinstallprompt', (e) => {
      state.prompt = e;
      render();
    });
    window.addEventListener('appinstalled', () => {
      state.prompt = null;
      state.installed = true;
      render();
    });
  } catch (e) { /* not supported */ }

  // A short note when the connection drops or comes back (once per change).
  let online = navigator.onLine !== false;
  function onNet() {
    const now = navigator.onLine !== false;
    if (now === online) return;
    online = now;
    if (!httpish || state.mode === 'no-address') return;
    const saved = state.mode === 'ready' || state.mode === 'update';
    if (!now) EL.ui.toast(saved ? 'You are offline. Saved pages still work.' : 'You are offline. Keep this tab open: reloading needs a connection.', 'info', 4000);
    else EL.ui.toast('You are back online.', 'good');
    if (now && reg) {
      try { Promise.resolve(reg.update()).catch(() => {}); } catch (e) { /* ignore */ }
    }
  }
  window.addEventListener('offline', onNet);
  window.addEventListener('online', onNet);

  /* ---------------------------------------------------- settings section */

  EL.icons.offlineUpdate = EL.icons.offlineUpdate || '<circle cx="12" cy="12" r="9"/><path d="M12 16.5v-9M8 11l4-4 4 4"/>';
  const ICON = { ready: 'check', update: 'offlineUpdate', installing: 'download', checking: 'clock', failed: 'warn', refused: 'info', off: 'info' };
  const TONE = { ready: 'good', update: 'accent', installing: 'accent', failed: 'warn' };

  /** Builds the section's elements once; fill() updates them, so focus is never lost. */
  function build() {
    const box = h('div.off-box');
    const icon = h('span.off-icon');
    const label = h('span.off-label', { role: 'status' });
    const count = h('span.off-count');
    const status = h('p.off-status', icon, h('span', label, count));
    const bar = h('div.pbar.off-bar', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Saved for offline use' }, h('span'));
    const detail = h('p.off-detail');
    const actions = h('div.btn-row.off-actions');
    const b = {
      reload: EL.ui.button('Reload', applyUpdate, 'primary small', 'reset'),
      install: EL.ui.button('Install as an app', installApp, 'small', 'download'),
      on: EL.ui.button('Save the course for offline use', turnOn, 'small', 'download'),
      remove: EL.ui.button('Remove the offline copy', removeCopy, 'danger small', 'trash'),
    };
    actions.append(b.reload, b.install, b.on, b.remove);
    const note = h('p.off-note');
    box.append(status, bar, detail, actions, note);
    box._off = { icon, label, count, status, bar, detail, b, note, iconName: '' };
    fill(box);
    return box;
  }

  function fill(box) {
    const p = box._off;
    if (!p) return;
    const m = state.mode;
    const iconName = ICON[m] || 'info';
    if (p.iconName !== iconName) {
      p.icon.innerHTML = EL.icon(iconName);
      p.iconName = iconName;
    }
    p.status.className = 'off-status' + (TONE[m] ? ' off-' + TONE[m] : '');
    if (p.label.textContent !== TEXT[m]) p.label.textContent = TEXT[m] || '';
    let count = '';
    if (m === 'installing') count = state.total ? ': ' + state.done + ' of ' + state.total + ' files' : '…';
    p.count.textContent = count;

    const showBar = m === 'installing' || state.updating;
    p.bar.hidden = !showBar;
    if (showBar) {
      const pct = state.total ? Math.round((state.done / state.total) * 100) : 0;
      p.bar.firstChild.style.width = pct + '%';
      p.bar.setAttribute('aria-valuenow', pct);
    }

    let detail = '';
    if (m === 'ready') {
      detail = state.updating
        ? 'Saving an update' + (state.total ? ': ' + state.done + ' of ' + state.total + ' files.' : '.')
        : (state.files ? 'All ' + state.files + ' files' + (state.bytes ? ' (' + (state.bytes / 1e6).toFixed(1) + ' MB)' : '') + ' are saved in this browser. ' : '') + 'Pages you open while online keep the copy up to date.';
    } else if (m === 'update') detail = 'Reload to start using it. Your progress is kept.';
    else if (m === 'installing') detail = 'You can keep learning while this runs.';
    else if (m === 'off') detail = 'Turn it back on to save a copy of the course in this browser.';
    p.detail.textContent = detail;
    p.detail.hidden = !detail;

    const canRemove = m === 'ready' || m === 'update' || m === 'installing' || m === 'failed';
    p.b.reload.hidden = m !== 'update';
    p.b.on.hidden = m !== 'off';
    p.b.remove.hidden = !canRemove;
    const inApp = standalone();
    p.b.install.hidden = !(state.prompt && !inApp && !state.installed);

    let note = '';
    if (inApp) note = 'Installed: you are using the app.';
    else if (state.installed) note = 'Installed. Open it from your home screen or app list.';
    else if (httpish && !framed() && isIOS() && !state.prompt) note = 'On iPhone or iPad: tap Share, then Add to Home Screen.';
    p.note.textContent = note;
    p.note.hidden = !note;
    box.querySelector('.off-actions').hidden = p.b.reload.hidden && p.b.on.hidden && p.b.remove.hidden && p.b.install.hidden;
  }

  /** Update every copy of the section on screen (Settings page and gear drawer). */
  function render() {
    try { document.querySelectorAll('.off-box').forEach(fill); } catch (e) { /* not on screen */ }
  }

  EL.ext.add('prefs', (form, { sec }) => sec('Offline and install', build()));

  EL.offline = {
    state: () => Object.assign({}, state, { prompt: !!state.prompt }),
    registration: () => reg,
  };

  try { start(); } catch (e) { state.mode = 'refused'; }
})();
