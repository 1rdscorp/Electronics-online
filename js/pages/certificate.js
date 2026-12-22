/* Electronics Online — certificates for passed tests.
 *
 *   #certificate-<testId>   the certificate for the best passed attempt of that test, with a name
 *                           field, Print (US Letter landscape) and Save as image (PNG drawn on a canvas)
 * Also: a "Get your certificate" button on passed test results, a "Certificates" list on
 * My progress and a "Certificates" section in Settings for the learner's name.
 *
 * A certificate records self-study on this site only. It names no real organization and claims
 * no accreditation; the record code is a hash of name, test, date and score, nothing more.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const U = EL.util;
  const { h } = U;
  const R = EL.registry;

  EL.settings.DEFAULTS.learnerName = '';
  EL.router.prefixes.push('certificate');
  EL.router.groups.certificate = 'tests';
  EL.router.titles.certificate = 'Certificate';
  EL.icons.award = '<circle cx="12" cy="9" r="6"/><path d="M8.6 13.9 7 22l5-2.8 5 2.8-1.6-8.1"/>';
  EL.icons.printer = '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>';
  EL.icons.image = '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-10 9"/>';

  /* The certificate is always printed on light paper, whatever the site theme. */
  const C = { paper: '#fffdf8', paperEdge: '#f5eddc', ink: '#101a33', muted: '#5b6274', rule: '#dccfb4', gold: '#b48a4a', analog: '#c9541c', digital: '#1240e0' };
  const LOGO = {
    bg: 'M11 1h18a10 10 0 0 1 10 10v18a10 10 0 0 1-10 10H11A10 10 0 0 1 1 29V11A10 10 0 0 1 11 1z',
    analog: 'M6 21c3-9 6-9 9 0',
    digital: 'M15 21h3v-8h6v8h3v-8h7',
  };
  const logoSvg = () =>
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + LOGO.bg + '" fill="#101a33"/>' +
    '<path d="' + LOGO.analog + '" fill="none" stroke="#ff8a4c" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="' + LOGO.digital + '" fill="none" stroke="#7097ff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<circle cx="15" cy="21" r="2.2" fill="#fff"/></svg>';
  // a divider: a plain rule, a sine (analog), a square wave (digital), a plain rule
  const WAVE = {
    left: 'M20 12H134',
    sine: 'M140 12c5-12 10-12 15 0s10 12 15 0 10-12 15 0 10 12 15 0',
    square: 'M200 12V4h10v16h10V4h10v16h10V4h10v8h10',
    right: 'M266 12H380',
  };
  const waveSvg = () =>
    '<svg viewBox="0 0 400 24" aria-hidden="true" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="' + WAVE.left + '" stroke="' + C.rule + '"/><path d="' + WAVE.sine + '" stroke="' + C.analog + '"/>' +
    '<path d="' + WAVE.square + '" stroke="' + C.digital + '"/><path d="' + WAVE.right + '" stroke="' + C.rule + '"/></svg>';

  /* ------------------------------------------------------------ the record */
  const cleanName = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 60);
  const pad = (n) => String(n).padStart(2, '0');
  const dayOf = (ts) => {
    const d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  const longDate = (ts) => {
    try {
      return new Date(ts).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) {
      return dayOf(ts);
    }
  };
  const shortDate = (ts) => {
    try {
      return new Date(ts).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dayOf(ts);
    }
  };

  /** A test attempt counts as passed if it was recorded as passed, or (older records) by its percentage. */
  const passed = (a, T) => !!a && a.total > 0 && (a.pass != null ? a.pass === true : Number(a.pct) >= Number(T.pass));

  /** Best passed attempt of a test: highest score, the earliest one on a tie. */
  function bestPass(T) {
    let best = null;
    EL.progress.tests(T.id).forEach((a) => {
      if (!passed(a, T)) return;
      if (!best || a.pct > best.pct || (a.pct === best.pct && a.score > best.score)) best = a;
    });
    return best;
  }

  /** Every test with a passed attempt: [{T, a}], the most recent pass first. */
  function passedTests() {
    const data = EL.progress.data().tests || {};
    return Object.keys(data)
      .map((id) => (R.tests[id] ? { T: R.tests[id], a: bestPass(R.tests[id]) } : null))
      .filter((x) => x && x.a)
      .sort((x, y) => (y.a.at || 0) - (x.a.at || 0));
  }

  /** Topic names from a test's sources: subcategories, whole categories, lessons and practice sets. */
  function topics(T) {
    const S = T.sources || {};
    const out = [];
    const add = (t) => {
      if (t && !out.includes(t)) out.push(t);
    };
    (S.subcategories || []).forEach((id) => add((R.subcategories[id] || {}).title));
    (S.categories || []).forEach((cid) => {
      const cat = EL.q.category(cid);
      if (cat) cat.subcategories.forEach((s) => EL.q.lessonsIn(s.id).length && add(s.title));
    });
    (S.lessons || []).forEach((id) => add((R.lessons[id] || {}).title));
    (S.exerciseSubcategories || []).forEach((id) => add((R.subcategories[id] || {}).title));
    (S.exercises || []).forEach((id) => {
      const x = R.exercises[id];
      if (x) add((R.subcategories[x.subcategory] || {}).title || x.title);
    });
    if (!out.length && T.subcategory) add((R.subcategories[T.subcategory] || {}).title);
    return out;
  }
  const topicLine = (list) => (list.length > 12 ? list.slice(0, 11).join(' · ') + ' and ' + (list.length - 11) + ' more' : list.join(' · '));

  /** Short code from name, test, date and score (FNV-1a, Crockford base 32): "EO-7K3F-9QX2". */
  function recordCode(name, T, a) {
    const s = [cleanName(name), T.id, dayOf(a.at), a.score + '/' + a.total].join('|');
    const fnv = (seed) => {
      let x = seed >>> 0;
      for (let i = 0; i < s.length; i++) {
        x ^= s.charCodeAt(i);
        x = Math.imul(x, 0x01000193) >>> 0;
      }
      return x;
    };
    let v = fnv(0x811c9dc5) * 256 + (fnv(0x9747b28c) & 0xff); // 40 bits
    const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    let out = '';
    for (let i = 0; i < 8; i++) {
      out = A[v % 32] + out;
      v = Math.floor(v / 32);
    }
    return 'EO-' + out.slice(0, 4) + '-' + out.slice(4);
  }

  function record(name, T, a) {
    return {
      name: cleanName(name),
      test: T.title,
      testId: T.id,
      pct: a.pct,
      score: a.score,
      total: a.total,
      date: longDate(a.at),
      topics: topics(T),
      code: recordCode(name, T, a),
    };
  }

  /* --------------------------------------------------------------- the DOM */
  function certEl(d) {
    const name = d.name || 'Your name';
    const nameCls = d.name.length > 40 ? '.xlong' : d.name.length > 26 ? '.long' : '';
    const testCls = d.test.length > 56 ? '.xlong' : d.test.length > 34 ? '.long' : '';
    return h('article.cert', { 'aria-label': 'Certificate of completion' },
      h('div.cert-border',
        ['tl', 'tr', 'bl', 'br'].map((c) => h('span.cert-corner.' + c, { 'aria-hidden': 'true' })),
        h('div.cert-head', h('span.cert-logo', { html: logoSvg() }), h('span.cert-site', 'Electronics Online')),
        h('div.cert-title', 'Certificate of completion'),
        h('div.cert-wave', { html: waveSvg() }),
        h('div.cert-name' + nameCls + (d.name ? '' : '.empty'), name),
        h('div.cert-line', 'has passed the self-study test'),
        h('div.cert-test' + testCls, d.test),
        h('div.cert-score', 'with a score of ', h('b', d.pct + ' %'), ' (' + d.score + ' / ' + d.total + ') on ', h('b', d.date)),
        d.topics.length ? h('div.cert-topics', h('span.cert-topics-label', 'Topics covered'), h('span.cert-topics-list', topicLine(d.topics))) : h('div'),
        h('div.cert-foot', h('span', 'Electronics Online · self-study course'), h('span', 'Record code ', h('b.cert-code', d.code))),
        h('div.cert-note', 'This certificate records self-study on this website. It is not an accredited qualification.')));
  }

  /* --------------------------------------------------------- the PNG image */
  const FONT_HEAD = '"Space Grotesk", "Segoe UI", system-ui, sans-serif';
  const FONT_BODY = 'Inter, "Segoe UI", system-ui, -apple-system, sans-serif';

  /** Wait for the site fonts (bounded, so a missing network never blocks the image). */
  function fontsReady(ms = 3000) {
    let p;
    try {
      const want = ['700 80px "Space Grotesk"', '600 60px "Space Grotesk"', '400 30px Inter', '600 30px Inter', '700 30px Inter', 'italic 400 30px Inter'];
      p = Promise.all(want.map((f) => document.fonts.load(f).catch(() => null))).then(() => document.fonts.ready);
    } catch (e) {
      p = Promise.resolve();
    }
    return Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
  }

  /**
   * Draw the certificate on a canvas, 2400 × 1855 (US Letter landscape, 11 × 8.5 in), with the same layout as the
   * page (sizes in "em" of 1.25 % of the width, as in css/review.css). Resolves to a PNG Blob.
   */
  async function drawPng(d) {
    await fontsReady();
    const W = 2400;
    const H = Math.round((W * 8.5) / 11);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    const em = (W / 100) * 1.25;
    const font = (weight, size, family, style) => (style ? style + ' ' : '') + weight + ' ' + Math.round(size * em * 100) / 100 + 'px ' + family;

    // paper
    const grad = g.createRadialGradient(W / 2, H * 0.45, H * 0.2, W / 2, H * 0.45, W * 0.62);
    grad.addColorStop(0, C.paper);
    grad.addColorStop(1, C.paperEdge);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    // navy band, then a thin gold line inside it
    const inset = 1.3 * em;
    const band = 0.75 * em;
    g.strokeStyle = C.ink;
    g.lineWidth = band;
    g.strokeRect(inset + band / 2, inset + band / 2, W - 2 * inset - band, H - 2 * inset - band);
    const gi = inset + band + 0.9 * em;
    g.strokeStyle = C.gold;
    g.lineWidth = 0.1 * em;
    g.strokeRect(gi, gi, W - 2 * gi, H - 2 * gi);
    // small diamonds in the gold line's corners
    g.fillStyle = C.gold;
    [[gi, gi], [W - gi, gi], [gi, H - gi], [W - gi, H - gi]].forEach(([x, y]) => {
      g.beginPath();
      g.moveTo(x, y - 0.45 * em);
      g.lineTo(x + 0.45 * em, y);
      g.lineTo(x, y + 0.45 * em);
      g.lineTo(x - 0.45 * em, y);
      g.closePath();
      g.fill();
    });

    // content box (inside the band, with the same padding as the page)
    const left = inset + band + 4 * em;
    const right = W - left;
    const top = inset + band + 2.2 * em;
    const bottom = H - (inset + band + 1.6 * em);
    const cx = W / 2;
    const maxW = right - left;

    const fit = (text, weight, size, family, width, min) => {
      let s = size;
      g.font = font(weight, s, family);
      while (s > min && g.measureText(text).width > width) {
        s -= 0.05;
        g.font = font(weight, s, family);
      }
      return s;
    };
    const wrap = (text, width, maxLines) => {
      const words = String(text).split(' ');
      const lines = [];
      let cur = '';
      words.forEach((w) => {
        const t = cur ? cur + ' ' + w : w;
        if (g.measureText(t).width <= width || !cur) cur = t;
        else {
          lines.push(cur);
          cur = w;
        }
      });
      if (cur) lines.push(cur);
      if (lines.length > maxLines) {
        const keep = lines.slice(0, maxLines);
        keep[maxLines - 1] += '…';
        return keep;
      }
      return lines;
    };

    // measure the blocks, then share the free height between the gaps (like justify-content: space-between)
    g.font = font(600, 2.3, FONT_HEAD);
    let testSize = 2.3;
    let testLines = wrap(d.test, maxW * 0.9, 2);
    if (testLines.length > 1) {
      testSize = 1.9;
      g.font = font(600, testSize, FONT_HEAD);
      testLines = wrap(d.test, maxW * 0.9, 2);
    }
    const nameSize = fit(d.name || 'Your name', 700, 4.2, FONT_HEAD, maxW * 0.92, 2.2);
    g.font = font(400, 1.05, FONT_BODY);
    const topicLines = d.topics.length ? wrap(topicLine(d.topics), Math.min(maxW, 58 * em), 3) : [];
    const blocks = [
      { h: 2.6 * em, draw: drawHead },
      { h: 3.1 * 1.15 * em, draw: (y) => text('Certificate of completion', font(600, 3.1, FONT_HEAD), C.ink, y, 3.1 * 1.15 * em) },
      { h: 1.4 * em, draw: drawWave },
      { h: nameSize * 1.15 * em, draw: (y) => text(d.name || 'Your name', font(700, nameSize, FONT_HEAD), d.name ? C.ink : '#a7a092', y, nameSize * 1.15 * em) },
      { h: 1.35 * 1.3 * em, draw: (y) => text('has passed the self-study test', font(400, 1.35, FONT_BODY), C.muted, y, 1.35 * 1.3 * em) },
      { h: testLines.length * testSize * 1.2 * em, draw: (y) => testLines.forEach((l, i) => text(l, font(600, testSize, FONT_HEAD), C.digital, y + i * testSize * 1.2 * em, testSize * 1.2 * em)) },
      { h: 1.35 * 1.3 * em, draw: drawScore },
      topicLines.length ? { h: (0.8 * 1.6 + topicLines.length * 1.05 * 1.4) * em, draw: drawTopics } : null,
      { h: 0.95 * 1.3 * em + 0.7 * em, draw: drawFoot },
      { h: 0.8 * 1.3 * em, draw: (y) => text('This certificate records self-study on this website. It is not an accredited qualification.', font(400, 0.8, FONT_BODY, 'italic'), C.muted, y, 0.8 * 1.3 * em) },
    ].filter(Boolean);
    const used = blocks.reduce((s, b) => s + b.h, 0);
    const gap = Math.max(0, (bottom - top - used) / (blocks.length - 1));
    let y = top;
    blocks.forEach((b) => {
      b.draw(y);
      y += b.h + gap;
    });

    function text(t, f, color, y0, lineH, align = 'center', x = cx) {
      g.font = f;
      g.fillStyle = color;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillText(t, x, y0 + lineH / 2);
    }
    function drawHead(y0) {
      const size = 2.6 * em;
      g.font = font(600, 1.1, FONT_HEAD);
      const label = 'Electronics Online';
      const tw = g.measureText(label).width;
      const x0 = cx - (size + 0.6 * em + tw) / 2;
      g.save();
      g.translate(x0, y0);
      g.scale(size / 40, size / 40);
      g.fillStyle = '#101a33';
      g.fill(new Path2D(LOGO.bg));
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = '#ff8a4c';
      g.stroke(new Path2D(LOGO.analog));
      g.strokeStyle = '#7097ff';
      g.stroke(new Path2D(LOGO.digital));
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(15, 21, 2.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
      text(label, font(600, 1.1, FONT_HEAD), C.ink, y0, size, 'left', x0 + size + 0.6 * em);
    }
    function drawWave(y0) {
      const w = 26 * em;
      const s = w / 400;
      g.save();
      g.translate(cx - w / 2, y0 + (1.4 * em - 24 * s) / 2);
      g.scale(s, s);
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      [[WAVE.left, C.rule], [WAVE.sine, C.analog], [WAVE.square, C.digital], [WAVE.right, C.rule]].forEach(([p, col]) => {
        g.strokeStyle = col;
        g.stroke(new Path2D(p));
      });
      g.restore();
    }
    function drawScore(y0) {
      const parts = [
        ['with a score of ', 400, C.muted],
        [d.pct + ' %', 700, C.ink],
        [' (' + d.score + ' / ' + d.total + ') on ', 400, C.muted],
        [d.date, 700, C.ink],
      ];
      const widths = parts.map(([t, w]) => {
        g.font = font(w, 1.35, FONT_BODY);
        return g.measureText(t).width;
      });
      let x = cx - widths.reduce((a, b) => a + b, 0) / 2;
      parts.forEach(([t, w, col], i) => {
        text(t, font(w, 1.35, FONT_BODY), col, y0, 1.35 * 1.3 * em, 'left', x);
        x += widths[i];
      });
    }
    function drawTopics(y0) {
      const label = 'TOPICS COVERED';
      g.font = font(600, 0.8, FONT_BODY);
      const hasLS = 'letterSpacing' in g;
      if (hasLS) g.letterSpacing = Math.round(0.12 * em) + 'px';
      text(label, font(600, 0.8, FONT_BODY), C.analog, y0, 0.8 * 1.6 * em);
      if (hasLS) g.letterSpacing = '0px';
      topicLines.forEach((l, i) => text(l, font(400, 1.05, FONT_BODY), C.ink, y0 + 0.8 * 1.6 * em + i * 1.05 * 1.4 * em, 1.05 * 1.4 * em));
    }
    function drawFoot(y0) {
      g.strokeStyle = C.rule;
      g.lineWidth = 0.08 * em;
      g.beginPath();
      g.moveTo(left, y0);
      g.lineTo(right, y0);
      g.stroke();
      const yy = y0 + 0.7 * em;
      const lh = 0.95 * 1.3 * em;
      text('Electronics Online · self-study course', font(400, 0.95, FONT_BODY), C.muted, yy, lh, 'left', left);
      g.font = font(700, 0.95, FONT_BODY);
      const cw = g.measureText(d.code).width;
      text(d.code, font(700, 0.95, FONT_BODY), C.ink, yy, lh, 'right', right);
      text('Record code ', font(400, 0.95, FONT_BODY), C.muted, yy, lh, 'right', right - cw);
    }

    return new Promise((resolve, reject) => {
      try {
        cv.toBlob((b) => (b ? resolve(b) : reject(new Error('The image could not be made.'))), 'image/png');
      } catch (e) {
        reject(e);
      }
    });
  }

  /* ---------------------------------------------------------- print setup */
  /** The Letter landscape page rule only applies while a certificate is on screen, so printing a lesson is unaffected. */
  function printSetup(on) {
    const root = document.documentElement;
    let s = document.getElementById('el-cert-page-rule');
    if (on) {
      root.classList.add('el-cert-page');
      if (!s) {
        s = document.createElement('style');
        s.id = 'el-cert-page-rule';
        s.media = 'print';
        s.textContent = '@page { size: letter landscape; margin: 0 }';
        document.head.appendChild(s);
      }
    } else {
      root.classList.remove('el-cert-page');
      if (s) s.remove();
    }
  }

  /* ------------------------------------------------------------------ page */
  EL.pages.certificate = function (view, id) {
    const T = R.tests[id];
    if (!T) return EL.pages.notfound(view, 'certificate-' + id);
    view.dataset.title = 'Certificate: ' + T.title;
    view.classList.add('cat-' + (T.category || 'analog'));
    view.appendChild(h('nav.crumbs.cert-noprint', h('a', { href: '#tests' }, 'Tests'), h('a', { href: '#test-' + T.id }, T.title), h('span', 'Certificate')));
    const a = bestPass(T);
    if (!a) return noPass(view, T);
    if (!cleanName(EL.settings.get('learnerName'))) return askName(view, T);
    certPage(view, T, a);
  };

  function noPass(view, T) {
    const hist = EL.progress.tests(T.id);
    const best = hist.length ? Math.max(...hist.map((x) => Number(x.pct) || 0)) : null;
    view.appendChild(h('section.cert-none',
      h('span.cert-none-ic', { html: EL.icon('award') }),
      h('h1', 'No certificate yet'),
      h('p.lead', 'Pass “' + T.title + '” with ' + T.pass + ' % or more, and your certificate appears here.'),
      h('p.muted', best != null ? 'Your best score so far: ' + best + ' %. You can take the test as often as you like.' : 'You have not taken this test yet.'),
      h('div.btn-row', h('a.btn.btn-primary', { href: '#test-' + T.id, html: EL.icon('play') + '<span>Go to the test</span>' }), h('a.btn', { href: '#tests' }, 'All tests'))));
  }

  function nameInput(value) {
    return h('input.cert-input', { id: U.uid('cn'), type: 'text', maxlength: 60, autocomplete: 'name', spellcheck: 'false', placeholder: 'Your name', value: value || '' });
  }

  function askName(view, T) {
    const inp = nameInput('');
    const go = EL.ui.button('Show my certificate', null, 'primary', 'award');
    go.disabled = true;
    const submit = () => {
      const v = cleanName(inp.value);
      if (!v) return inp.focus();
      EL.settings.set('learnerName', v);
      EL.router.render();
    };
    go.onclick = submit;
    inp.addEventListener('input', () => (go.disabled = !cleanName(inp.value)));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
    view.appendChild(h('header.page-head', h('h1', 'Your certificate'), h('p.lead', 'You passed “' + T.title + '”. Well done!')));
    view.appendChild(h('section.cert-ask',
      h('h2', 'What name should go on it?'),
      h('label.ctl.cert-field', { for: inp.id }, h('span.ctl-label', 'Your name'), inp),
      h('p.muted.small', 'Write it the way you want it printed. It stays in this browser, and you can change it later in Settings.'),
      h('div.btn-row', go)));
    setTimeout(() => inp.focus(), 30);
  }

  function certPage(view, T, a) {
    printSetup(true);
    EL.ui.onCleanup(() => printSetup(false));
    view.appendChild(h('header.page-head.cert-noprint', h('h1', 'Your certificate'),
      h('p.lead', 'You passed “' + T.title + '”. Check your name, then print the certificate or save it as an image.')));
    const inp = nameInput(cleanName(EL.settings.get('learnerName')));
    const printBtn = EL.ui.button('Print', () => {
      try {
        window.print();
      } catch (e) {
        EL.ui.toast('Printing is not available here. Save the image and print that.', 'info', 4000);
      }
    }, 'primary', 'printer');
    const pngBtn = EL.ui.button('Save as image (PNG)', async () => {
      const d = record(inp.value, T, a);
      if (!d.name) return inp.focus();
      pngBtn.disabled = true;
      try {
        const blob = await drawPng(d);
        if (EL.ui.download('certificate-' + T.id + '.png', blob, 'image/png') === false) throw new Error('download refused');
      } catch (e) {
        console.error(e);
        EL.ui.toast('The image could not be saved in this browser.', 'bad', 4000);
      } finally {
        pngBtn.disabled = !cleanName(inp.value);
      }
    }, '', 'image');
    const hint = h('p.cert-hint.small', 'If printing doesn’t open, save the image and print that.');
    const nameHelp = h('span.cert-name-help.small');
    view.appendChild(h('section.cert-tools.cert-noprint',
      h('label.ctl.cert-field', { for: inp.id }, h('span.ctl-label', 'Name on the certificate'), inp, nameHelp),
      h('div.cert-actions', h('div.btn-row', printBtn, pngBtn), hint)));
    const frame = h('div.cert-frame');
    view.appendChild(frame);
    view.appendChild(h('p.muted.small.cert-noprint.cert-after', 'The certificate shows your best passing attempt. ', h('a', { href: '#test-' + T.id }, 'Back to the test')));

    const draw = () => {
      const d = record(inp.value, T, a);
      frame.innerHTML = '';
      frame.appendChild(certEl(d));
      printBtn.disabled = pngBtn.disabled = !d.name;
      nameHelp.textContent = d.name ? '' : 'Type your name to print or save the certificate.';
    };
    draw();
    const saveName = U.debounce(() => {
      const v = cleanName(inp.value);
      if (v) EL.settings.set('learnerName', v);
    }, 400);
    inp.addEventListener('input', () => {
      draw();
      saveName();
    });
  }

  /* ------------------------------------------------------- other places */
  EL.ext.add('testResult', (box, info) => {
    if (!info || !info.pass || !info.test) return;
    box.appendChild(h('section.cert-offer',
      h('span.cert-offer-ic', { html: EL.icon('award') }),
      h('div.cert-offer-text', h('b', 'You earned a certificate'), h('span', 'Add your name, then print it or save it as an image.')),
      h('a.btn.btn-primary', { href: '#certificate-' + info.test.id, html: EL.icon('award') + '<span>Get your certificate</span>' })));
  });

  EL.ext.add('progress', (view) => {
    const list = passedTests();
    const sec = h('section.cert-list', h('h2', 'Certificates'));
    if (!list.length) {
      sec.appendChild(h('p.muted', 'Passing a test earns a certificate you can print or save. ', h('a', { href: '#tests' }, 'See the tests')));
    } else {
      const ul = h('ul.cert-links');
      list.forEach(({ T, a }) => ul.appendChild(h('li', h('a', { href: '#certificate-' + T.id },
        h('span.cert-link-ic', { html: EL.icon('award') }),
        h('span.cert-link-title', T.title),
        h('span.cert-link-meta', a.pct + ' % · ' + shortDate(a.at))))));
      sec.appendChild(ul);
    }
    view.appendChild(sec);
  });

  EL.ext.add('prefs', (form, { sec }) => {
    const inp = nameInput(cleanName(EL.settings.get('learnerName')));
    const save = () => EL.settings.set('learnerName', cleanName(inp.value));
    inp.addEventListener('input', U.debounce(save, 400));
    inp.addEventListener('change', save);
    sec('Certificates', h('label.ctl.cert-field', { for: inp.id }, h('span.ctl-label', 'Your name on certificates'), inp,
      h('span.cert-name-help.small', 'Printed on the certificates for tests you pass. It stays in this browser.')));
  });

  EL.certificates = { bestPass, passedTests, topics, recordCode, record, drawPng };
})();
