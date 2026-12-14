/* Electronics Online — learner settings (the "menu settings" panel reads and writes these). */
(function () {
  'use strict';
  const EL = window.EL;

  const DEFAULTS = {
    theme: 'auto',            // auto | light | dark | sepia
    fontScale: 1,             // 0.9 | 1 | 1.1 | 1.25
    lineSpacing: 'normal',    // normal | relaxed
    readableFont: false,      // use a high-legibility font for body text
    motion: 'full',           // full | reduced  (reduced: animations start paused)
    animSpeed: 1,             // 0.25 … 2
    currentFlow: 'conventional', // conventional (+ to −) | electron (− to +)
    notation: 'engineering',  // engineering | scientific | plain
    parts: 'schematic',       // schematic | real: how circuit diagrams draw their parts
    quizFeedback: 'instant',  // instant | end
    showHints: true,
    testTimer: true,
    shuffleQuestions: true,
    showPlanned: true,        // show "coming in a later stage" topics in the catalogue
    showStudio: true,         // show the Content Studio in the menu
    sidebar: true,            // show the curriculum sidebar on wide screens
    pageWidth: 'auto',        // auto (grow to fit big screens) | reading (one reading column) | full (all the width)
    sounds: false,            // short click sounds in labs/quizzes
    calculator: 'both',       // both | ms | ex | off: whose keystrokes questions show (Casio fx-115MS, fx-991EX)
  };

  const OPTIONS = {
    theme: [['auto', 'Match system'], ['light', 'Light'], ['dark', 'Dark'], ['sepia', 'Sepia']],
    fontScale: [[0.9, 'Small'], [1, 'Normal'], [1.1, 'Large'], [1.25, 'Extra large']],
    lineSpacing: [['normal', 'Normal'], ['relaxed', 'Relaxed']],
    motion: [['full', 'Play automatically'], ['reduced', 'Start paused (reduced motion)']],
    animSpeed: [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [1.5, '1.5×'], [2, '2×']],
    currentFlow: [['conventional', 'Conventional current (+ → −)'], ['electron', 'Electron flow (− → +)']],
    notation: [['engineering', 'Engineering (4.7 kΩ)'], ['scientific', 'Scientific (4.7 × 10³)'], ['plain', 'Plain (4700)']],
    parts: [['schematic', 'Schematic symbols'], ['real', 'Real components']],
    quizFeedback: [['instant', 'After each question'], ['end', 'At the end of the quiz']],
    pageWidth: [['auto', 'Fit my screen'], ['reading', 'Reading column'], ['full', 'Full width']],
    calculator: [['both', 'Both'], ['ms', 'fx-115MS'], ['ex', 'fx-991EX'], ['off', 'Off']],
  };

  /* Keys that belong to this screen, not to the learner: they never travel to another device
   * (sync, transfer codes, backup files). motion is here because its starting value comes from
   * this device's own "reduce motion" system setting; readableFont travels, because it is a
   * reading need of the person. Modules may push their own device-only keys. */
  const DEVICE = ['theme', 'fontScale', 'lineSpacing', 'sidebar', 'pageWidth', 'motion'];

  let values = Object.assign({}, DEFAULTS, EL.store.get('settings', {}));
  /* When each key was last changed here (ms), EL.store('settingsAt'): the newer change wins when
   * settings from another device are merged in. Keys saved before this existed have no time. */
  let times = EL.store.get('settingsAt', {});
  if (!times || typeof times !== 'object' || Array.isArray(times)) times = {};
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  function stamp(k, v) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return false;
    if (k in values && same(values[k], v)) return false;
    times[k] = Date.now();
    return true;
  }
  function saveTimes() {
    EL.store.set('settingsAt', times);
  }
  // A host page (e.g. an embedding viewer) may set data-theme itself; "auto" keeps it.
  const hostTheme = document.documentElement.getAttribute('data-theme');

  function prefersReduced() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  if (!EL.store.get('settings') && prefersReduced()) values.motion = 'reduced';

  EL.settings = {
    DEFAULTS,
    OPTIONS,
    DEVICE,
    get(k) {
      return k in values ? values[k] : DEFAULTS[k];
    },
    all() {
      return Object.assign({}, values);
    },
    set(k, v) {
      let stamped = false;
      if (typeof k === 'object') {
        Object.keys(k || {}).forEach((key) => { if (stamp(key, k[key])) { values[key] = k[key]; stamped = true; } });
      } else if (stamp(k, v)) {
        values[k] = v;
        stamped = true;
      }
      if (stamped) saveTimes();
      EL.store.set('settings', values);
      EL.settings.apply();
      EL.emit('settings', values);
    },
    reset() {
      const next = Object.assign({}, DEFAULTS);
      Object.keys(Object.assign({}, values, next)).forEach((key) => {
        if (!same(values[key], next[key])) times[key] = Date.now();
      });
      values = next;
      saveTimes();
      EL.store.set('settings', values);
      EL.settings.apply();
      EL.emit('settings', values);
    },
    /** When each key was last changed here: {key: ms}. Keys never changed since this was added are missing. */
    times() {
      return Object.assign({}, times);
    },
    /** True for keys that stay on this device (never synced or transferred). */
    isDeviceKey: (k) => DEVICE.indexOf(k) >= 0,
    /**
     * Take merged settings in (from js/core/sync.js): vals and their change times, for the keys that
     * travel. Device-only keys are ignored. Saves, applies and emits 'settings' if anything changed.
     */
    take(vals, ts) {
      let changed = false;
      let timed = false;
      Object.keys(vals || {}).forEach((key) => {
        if (DEVICE.indexOf(key) >= 0 || key === '__proto__' || key === 'constructor' || key === 'prototype') return;
        const t = Number(ts && ts[key]) || 0;
        if (!same(values[key], vals[key])) { values[key] = vals[key]; changed = true; }
        if (t && times[key] !== t) { times[key] = t; timed = true; }
      });
      if (timed || changed) saveTimes();
      if (!changed) return false;
      EL.store.set('settings', values);
      EL.settings.apply();
      EL.emit('settings', values);
      return true;
    },
    /** Push settings into the document (theme, font size, spacing). */
    apply() {
      const root = document.documentElement;
      const t = values.theme;
      if (t === 'light' || t === 'dark' || t === 'sepia') root.setAttribute('data-theme', t);
      else if (hostTheme) root.setAttribute('data-theme', hostTheme);
      else root.removeAttribute('data-theme');
      root.dataset.elTheme = t;
      root.style.setProperty('--font-scale', values.fontScale);
      root.classList.toggle('relaxed', values.lineSpacing === 'relaxed');
      root.classList.toggle('readable', !!values.readableFont);
      root.classList.toggle('no-sidebar', !values.sidebar);
      root.classList.toggle('w-reading', values.pageWidth === 'reading');
      root.classList.toggle('w-full', values.pageWidth === 'full');
      root.classList.toggle('hide-studio', !values.showStudio);
    },
    /** True when the page is currently rendered dark. */
    isDark() {
      const a = document.documentElement.getAttribute('data-theme');
      if (a === 'dark') return true;
      if (a === 'light' || a === 'sepia') return false;
      try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; }
    },
  };
  EL.settings.apply();
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => EL.emit('theme'));
  } catch (e) { /* old browsers */ }
  new MutationObserver(() => EL.emit('theme')).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
