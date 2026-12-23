/* Electronics Online — shared UI pieces: icons, dialogs, toasts, controls, cleanup. */
(function () {
  'use strict';
  const EL = window.EL;
  const { h, esc } = EL.util;

  const P = {
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5"/>',
    flask: '<path d="M9 2h6M10 2v6.5L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8.5V2"/><path d="M7 15h10"/>',
    pencil: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>',
    clipboard: '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9zM9 12h6M9 16h4"/>',
    gate: '<path d="M7 5h5a7 7 0 0 1 0 14H7z"/><path d="M2 9h5M2 15h5M19 12h3"/>',
    wave: '<path d="M2 12h3l1.5-5 3 10 3-10 3 10L17 12h5"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/><path d="M9 9h6v6H9z"/>',
    tools: '<path d="M14 6.5a4 4 0 0 1 5.3-3.8l-2.6 2.6.4 2.6 2.6.4 2.6-2.6A4 4 0 0 1 17.5 10L8 19.5a2.1 2.1 0 0 1-3-3z"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="9.5" y="9.5" width="5" height="5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    check: '<path d="M4 12.5 9.5 18 20 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor"/>',
    step: '<path d="M6 5v14l9-7z" fill="currentColor"/><path d="M18 5v14"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.9.7 1.5 1.6 1.5 2.6V17h4v-.5c0-1 .6-1.9 1.5-2.6A6 6 0 0 0 12 3z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
    wave: '<path d="M2 12c2.5-6 4.5-6 7 0s4.5 6 7 0 3.5-4 6-2"/>',
    square: '<path d="M2 17h4V7h6v10h6V7h4"/>',
    home: '<path d="M3 11 12 3l9 8M5 9.5V21h5v-6h4v6h5V9.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v5M12 17.5v.5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    fire: '<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8a7 7 0 0 0 7 7z"/>',
    arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    board: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 12h19M6 8.5h.01M10 8.5h.01M14 8.5h.01M18 8.5h.01M6 15.5h.01M10 15.5h.01M14 15.5h.01M18 15.5h.01"/>',
    part: '<path d="M1.5 12H6M18 12h4.5"/><rect x="6" y="7.5" width="12" height="9" rx="2.5"/><path d="M9.5 7.5v9M12.5 7.5v9"/>',
    external: '<path d="M14 3h7v7M10 14 21 3M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
  };
  EL.icons = P;   // modules may add icons: EL.icons.name = '<path .../>' (24×24, stroked)
  EL.icon = (name, cls = '') =>
    '<svg class="icon ' + cls + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || P.info) + '</svg>';
  EL.iconEl = (name, cls) => {
    const s = document.createElement('span');
    s.className = 'icon-wrap';
    s.innerHTML = EL.icon(name, cls);
    return s.firstChild;
  };

  const ui = (EL.ui = {});

  /* ---------------------------------------------------------------- toasts */
  ui.toast = function (msg, kind = 'info', ms = 2600) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const t = h('div.toast.toast-' + kind, { role: 'status' });
    t.innerHTML = EL.icon(kind === 'good' ? 'check' : kind === 'bad' ? 'x' : 'info') + '<span>' + esc(msg) + '</span>';
    root.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 300);
    }, ms);
  };

  /* --------------------------------------------------------------- dialogs */
  /**
   * ui.modal({title, body: Node|html, actions:[{label, kind, onClick, close}] , wide})
   * Returns {close}. Escape and backdrop clicks close it.
   */
  ui.modal = function (opts) {
    const root = document.getElementById('modal-root');
    const prev = document.activeElement;
    const back = h('div.modal-back');
    const box = h('div.modal' + (opts.wide ? '.wide' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title || 'Dialog' });
    const close = () => {
      back.remove();
      document.removeEventListener('keydown', onKey);
      if (prev && prev.focus) prev.focus();
      if (opts.onClose) opts.onClose();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    const head = h('div.modal-head', h('h2', opts.title || ''), h('button.icon-btn', { 'aria-label': 'Close', onclick: close, html: EL.icon('x') }));
    const body = h('div.modal-body');
    if (opts.body instanceof Node) body.appendChild(opts.body);
    else body.innerHTML = opts.body || '';
    box.append(head, body);
    if (opts.actions && opts.actions.length) {
      const foot = h('div.modal-foot');
      opts.actions.forEach((a) =>
        foot.appendChild(
          h('button.btn' + String(a.kind || '').split(/\s+/).filter(Boolean).map((k) => '.btn-' + k).join(''), {
            onclick: () => {
              const r = a.onClick ? a.onClick() : undefined;
              if (a.close !== false && r !== false) close();
            },
          }, a.label)
        )
      );
      box.appendChild(foot);
    }
    back.appendChild(box);
    back.addEventListener('mousedown', (e) => {
      if (e.target === back) close();
    });
    root.appendChild(back);
    document.addEventListener('keydown', onKey);
    const f = box.querySelector('input,select,textarea,button.btn-primary') || box.querySelector('button');
    if (f) setTimeout(() => f.focus(), 30);
    return { close, box, body };
  };

  /** In-page replacement for window.confirm (which sandboxed hosts block). */
  ui.confirm = function (title, message, okLabel = 'Confirm', danger = false) {
    return new Promise((resolve) => {
      let done = false;
      ui.modal({
        title,
        body: '<p>' + esc(message) + '</p>',
        onClose: () => !done && resolve(false),
        actions: [
          { label: 'Cancel', onClick: () => { done = true; resolve(false); } },
          { label: okLabel, kind: danger ? 'danger' : 'primary', onClick: () => { done = true; resolve(true); } },
        ],
      });
    });
  };

  /** Copy text; resolves true on success. */
  ui.copy = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
      ui.toast('Copied to clipboard', 'good');
      return true;
    } catch (e) {
      const ta = h('textarea', { style: { position: 'fixed', opacity: 0 } });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (er) { ok = false; }
      ta.remove();
      ui.toast(ok ? 'Copied to clipboard' : 'Copy failed — select the text and copy it manually', ok ? 'good' : 'bad');
      return ok;
    }
  };

  /** Try to download a file; some hosts block downloads, so callers also offer Copy. */
  /* Inside the Claude artifact viewer a page cannot start a download itself;
   * it asks the viewer through the 'downloads' capability instead. The
   * capability answers some time after load (or never, elsewhere), so ask
   * early and again on load, and wait for the answer at the first save. */
  let dlAsk = null;          // promise of the capability, once asked
  let dlCap;                 // its answer: namespace, or null (undefined while waiting)
  function askViewer() {
    if (dlAsk) return dlAsk;
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        dlAsk = Promise.resolve(window.claude.use('downloads')).then((d) => (dlCap = d || null), () => (dlCap = null));
      }
    } catch (e) { /* not in the viewer */ }
    return dlAsk;
  }
  askViewer();
  window.addEventListener('load', askViewer);
  const VIEWER_EXT = /\.(png|jpe?g|gif|webp|svg|txt|json|md|csv|html|pdf|zip)$/i;
  function viewerSave(d, filename, data) {
    d.save({ filename, data }).catch((e) => {
      const code = e && e.code;
      if (code !== 'declined') ui.toast(code === 'host_unavailable' ? 'This app cannot save files. Open the course in a browser to save it.' : 'Could not save the file here. Use Copy instead.', 'bad', 4000);
    });
  }

  /**
   * Offer a file to the learner. data: a string or a Blob. Returns false only
   * when the browser refused outright; in the artifact viewer the learner is
   * asked to confirm, and a refusal shows a toast.
   */
  ui.download = function (filename, data, type = 'application/json') {
    const asked = askViewer();
    if (asked && VIEWER_EXT.test(filename)) {
      if (dlCap) { viewerSave(dlCap, filename, data); return true; }
      if (dlCap === undefined) {
        // still waiting for the viewer: save when it answers, or fall back to a plain download
        asked.then(() => (dlCap ? viewerSave(dlCap, filename, data) : plainDownload(filename, data, type)));
        return true;
      }
    }
    return plainDownload(filename, data, type);
  };
  function plainDownload(filename, data, type) {
    try {
      const blob = data instanceof Blob ? data : new Blob([data], { type });
      const a = h('a', { href: URL.createObjectURL(blob), download: filename });
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1500);
      return true;
    } catch (e) {
      return false;
    }
  };

  ui.exportDialog = function (title, filename, text, note) {
    const ta = h('textarea.code-area', { readonly: true, rows: 14, spellcheck: 'false' });
    ta.value = text;
    const body = h('div', note ? h('p.muted', note) : null, ta);
    ui.modal({
      title,
      body,
      wide: true,
      actions: [
        { label: 'Download file', onClick: () => { ui.download(filename, text, filename.endsWith('.js') ? 'text/javascript' : 'application/json'); return false; } },
        { label: 'Copy', kind: 'primary', onClick: () => { ui.copy(text); return false; } },
      ],
    });
  };

  /** Read a user-chosen file as text. */
  ui.pickFile = function (accept = '.json,.js,.txt') {
    return new Promise((resolve) => {
      const inp = h('input', { type: 'file', accept, style: { display: 'none' } });
      inp.addEventListener('change', () => {
        const f = inp.files && inp.files[0];
        if (!f) return resolve(null);
        const r = new FileReader();
        r.onload = () => resolve({ name: f.name, text: String(r.result) });
        r.onerror = () => resolve(null);
        r.readAsText(f);
        inp.remove();
      });
      document.body.appendChild(inp);
      inp.click();
    });
  };

  /* ------------------------------------------------- per-view cleanup list */
  let cleanups = [];
  ui.onCleanup = (fn) => cleanups.push(fn);
  ui.cleanup = () => {
    const c = cleanups;
    cleanups = [];
    c.forEach((fn) => {
      try { fn(); } catch (e) { console.error(e); }
    });
  };

  /* ---------------------------------------------------- small UI helpers */
  ui.badge = (text, kind = '') => h('span.badge' + (kind ? '.badge-' + kind : ''), text);
  ui.levelBadge = (lvl) => ui.badge(lvl || 'beginner', 'lvl-' + (lvl || 'beginner'));
  ui.progressBar = (pct, label) => {
    const b = h('div.pbar', { role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label || 'Progress' });
    b.appendChild(h('span', { style: { width: Math.round(pct) + '%' } }));
    return b;
  };
  ui.ring = (pct, size = 44, label) => {
    const r = size / 2 - 4;
    const c = 2 * Math.PI * r;
    const w = h('span.ring', { title: label || Math.round(pct) + '%' });
    w.innerHTML =
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ring-bg"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="ring-fg" stroke-dasharray="' + c + '" stroke-dashoffset="' + c * (1 - pct / 100) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' +
      '</svg><b>' + Math.round(pct) + '%</b>';
    return w;
  };

  /** Labeled range slider. opts: {label, min, max, step, value, unit, fmt, onInput} */
  /** Control label; text with $formula$ is rendered as a formula (e.g. '$V_{CE}$'). */
  const ctlLabel = (t) => (/\$/.test(String(t || '')) ? h('span.ctl-label', { html: EL.inline(String(t)) }) : h('span.ctl-label', t));
  ui.ctlLabel = ctlLabel;

  ui.slider = function (opts) {
    const id = EL.util.uid('sl');
    const out = h('output', { for: id });
    const inp = h('input', { type: 'range', id, min: opts.min, max: opts.max, step: opts.step || 'any', value: opts.value });
    const fmt = opts.fmt || ((v) => EL.util.fmt(v, opts.unit || ''));
    const show = () => (out.textContent = fmt(Number(inp.value)));
    inp.addEventListener('input', () => {
      show();
      opts.onInput && opts.onInput(Number(inp.value));
    });
    show();
    const wrap = h('label.ctl.ctl-slider', { for: id }, ctlLabel(opts.label), out, inp);
    wrap.input = inp;
    // what the part editor (js/engines/parts.js) reads to find and move the control behind a part
    wrap.fmt = fmt;
    wrap.labelText = String(opts.label || '');
    wrap.set = (v) => {
      inp.value = v;
      show();
    };
    return wrap;
  };

  /** Select box. opts: {label, options:[[value,label]], value, onChange} */
  ui.select = function (opts) {
    const id = EL.util.uid('sel');
    const sel = h('select', { id });
    opts.options.forEach(([v, l]) => {
      const o = h('option', { value: v }, l);
      if (String(v) === String(opts.value)) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', () => opts.onChange && opts.onChange(sel.value));
    const wrap = h('label.ctl.ctl-select', { for: id }, ctlLabel(opts.label), sel);
    wrap.input = sel;
    wrap.labelText = String(opts.label || '');
    // like slider.set: show a value chosen in code, without calling onChange
    wrap.set = (v) => {
      sel.value = String(v);
    };
    return wrap;
  };

  /** On/off switch. opts: {label, value, onChange} */
  ui.toggle = function (opts) {
    const id = EL.util.uid('tg');
    const inp = h('input', { type: 'checkbox', id, role: 'switch' });
    inp.checked = !!opts.value;
    inp.addEventListener('change', () => opts.onChange && opts.onChange(inp.checked));
    const wrap = h('label.ctl.ctl-toggle', { for: id }, inp, h('span.switch'), ctlLabel(opts.label));
    wrap.input = inp;
    wrap.set = (v) => {
      inp.checked = !!v;
    };
    /** Switch it over as a click would (onChange runs). */
    wrap.flip = () => inp.click();
    return wrap;
  };

  /** Segmented buttons. opts: {label, options:[[v,l]], value, onChange} */
  ui.segmented = function (opts) {
    const wrap = h('div.ctl.ctl-seg', { role: 'group', 'aria-label': opts.label || '' });
    wrap.labelText = String(opts.label || '');
    if (opts.label) wrap.appendChild(ctlLabel(opts.label));
    const row = h('div.seg');
    let value = opts.value;
    const btns = opts.options.map(([v, l]) => {
      const b = typeof l === 'string' && l.includes('$')
        ? h('button', { type: 'button', 'data-value': String(v), 'aria-pressed': String(String(v) === String(value)), html: EL.inline(l) })
        : h('button', { type: 'button', 'data-value': String(v), 'aria-pressed': String(String(v) === String(value)) }, l);
      b.addEventListener('click', () => {
        value = v;
        btns.forEach((x, k) => x.setAttribute('aria-pressed', String(String(opts.options[k][0]) === String(v))));
        opts.onChange && opts.onChange(v);
      });
      row.appendChild(b);
      return b;
    });
    wrap.appendChild(row);
    wrap.set = (v) => {
      value = v;
      btns.forEach((x, k) => x.setAttribute('aria-pressed', String(String(opts.options[k][0]) === String(v))));
    };
    /** Choose an option as a click on its button would (onChange runs). */
    wrap.pick = (v) => {
      const k = opts.options.findIndex((o) => String(o[0]) === String(v));
      if (k >= 0 && !btns[k].disabled) btns[k].click();
    };
    return wrap;
  };

  ui.button = (label, onClick, kind = '', icon) => {
    const cls = String(kind || '').split(/\s+/).filter(Boolean).map((k) => '.btn-' + k).join('');
    const b = h('button.btn' + cls, { type: 'button', onclick: onClick });
    b.innerHTML = (icon ? EL.icon(icon) : '') + '<span>' + esc(label) + '</span>';
    return b;
  };

  /** Simple click sound, only when the sounds setting is on. */
  let actx;
  ui.beep = (good = true) => {
    if (!EL.settings.get('sounds')) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.frequency.value = good ? 880 : 220;
      g.gain.setValueAtTime(0.08, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.18);
      o.connect(g).connect(actx.destination);
      o.start();
      o.stop(actx.currentTime + 0.2);
    } catch (e) { /* audio blocked */ }
  };
})();
