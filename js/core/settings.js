/* Electronics Online — learner settings (the "menu settings" panel reads and writes these). */
(function () {
  'use strict';
  const EL = window.EL;

  const DEFAULTS = {
    theme: 'auto',            // auto | light | dark
    fontScale: 1,             // 0.9 | 1 | 1.1 | 1.25
    lineSpacing: 'normal',    // normal | relaxed
    readableFont: false,      // use a high-legibility font for body text
    motion: 'full',           // full | reduced  (reduced: animations start paused)
    animSpeed: 1,             // 0.25 … 2
    currentFlow: 'conventional', // conventional (+ to −) | electron (− to +)
    notation: 'engineering',  // engineering | scientific | plain
    quizFeedback: 'instant',  // instant | end
    showHints: true,
    testTimer: true,
    shuffleQuestions: true,
    showPlanned: true,        // show "coming in a later stage" topics in the catalogue
    showStudio: true,         // show the Content Studio in the menu
    sidebar: true,            // show the curriculum sidebar on wide screens
    sounds: false,            // short click sounds in labs/quizzes
  };

  const OPTIONS = {
    theme: [['auto', 'Match system'], ['light', 'Light'], ['dark', 'Dark']],
    fontScale: [[0.9, 'Small'], [1, 'Normal'], [1.1, 'Large'], [1.25, 'Extra large']],
    lineSpacing: [['normal', 'Normal'], ['relaxed', 'Relaxed']],
    motion: [['full', 'Play automatically'], ['reduced', 'Start paused (reduced motion)']],
    animSpeed: [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [1.5, '1.5×'], [2, '2×']],
    currentFlow: [['conventional', 'Conventional current (+ → −)'], ['electron', 'Electron flow (− → +)']],
    notation: [['engineering', 'Engineering (4.7 kΩ)'], ['scientific', 'Scientific (4.7 × 10^3)'], ['plain', 'Plain (4700)']],
    quizFeedback: [['instant', 'After each question'], ['end', 'At the end of the quiz']],
  };

  let values = Object.assign({}, DEFAULTS, EL.store.get('settings', {}));
  // A host page (e.g. an embedding viewer) may set data-theme itself; "auto" keeps it.
  const hostTheme = document.documentElement.getAttribute('data-theme');

  function prefersReduced() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  if (!EL.store.get('settings') && prefersReduced()) values.motion = 'reduced';

  EL.settings = {
    DEFAULTS,
    OPTIONS,
    get(k) {
      return k in values ? values[k] : DEFAULTS[k];
    },
    all() {
      return Object.assign({}, values);
    },
    set(k, v) {
      if (typeof k === 'object') Object.assign(values, k);
      else values[k] = v;
      EL.store.set('settings', values);
      EL.settings.apply();
      EL.emit('settings', values);
    },
    reset() {
      values = Object.assign({}, DEFAULTS);
      EL.store.set('settings', values);
      EL.settings.apply();
      EL.emit('settings', values);
    },
    /** Push settings into the document (theme, font size, spacing). */
    apply() {
      const root = document.documentElement;
      const t = values.theme;
      if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
      else if (hostTheme) root.setAttribute('data-theme', hostTheme);
      else root.removeAttribute('data-theme');
      root.dataset.elTheme = t;
      root.style.setProperty('--font-scale', values.fontScale);
      root.classList.toggle('relaxed', values.lineSpacing === 'relaxed');
      root.classList.toggle('readable', !!values.readableFont);
      root.classList.toggle('no-sidebar', !values.sidebar);
      root.classList.toggle('hide-studio', !values.showStudio);
    },
    /** True when the page is currently rendered dark. */
    isDark() {
      const a = document.documentElement.getAttribute('data-theme');
      if (a === 'dark') return true;
      if (a === 'light') return false;
      try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; }
    },
  };
  EL.settings.apply();
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => EL.emit('theme'));
  } catch (e) { /* old browsers */ }
  new MutationObserver(() => EL.emit('theme')).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
