/* Electronics Online — transfer codes: move progress to another device (Stage 6).
 *
 * A transfer code is a sync snapshot (EL.sync.snapshot) as text:
 *   EO1-<data>-<crc>    data = stable JSON, deflate-raw (CompressionStream), base64url
 *   EO1P-<data>-<crc>   the same without compression, for browsers without CompressionStream
 *   crc = CRC-32 of <data>, 8 hex digits
 * Reading a code ignores spaces, line breaks and any text around it, so a code pasted from a chat
 * app works. The number after EO is the format version: a higher one is "from a newer version".
 * Entering a code merges it into this browser (EL.sync.mergeIn): nothing here is lost.
 *
 * It appears in Settings and on My progress ("Move progress to another device"), and as the page
 * #transfer-<code>, which a QR code links to when the course is served from a web address.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h } = U;

  const VERSION = 1;
  const MAX_QR_VERSION = 30; // larger QR codes are too dense for a phone camera to read off a screen

  EL.icons.qr = EL.icons.qr || '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>';
  EL.icons.share = EL.icons.share || '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>';
  EL.icons.move = EL.icons.move || '<rect x="3" y="5" width="11" height="8" rx="1.5"/><rect x="15" y="9" width="6" height="10" rx="1.2"/><path d="M6 17h6M9 13v4"/>';

  /* ------------------------------------------------------------- encoding */
  const CRC = (() => {
    const tb = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      tb[n] = c >>> 0;
    }
    return tb;
  })();
  function crc32(str) {
    let c = 0xffffffff;
    for (let i = 0; i < str.length; i++) c = CRC[(c ^ str.charCodeAt(i)) & 0xff] ^ (c >>> 8);
    return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
  }
  function b64url(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64url(str) {
    let s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function pipe(bytes, stream) {
    const s = new Blob([bytes]).stream().pipeThrough(stream);
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  const canZip = () => typeof CompressionStream === 'function';
  const canUnzip = () => typeof DecompressionStream === 'function';

  /** A snapshot as a transfer code. opts.plain: never compress (tests). */
  async function encode(snap, opts) {
    const bytes = new TextEncoder().encode(EL.sync.stable(snap));
    let tag = 'EO' + VERSION + 'P';
    let payload = bytes;
    if (!(opts && opts.plain) && canZip()) {
      try {
        payload = await pipe(bytes, new CompressionStream('deflate-raw'));
        tag = 'EO' + VERSION;
      } catch (e) {
        payload = bytes;
      }
    }
    const data = b64url(payload);
    return tag + '-' + data + '-' + crc32(data);
  }

  /**
   * Find a code in pasted text: {ver, plain, data}, or {error}: 'empty', 'none' (no code),
   * 'newer' (a later format) or 'corrupt' (the checksum does not match).
   */
  function locate(text) {
    const s = String(text == null ? '' : text).replace(/[\s­​-‍⁠﻿]+/g, '');
    if (!s) return { error: 'empty' };
    const re = /EO(\d{1,4})([A-Z]?)-/g;
    let m;
    let found = null;
    while ((m = re.exec(s))) {
      const ver = Number(m[1]);
      if (ver < 1) continue;
      if (ver > VERSION || (m[2] && m[2] !== 'P')) {
        if (!found) found = { error: 'newer' };
        continue;
      }
      const tail = /^[A-Za-z0-9_-]*/.exec(s.slice(m.index + m[0].length))[0];
      // the data ends at a '-' followed by its 8-digit checksum; try each '-' (the checksum decides)
      for (let i = tail.indexOf('-'); i > 0; i = tail.indexOf('-', i + 1)) {
        const crc = tail.slice(i + 1, i + 9).toLowerCase();
        if (!/^[0-9a-f]{8}$/.test(crc)) continue;
        const data = tail.slice(0, i);
        if (crc32(data) === crc) return { ver, plain: m[2] === 'P', data };
      }
      found = { error: 'corrupt' };
    }
    return found || { error: 'none' };
  }

  const MESSAGES = {
    none: 'This doesn’t look like a transfer code. A code starts with EO1- and is made on the other device under “Make a transfer code”.',
    corrupt: 'This code is damaged: part of it is missing or was changed. Copy the whole code again on the other device.',
    newer: 'This code comes from a newer version of the course. Reload this page to update the course, then try again.',
    browser: 'This browser is too old to read this code. Try it in an up-to-date browser.',
  };
  const fail = (error) => ({ error, message: MESSAGES[error] || MESSAGES.none });

  /** Read a code: {snap, summary}, or {error, message}. */
  async function decode(text) {
    const loc = locate(text);
    if (loc.error) return fail(loc.error);
    let bytes;
    try { bytes = unb64url(loc.data); } catch (e) { return fail('corrupt'); }
    if (!loc.plain) {
      if (!canUnzip()) return fail('browser');
      try { bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); } catch (e) { return fail('corrupt'); }
    }
    let snap;
    try { snap = JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { return fail('corrupt'); }
    if (!snap || typeof snap !== 'object' || Array.isArray(snap) || snap.app !== 'electronics-online' || snap.kind !== 'snapshot') return fail('none');
    if (Number(snap.v) > 1) return fail('newer');
    return { snap, summary: EL.sync.summary(snap) };
  }

  /* --------------------------------------------------------------- helpers */
  const fmtSize = (n) => (n < 1000 ? n + ' bytes' : (n / 1000).toFixed(n < 10000 ? 1 : 0) + ' kB');
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const inViewer = () => {
    try { return !!(window.claude && typeof window.claude.use === 'function'); } catch (e) { return true; }
  };
  /** The #transfer- link for a code, or null where a link would not open the course (file://, the viewer). */
  function linkFor(code) {
    try {
      if (!/^https?:$/.test(location.protocol) || inViewer() || window.origin === 'null') return null;
      return location.origin + location.pathname + '#transfer-' + code;
    } catch (e) {
      return null;
    }
  }
  function qrFits(text) {
    try {
      if (!EL.qr.fits(text, 'L')) return false;
      if (typeof EL.qr.encode === 'function') {
        const e = EL.qr.encode(text, { ecc: 'L' });
        return !!e && e.version <= MAX_QR_VERSION;
      }
      return true;
    } catch (e) {
      return false;
    }
  }
  const studioItems = () => {
    const s = EL.studio && EL.studio.data ? EL.studio.data() : null;
    return s ? ['lessons', 'exercises', 'tests'].reduce((n, k) => n + Object.keys(s[k] || {}).length, 0) : 0;
  };
  const testAttempts = () => {
    const tests = EL.progress.data().tests || {};
    return Object.keys(tests).reduce((n, k) => n + (tests[k] || []).length, 0);
  };

  /* --------------------------------------------------------- make a code */
  function makeDialog() {
    let withStudio = false;
    let lean = false;
    let code = '';
    let seq = 0;
    const nStudio = studioItems();
    const opts = h('div.tr-opts');
    if (nStudio) opts.appendChild(EL.ui.toggle({ label: 'Include my Content Studio lessons (' + nStudio + ' item' + (nStudio === 1 ? '' : 's') + ')', value: false, onChange: (v) => { withStudio = v; refresh(); } }));
    const box = h('textarea.tr-code', { readonly: true, rows: 4, spellcheck: 'false', 'aria-label': 'Transfer code' });
    box.addEventListener('focus', () => box.select());
    const size = h('p.tr-size');
    const btns = h('div.btn-row.tr-btns', EL.ui.button('Copy', () => code && EL.ui.copy(code), 'primary', 'copy'));
    if (typeof navigator.share === 'function') {
      btns.appendChild(EL.ui.button('Share', async () => {
        if (!code) return;
        const link = linkFor(code);
        try {
          await navigator.share(link ? { title: 'Electronics Online progress', text: 'My Electronics Online progress', url: link } : { title: 'Electronics Online progress', text: code });
        } catch (e) {
          if (!e || e.name !== 'AbortError') EL.ui.toast('Sharing isn’t available here. Use Copy instead.', 'bad', 3500);
        }
      }, '', 'share'));
    }
    const qr = h('div.tr-qr-wrap');
    const lean0 = h('p.tr-lean', { hidden: true }, 'Test history is left out: the code keeps only your best passing attempt of each test.');
    const body = h('div.tr-make',
      h('p', 'Copy this code, or scan the QR code, on your other device. It adds this progress to what that device already has.'),
      opts, box, size, btns, lean0, qr,
      h('p.tr-warn', h('span.tr-warn-ic', { html: EL.icon('info') }), h('span', 'Anyone with this code can see your progress and the name on your certificates.')),
      h('p.tr-how', 'On the other device: open the course, then Settings → Move progress to another device → Enter a transfer code.'));

    /* Size the QR so every module is a whole number of screen pixels: an evenly drawn grid scans best. */
    let watch = null;
    function fitQr() {
      const img = qr.querySelector('.tr-qr-img');
      const svg = img && img.querySelector('svg');
      if (!svg) return;
      try {
        const n = svg.viewBox && svg.viewBox.baseVal ? svg.viewBox.baseVal.width : 0;
        const room = Math.min(300, qr.clientWidth) - 2; // 1 px border each side
        const dpr = window.devicePixelRatio || 1;
        const per = n > 0 && room > 0 ? Math.floor((room * dpr) / n) : 0;
        if (per < 2) {
          img.style.width = '';
          return;
        }
        img.style.width = (per * n) / dpr + 2 + 'px';
      } catch (e) { /* keep the CSS size */ }
    }
    function drawQr() {
      qr.innerHTML = '';
      if (!EL.qr || typeof EL.qr.svg !== 'function' || !code) return; // no QR generator: copy only
      const link = linkFor(code);
      const text = [link, code].filter(Boolean).find(qrFits);
      if (text) {
        let svg = null;
        const o = { ecc: 'L', margin: 4, dark: '#000', light: '#fff', title: 'QR code of the transfer code' };
        try {
          // some web-based scanners misread version 23 (a wrong table in a common decoder): use 24
          if (EL.qr.encode && EL.qr.encode(text, { ecc: 'L' }).version === 23) o.minVersion = 24;
          svg = EL.qr.svg(text, o);
        } catch (e) { svg = null; }
        if (!svg) return;
        qr.appendChild(h('figure.tr-qr', h('div.tr-qr-img', { html: svg }),
          h('figcaption', text === link ? 'Scan with the other device’s camera to open the course there and add this progress.' : 'Scan with the other device’s camera, copy the text it shows, and paste it under “Enter a transfer code”.')));
        fitQr();
        if (!watch && typeof ResizeObserver === 'function') {
          watch = new ResizeObserver(() => (qr.isConnected ? fitQr() : watch.disconnect()));
          watch.observe(qr);
        }
        return;
      }
      const msg = h('div.tr-noqr', h('p', 'This code is too long for a QR code. Copy it instead.'));
      if (!lean && testAttempts() > EL.sync.summary(EL.sync.snapshot({ studio: false, tests: 'best' })).attempts) {
        msg.appendChild(EL.ui.button('Leave out test history', () => { lean = true; refresh(); }, 'small', 'clipboard'));
      }
      qr.appendChild(msg);
    }

    async function refresh() {
      const n = ++seq;
      box.value = 'Making the code…';
      const snap = EL.sync.snapshot({ studio: withStudio, tests: lean ? 'best' : undefined, answers: false });
      let c;
      try { c = await encode(snap); } catch (e) {
        console.error(e);
        box.value = '';
        size.textContent = 'The code could not be made in this browser.';
        return;
      }
      if (n !== seq) return;
      code = c;
      box.value = c;
      const what = EL.sync.describe(EL.sync.summary(snap));
      size.textContent = fmtSize(c.length) + ' · ' + (what ? cap(what) : 'No progress yet');
      lean0.hidden = !lean;
      drawQr();
    }

    EL.ui.modal({ title: 'Make a transfer code', body, wide: true });
    refresh();
  }

  /* -------------------------------------------------------- enter a code */
  /** Preview of a decoded code with an "Add to this device" button. done(result) runs after adding. */
  function previewBox(r, done) {
    const s = r.summary;
    const what = EL.sync.describe(s);
    const add = EL.ui.button('Add to this device', () => {
      let res = null;
      try { res = EL.sync.mergeIn(r.snap, { from: 'code' }); } catch (e) {
        EL.ui.toast('This code could not be added: ' + e.message, 'bad', 4500);
        return;
      }
      EL.ui.toast(res.news.length ? 'Progress added to this device' : 'Nothing new: this device already had all of it', 'good', 3200);
      if (done) done(res);
    }, 'primary', 'download');
    return h('div.tr-preview',
      h('div.tr-preview-head', h('span.tr-preview-ic', { html: EL.icon('check') }), h('b', 'Progress from your other device')),
      h('p.tr-preview-sum', (what ? cap(what) : 'No progress yet') + (s.at ? ', made on ' + EL.sync.fmtDay(s.at) : '') + '.'),
      h('p.tr-preview-note', 'It is added to what is in this browser. Nothing here is removed.'),
      h('div.btn-row', add));
  }
  const errorBox = (msg) => h('p.tr-error', { role: 'alert' }, h('span.tr-error-ic', { html: EL.icon('warn') }), h('span', msg));

  /** A text box that checks a code as it is pasted or typed, and shows the preview or what is wrong. */
  function entry(done, initial) {
    const ta = h('textarea.tr-input', { rows: 4, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', placeholder: 'Paste the code here', 'aria-label': 'Transfer code' });
    const out = h('div.tr-result', { 'aria-live': 'polite' });
    let seq = 0;
    async function check() {
      const n = ++seq;
      const r = await decode(ta.value);
      if (n !== seq) return;
      out.innerHTML = '';
      if (r.error) {
        if (r.error !== 'empty') out.appendChild(errorBox(r.message));
        return;
      }
      out.appendChild(previewBox(r, done));
    }
    ta.addEventListener('input', U.debounce(check, 250));
    ta.addEventListener('paste', () => setTimeout(check, 0));
    if (initial) {
      ta.value = initial;
      check();
    }
    const wrap = h('div.tr-enter', h('p', 'Paste the code from your other device. Spaces, line breaks and other text around it don’t matter.'), ta, out);
    wrap.check = check;
    wrap.input = ta;
    return wrap;
  }

  function enterDialog() {
    let m = null;
    const body = entry(() => m && m.close());
    m = EL.ui.modal({ title: 'Enter a transfer code', body, wide: true });
  }

  /* -------------------------------------------------------- the sections */
  function section() {
    return h('div.tr-box',
      h('p.tr-lead', 'Move your progress to another phone, tablet or computer with a code you copy or scan. It works anywhere, with or without an account, and adds to what the other device already has.'),
      h('div.btn-row',
        EL.ui.button('Make a transfer code', makeDialog, 'small', 'qr'),
        EL.ui.button('Enter a transfer code', enterDialog, 'small', 'download')));
  }
  EL.ext.add('prefs', (form, { sec }) => sec('Move progress to another device', section()));
  EL.ext.add('progress', (view) => view.appendChild(h('section.tr-prog', h('h2', 'Move progress to another device'), section())));

  /* ------------------------------------------------- the #transfer- page
   * This file loads before the router (js/app.js), so the route is registered once the page's
   * scripts have run; the page function goes into EL.pages now (app.js keeps what is there). */
  let routed = false;
  function registerRoute() {
    if (routed || !EL.router) return;
    routed = true;
    if (EL.router.prefixes.indexOf('transfer') < 0) EL.router.prefixes.push('transfer');
    EL.router.titles.transfer = 'Move progress to this device';
    const r = EL.router.current;
    if (r && r.page !== 'transfer' && /^#transfer(-|$)/.test(location.hash)) EL.router.render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', registerRoute);
  else setTimeout(registerRoute, 0);
  EL.pages = EL.pages || {};
  EL.pages.transfer = function (view, arg) {
    view.dataset.title = 'Move progress to this device';
    view.appendChild(h('header.page-head', h('h1', 'Move progress to this device'),
      h('p.lead', 'A transfer code carries progress from another device: lessons, labs, tests, practice, the review deck and settings. Adding it keeps everything that is already here.')));
    const body = h('section.tr-page');
    view.appendChild(body);
    const done = () => {
      body.innerHTML = '';
      body.appendChild(h('div.tr-done',
        h('p', h('b', 'Done.'), ' The progress from your other device is now in this browser too.'),
        h('div.btn-row', h('a.btn.btn-primary', { href: '#progress' }, 'See my progress'), h('a.btn', { href: '#home' }, 'Home'))));
    };
    if (!arg) {
      body.appendChild(entry(done));
      return;
    }
    body.appendChild(h('p.muted', 'Reading the code…'));
    decode(arg).then((r) => {
      if (!body.isConnected) return;
      body.innerHTML = '';
      if (r.error) {
        body.append(errorBox(r.message), entry(done));
        return;
      }
      body.appendChild(previewBox(r, done));
    });
  };

  EL.transfer = { encode, decode, locate, crc32, linkFor, makeDialog, enterDialog };
})();
