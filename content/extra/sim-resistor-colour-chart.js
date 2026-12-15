/* Extra Materials — tool: the resistor colour code chart.
 *
 * A colour code calculator for 4- and 5-band resistors with the whole colour chart as its control
 * surface: click a chip in each column (or click a band on the drawing to step its colour), read the
 * value, tolerance range, E-series and RKM code, or type a value to set the bands. Tolerance colours
 * follow IEC 60062:2016 (grey ±0.01 %, orange ±0.05 %, yellow ±0.02 %). The last setting is kept in
 * this browser (EL.store 'colourChart'). Styles: css/extra.css (.rc-…).
 */
(function () {
  'use strict';
  const EL = window.EL;
  let count = 0;

  /* ---------- colour code data and pure helpers ---------- */
  const COLORS = [
    { id: 'black', name: 'Black', hex: '#16181a', text: '#ffffff', digit: 0, exp: 0 },
    { id: 'brown', name: 'Brown', hex: '#7a4a21', text: '#ffffff', digit: 1, exp: 1, tol: '1', e4: 100, letter: 'F' },
    { id: 'red', name: 'Red', hex: '#cf2027', text: '#ffffff', digit: 2, exp: 2, tol: '2', e4: 200, letter: 'G' },
    { id: 'orange', name: 'Orange', hex: '#f07f1c', text: '#111111', digit: 3, exp: 3, tol: '0.05', e4: 5, letter: 'W' },
    { id: 'yellow', name: 'Yellow', hex: '#f5d20f', text: '#111111', digit: 4, exp: 4, tol: '0.02', e4: 2, letter: 'P' },
    { id: 'green', name: 'Green', hex: '#1f7d36', text: '#ffffff', digit: 5, exp: 5, tol: '0.5', e4: 50, letter: 'D' },
    { id: 'blue', name: 'Blue', hex: '#1a4fbf', text: '#ffffff', digit: 6, exp: 6, tol: '0.25', e4: 25, letter: 'C' },
    { id: 'violet', name: 'Violet', hex: '#7b3aa8', text: '#ffffff', digit: 7, exp: 7, tol: '0.1', e4: 10, letter: 'B' },
    { id: 'grey', name: 'Grey', hex: '#868b8f', text: '#111111', digit: 8, exp: 8, tol: '0.01', e4: 1, letter: 'L' },
    { id: 'white', name: 'White', hex: '#f4f5f5', text: '#111111', digit: 9, exp: 9 },
    { id: 'gold', name: 'Gold', hex: '#c6a02a', text: '#111111', exp: -1, tol: '5', e4: 500, letter: 'J' },
    { id: 'silver', name: 'Silver', hex: '#b5bbc0', text: '#111111', exp: -2, tol: '10', e4: 1000, letter: 'K' },
  ];
  const BY_ID = Object.fromEntries(COLORS.map((c) => [c.id, c]));
  const BY_DIGIT = Object.fromEntries(COLORS.filter((c) => c.digit !== undefined).map((c) => [c.digit, c.id]));
  const BY_EXP = Object.fromEntries(COLORS.map((c) => [c.exp, c.id]));
  const PREFIX = ['', 'k', 'M', 'G'];
  const MULT_SHORT = { '-2': '×0.01', '-1': '×0.1', 0: '×1', 1: '×10', 2: '×100', 3: '×1k', 4: '×10k', 5: '×100k', 6: '×1M', 7: '×10M', 8: '×100M', 9: '×1G' };

  const COLS = {
    d1: { full: '1st digit', short: '1st', kind: 'digit', first: true },
    d2: { full: '2nd digit', short: '2nd', kind: 'digit' },
    d3: { full: '3rd digit', short: '3rd', kind: 'digit' },
    mult: { full: 'Multiplier', short: 'Mult', kind: 'mult' },
    tol: { full: 'Tolerance', short: 'Tol', kind: 'tol' },
  };
  const keysFor = (mode) => (mode === 4 ? ['d1', 'd2', 'mult', 'tol'] : ['d1', 'd2', 'd3', 'mult', 'tol']);

  function optionsFor(key) {
    const col = COLS[key];
    if (col.kind === 'digit') return COLORS.filter((c) => c.digit !== undefined && !(col.first && c.digit === 0));
    if (col.kind === 'tol') return COLORS.filter((c) => c.tol !== undefined);
    return COLORS;
  }
  function cellText(key, c) {
    const kind = COLS[key].kind;
    if (kind === 'digit') return String(c.digit);
    if (kind === 'tol') return '±' + c.tol + '%';
    return MULT_SHORT[c.exp];
  }

  /** Exact formatting of m × 10^exp ohms (m a non-negative integer) with an SI prefix. */
  function formatScaled(m, exp) {
    if (m === 0) return { num: '0', prefix: '' };
    let d = String(m);
    while (d.length > 1 && d.endsWith('0')) { d = d.slice(0, -1); exp++; }
    const order = d.length + exp - 1;
    const u = Math.max(0, Math.min(3, Math.floor(order / 3)));
    const e2 = exp - 3 * u;
    let s;
    if (e2 >= 0) s = d + '0'.repeat(e2);
    else {
      const pos = d.length + e2;
      s = pos <= 0 ? '0.' + '0'.repeat(-pos) + d : d.slice(0, pos) + '.' + d.slice(pos);
    }
    return { num: s, prefix: PREFIX[u] };
  }
  function ohms(m, exp) {
    const f = formatScaled(m, exp);
    return f.num + ' ' + f.prefix + 'Ω';
  }

  /* E-series membership. E6 to E24 are the historical two-digit lists; E48 to E192 follow the formula. */
  const E6 = [10, 15, 22, 33, 47, 68];
  const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
  const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
  const eGen = (n) => Array.from({ length: n }, (_, i) => Math.round(100 * Math.pow(10, i / n)));
  const E48 = eGen(48);
  const E96 = eGen(96);
  const E192 = eGen(192).map((v) => (v === 919 ? 920 : v));
  function seriesOf(s3) {
    if (s3 % 10 === 0) {
      const two = s3 / 10;
      if (E6.includes(two)) return 'E6';
      if (E12.includes(two)) return 'E12';
      if (E24.includes(two)) return 'E24';
    }
    if (E48.includes(s3)) return 'E48';
    if (E96.includes(s3)) return 'E96';
    if (E192.includes(s3)) return 'E192';
    return null;
  }

  /** RKM code (IEC 60062): the unit letter stands in for the decimal point, then the tolerance letter. */
  function rkm(sig, exp, letter) {
    const f = formatScaled(sig, exp);
    const L = { '': 'R', k: 'K', M: 'M', G: 'G' }[f.prefix];
    let code = f.num.includes('.') ? f.num.replace('.', L) : f.num + L;
    if (code.length > 2 && code[0] === '0' && code[1] === L) code = code.slice(1);
    return code + letter;
  }

  /** "4.7k", "4k7", "330", "470R", "2R2", "1M", "10 kΩ", "4,700" → ohms as a number, or null. */
  function parseValue(str) {
    let s = String(str).trim().replace(/\s+/g, '').replace(/ohms?$/i, '').replace(/[ΩΩω]/g, '');
    if (/^\d{1,3}(,\d{3})+(\.\d+)?[a-z]*$/i.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    const m = /^(\d*)(?:\.(\d*))?([rkmg]?)(\d*)$/i.exec(s);
    if (!m) return null;
    const int = m[1], frac = m[2], unit = m[3].toLowerCase(), tail = m[4];
    if (frac !== undefined && tail) return null;
    if (!int && !frac && !tail) return null;
    const mant = parseFloat((int || '0') + '.' + (frac || tail || '0'));
    const v = mant * { '': 1, r: 1, k: 1e3, m: 1e6, g: 1e9 }[unit];
    return Number.isFinite(v) && v > 0 ? v : null;
  }

  /** Nearest n-significant-digit representation of v ohms: sig × 10^exp. */
  function toBands(v, n) {
    let exp = Math.floor(Math.log10(v)) - n + 1;
    let sig = Math.round(exp >= 0 ? v / Math.pow(10, exp) : v * Math.pow(10, -exp));
    const top = Math.pow(10, n);
    if (sig >= top) { sig = Math.round(sig / 10); exp++; }
    if (sig < top / 10) { sig *= 10; exp--; }
    const back = exp >= 0 ? sig * Math.pow(10, exp) : sig / Math.pow(10, -exp);
    return { sig, exp, exact: Math.abs(back - v) <= v * 1e-9, inRange: exp >= -2 && exp <= 9 };
  }

  function compute(mode, bands) {
    const n = mode === 4 ? 2 : 3;
    const dk = n === 2 ? ['d1', 'd2'] : ['d1', 'd2', 'd3'];
    const sig = dk.reduce((acc, k) => acc * 10 + BY_ID[bands[k]].digit, 0);
    const exp = BY_ID[bands.mult].exp;
    const t = BY_ID[bands.tol];
    return {
      n, sig, exp, tol: t,
      value: formatScaled(sig, exp),
      low: ohms(sig * (10000 - t.e4), exp - 4),
      high: ohms(sig * (10000 + t.e4), exp - 4),
      series: seriesOf(n === 2 ? sig * 10 : sig),
      code: rkm(sig, exp, t.letter),
    };
  }

  /** Band ids for sig × 10^exp in the given mode. */
  function bandsFrom(sig, exp, mode) {
    const n = mode === 4 ? 2 : 3;
    const s = String(sig).padStart(n, '0');
    const out = { d1: BY_DIGIT[s[0]], d2: BY_DIGIT[s[1]], mult: BY_EXP[exp] };
    if (n === 3) out.d3 = BY_DIGIT[s[2]];
    return out;
  }

  /** Keep the resistance when switching between 4 and 5 bands, as far as the code allows. */
  function convert(sig, exp, toMode) {
    if (toMode === 5) return { sig: sig * 10, exp: Math.max(-2, exp - 1) };
    let s = Math.round(sig / 10), e = exp + 1;
    if (s >= 100) { s = 10; e++; }
    return { sig: s, exp: Math.min(9, e) };
  }

  const LAYOUT = {
    4: { w: 30, body: '#e0c9a0', label: 'Carbon film style', x: { d1: 167, d2: 251, mult: 315, tol: 473 } },
    5: { w: 26, body: '#8ec3de', label: 'Metal film style', x: { d1: 167, d2: 245, d3: 297, mult: 349, tol: 473 } },
  };
  const BODY = 'M140,52 L188,52 C204,52 206,64 222,64 L418,64 C434,64 436,52 452,52 L500,52 Q522,52 522,74 L522,146 Q522,168 500,168 L452,168 C436,168 434,156 418,156 L222,156 C206,156 204,168 188,168 L140,168 Q118,168 118,146 L118,74 Q118,52 140,52 Z';
  const DEFAULTS = { mode: 4, bands: { d1: 'yellow', d2: 'violet', d3: 'black', mult: 'red', tol: 'gold' } };
  const STORE = 'colourChart';

  function load() {
    const raw = EL.store.get(STORE, null);
    if (!raw || (raw.mode !== 4 && raw.mode !== 5) || !raw.bands) return null;
    for (const key of Object.keys(COLS)) if (!optionsFor(key).some((c) => c.id === raw.bands[key])) return null;
    return { mode: raw.mode, bands: Object.assign({}, raw.bands) };
  }

  EL.sim('resistor-colour-chart', {
    title: 'Resistor colour code chart',
    kind: 'tool',
    category: 'calculator',
    subcategory: 'reference-tools',
    description: 'A colour code calculator for 4- and 5-band resistors, with the whole colour chart to pick from. Read the value, tolerance range, E-series and RKM code, or type a value to see its bands.',
    howto:
      '**Bands → value:** pick one colour in each column of the chart, or click a band on the drawing to step it to the next colour (Shift-click steps back). ' +
      'With the keyboard, Tab to a band and press Enter or the arrow keys.\n\n' +
      '**Value → bands:** type a value such as `4.7k`, `4k7`, `330`, `1M` or `2R2` and press **Set bands**. ' +
      'If the value needs three digits, the chart switches to 5 bands.\n\n' +
      '**Details:** *Range* is the lowest and highest resistance within tolerance; *Series* says which standard E-series has the value (a value in none of them usually means a misread band); ' +
      '*RKM code* is the printed code used on circuit diagrams and small parts, such as 4K7J.\n\n' +
      'The tool remembers your last resistor in this browser.',
    defaults: {},
    create(root) {
      const id = 'rc' + ++count + '-';
      const state = load() || { mode: DEFAULTS.mode, bands: Object.assign({}, DEFAULTS.bands) };
      const host = document.createElement('div');
      host.className = 'rc-host';
      host.innerHTML =
        '<div class="rc">' +
        '<div class="rc-top"><p class="rc-lede">Set the bands, read the value.</p>' +
        '<fieldset class="rc-mode"><legend class="rc-vh">Number of bands</legend>' +
        `<label><input type="radio" name="${id}mode" value="4"><span>4 bands</span></label>` +
        `<label><input type="radio" name="${id}mode" value="5"><span>5 bands</span></label></fieldset></div>` +
        '<div class="rc-bench">' +
        '<section class="rc-panel rc-stage" aria-label="Resistor and value">' +
        '<div class="rc-stage-cap"><span class="rc-bodystyle"></span><span>Click a band to step its colour</span></div>' +
        `<svg class="rc-resistor" viewBox="70 28 500 245" role="group" aria-label="Resistor drawing. Each band is a button that steps through its colours.">` +
        `<defs><clipPath id="${id}clip"><path d="${BODY}"/></clipPath>` +
        `<linearGradient id="${id}shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="0.3" stop-color="#fff" stop-opacity="0"/><stop offset="0.68" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.2"/></linearGradient></defs>` +
        '<line class="rc-lead" x1="80" y1="110" x2="124" y2="110"/><line class="rc-lead" x1="516" y1="110" x2="560" y2="110"/>' +
        '<line class="rc-lead-hi" x1="80" y1="108" x2="120" y2="108"/><line class="rc-lead-hi" x1="520" y1="108" x2="560" y2="108"/>' +
        `<g clip-path="url(#${id}clip)"><rect class="rc-bodyfill" x="110" y="44" width="420" height="132" fill="#e0c9a0"/><g class="rc-bandfills"></g>` +
        `<rect x="110" y="52" width="420" height="116" fill="url(#${id}shade)" pointer-events="none"/></g>` +
        `<path class="rc-outline" d="${BODY}"/><g class="rc-bandui"></g></svg>` +
        '<div class="rc-value-row"><div class="rc-value"><span class="rc-valnum"></span><span class="rc-unit"></span></div>' +
        '<div class="rc-tol"></div><button type="button" class="rc-btn ghost" data-act="copy">Copy value</button></div>' +
        '<p class="rc-vh rc-live" aria-live="polite"></p></section>' +
        '<section class="rc-panel rc-chart-panel" aria-label="Band colours">' +
        '<div class="rc-panel-head"><div class="rc-h" role="heading" aria-level="3">Band colours</div><p class="rc-hint">Pick one colour in each column.</p></div>' +
        '<div class="rc-chart"></div></section>' +
        '<section class="rc-panel rc-details" aria-label="Details"><dl>' +
        '<dt>Reading</dt><dd data-out="reading"></dd><dt>Range</dt><dd data-out="range"></dd>' +
        '<dt>Series</dt><dd data-out="series"></dd><dt>RKM code</dt><dd data-out="code"></dd><dt>Bands</dt><dd data-out="bands"></dd></dl>' +
        `<form class="rc-setval" novalidate><label for="${id}value">Set the bands from a value</label>` +
        `<div class="rc-row"><input type="text" id="${id}value" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="4.7k, 330, 1M, 2R2">` +
        '<button type="submit" class="rc-btn">Set bands</button></div><p class="rc-msg" aria-live="polite"></p></form></section>' +
        '</div>' +
        '<div class="rc-notes">' +
        '<p><b>Which end first?</b> Start from the end where the bands sit closer together. The tolerance band stands apart from the rest, and the first band is never black, gold or silver.</p>' +
        '<p><b>Tolerance colours</b> follow IEC 60062:2016, where grey is ±0.01%. Many older charts and parts use grey for ±0.05%, so check the datasheet on precision parts.</p>' +
        '</div></div>';
      root.appendChild(host);
      const $ = (sel) => host.querySelector(sel);
      const chart = $('.rc-chart'), bandFills = $('.rc-bandfills'), bandUi = $('.rc-bandui');
      const svgEl = (tag, attrs) => {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const k in attrs) el.setAttribute(k, attrs[k]);
        return el;
      };

      /* ---------- build (once per mode) ---------- */
      function buildChart() {
        const keys = keysFor(state.mode);
        chart.style.setProperty('--cols', keys.length);
        const frag = document.createDocumentFragment();
        const corner = document.createElement('span');
        corner.setAttribute('aria-hidden', 'true');
        frag.appendChild(corner);
        for (const key of keys) {
          const head = document.createElement('div');
          head.className = 'rc-colhead';
          head.title = COLS[key].full;
          head.innerHTML = `<span class="full">${COLS[key].full}</span><span class="short" aria-hidden="true">${COLS[key].short}</span>`;
          frag.appendChild(head);
        }
        for (const c of COLORS) {
          const name = document.createElement('span');
          name.className = 'rc-rowname';
          name.textContent = c.name;
          frag.appendChild(name);
          for (const key of keys) {
            if (!optionsFor(key).includes(c)) {
              const empty = document.createElement('span');
              empty.className = 'rc-empty';
              empty.setAttribute('aria-hidden', 'true');
              frag.appendChild(empty);
              continue;
            }
            const label = document.createElement('label');
            label.className = 'rc-cell';
            const input = document.createElement('input');
            input.type = 'radio';
            input.name = id + key;
            input.dataset.key = key;
            input.value = c.id;
            input.setAttribute('aria-label', COLS[key].full + ': ' + c.name + ', ' + cellText(key, c));
            const chip = document.createElement('span');
            chip.className = 'rc-chip';
            chip.style.setProperty('--c', c.hex);
            chip.style.setProperty('--t', c.text);
            chip.textContent = cellText(key, c);
            label.append(input, chip);
            frag.appendChild(label);
          }
        }
        chart.replaceChildren(frag);
      }
      function buildDrawing() {
        const lay = LAYOUT[state.mode];
        $('.rc-bodyfill').setAttribute('fill', lay.body);
        $('.rc-bodystyle').textContent = lay.label;
        bandFills.replaceChildren();
        bandUi.replaceChildren();
        for (const key of keysFor(state.mode)) {
          const cx = lay.x[key];
          bandFills.appendChild(svgEl('rect', { class: 'rc-bandfill', 'data-key': key, x: cx - lay.w / 2, y: 40, width: lay.w, height: 140 }));
          const g = svgEl('g', { class: 'rc-band', tabindex: '0', role: 'button', 'data-key': key });
          g.appendChild(svgEl('rect', { class: 'hit', x: cx - 24, y: 40, width: 48, height: 228 }));
          g.appendChild(svgEl('rect', { class: 'ring', x: cx - lay.w / 2 - 5, y: 44, width: lay.w + 10, height: 132, rx: 5 }));
          g.appendChild(svgEl('line', { class: 'leader', x1: cx, y1: 181, x2: cx, y2: 208 }));
          g.appendChild(svgEl('circle', { class: 'dot', cx: cx, cy: 181, r: 2.5 }));
          const val = svgEl('text', { class: 'call-val', 'data-key': key, x: cx, y: 233, 'text-anchor': 'middle' });
          const cap = svgEl('text', { class: 'call-cap', x: cx, y: 256, 'text-anchor': 'middle' });
          cap.textContent = COLS[key].short.toUpperCase();
          g.append(val, cap);
          bandUi.appendChild(g);
        }
      }

      /* ---------- paint (every change) ---------- */
      function paint() {
        const keys = keysFor(state.mode);
        const r = compute(state.mode, state.bands);
        for (const key of keys) {
          const c = BY_ID[state.bands[key]];
          bandFills.querySelector(`[data-key="${key}"]`).setAttribute('fill', c.hex);
          bandUi.querySelector(`.call-val[data-key="${key}"]`).textContent = cellText(key, c);
          bandUi.querySelector(`.rc-band[data-key="${key}"]`).setAttribute('aria-label', COLS[key].full + ': ' + c.name + ', ' + cellText(key, c) + '. Press to step to the next colour.');
          const radio = chart.querySelector(`input[data-key="${key}"][value="${c.id}"]`);
          if (radio) radio.checked = true;
        }
        host.querySelector(`input[name="${id}mode"][value="${state.mode}"]`).checked = true;
        const unit = r.value.prefix + 'Ω';
        $('.rc-valnum').textContent = r.value.num;
        $('.rc-unit').textContent = unit;
        $('.rc-tol').textContent = '±' + r.tol.tol + '%';
        $('.rc-live').textContent = r.value.num + ' ' + unit + ', plus or minus ' + r.tol.tol + ' percent';
        $('[data-out="reading"]').textContent = r.sig + ' × ' + ohms(1, r.exp) + ' = ' + r.value.num + ' ' + unit;
        $('[data-out="range"]').textContent = r.low + ' to ' + r.high;
        $('[data-out="code"]').textContent = r.code;
        $('[data-out="bands"]').textContent = keys.map((k) => BY_ID[state.bands[k]].name).join(', ');
        const pill = document.createElement('span');
        const note = document.createElement('span');
        note.className = 'rc-series-note';
        if (r.series) {
          pill.className = 'rc-pill';
          pill.textContent = r.series;
          note.textContent = 'A standard preferred value.';
        } else {
          pill.className = 'rc-pill warn';
          pill.textContent = 'Not standard';
          note.textContent = 'Not in E6 to E192. Check the band order, and look again at brown, red and orange.';
        }
        $('[data-out="series"]').replaceChildren(pill, note);
        EL.store.set(STORE, { mode: state.mode, bands: Object.assign({}, state.bands) });
      }
      function rebuild() {
        buildChart();
        buildDrawing();
        paint();
      }

      /* ---------- actions ---------- */
      function setBand(key, cid) {
        state.bands[key] = cid;
        paint();
      }
      function stepBand(key, dir) {
        const opts = optionsFor(key);
        const i = opts.findIndex((c) => c.id === state.bands[key]);
        setBand(key, opts[(i + dir + opts.length) % opts.length].id);
      }
      function setMode(mode) {
        if (mode === state.mode) return;
        const r = compute(state.mode, state.bands);
        const next = convert(r.sig, r.exp, mode);
        state.mode = mode;
        Object.assign(state.bands, bandsFrom(next.sig, next.exp, mode));
        rebuild();
      }
      function applyValue(sig, exp, mode) {
        const modeChanged = mode !== state.mode;
        state.mode = mode;
        Object.assign(state.bands, bandsFrom(sig, exp, mode));
        if (modeChanged) rebuild();
        else paint();
      }
      function setFromInput(text) {
        const msg = $('.rc-msg');
        const say = (t, err) => { msg.textContent = t; msg.classList.toggle('err', !!err); };
        const v = parseValue(text);
        if (v === null) return say('Could not read that. Try 4.7k, 330, 1M or 2R2.', true);
        const mode = state.mode, other = mode === 4 ? 5 : 4;
        const here = toBands(v, mode === 4 ? 2 : 3);
        const there = toBands(v, other === 4 ? 2 : 3);
        if (here.inRange && here.exact) {
          applyValue(here.sig, here.exp, mode);
          return say('Bands set to ' + ohms(here.sig, here.exp) + '.');
        }
        if (there.inRange && there.exact) {
          applyValue(there.sig, there.exp, other);
          return say(other === 5
            ? 'Switched to 5 bands. ' + ohms(there.sig, there.exp) + ' needs three digits.'
            : 'Switched to 4 bands. 5-band values start at 1 Ω.');
        }
        if (here.inRange) {
          applyValue(here.sig, here.exp, mode);
          return say('Rounded to ' + ohms(here.sig, here.exp) + ', the nearest ' + mode + '-band value.');
        }
        say(mode === 4
          ? 'Out of range. 4-band values run from 0.1 Ω to 99 GΩ.'
          : 'Out of range. 5-band values run from 1 Ω to 999 GΩ.', true);
      }

      /* ---------- events (all inside this tool) ---------- */
      chart.addEventListener('change', (e) => {
        const t = e.target;
        if (t && t.type === 'radio' && COLS[t.dataset.key]) setBand(t.dataset.key, t.value);
      });
      bandUi.addEventListener('click', (e) => {
        const g = e.target.closest('.rc-band');
        if (g) stepBand(g.dataset.key, e.shiftKey ? -1 : 1);
      });
      bandUi.addEventListener('keydown', (e) => {
        const g = e.target.closest('.rc-band');
        if (!g) return;
        let dir = 0;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowRight') dir = 1;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') dir = -1;
        if (!dir) return;
        e.preventDefault();
        stepBand(g.dataset.key, dir);
      });
      host.querySelectorAll(`input[name="${id}mode"]`).forEach((inp) =>
        inp.addEventListener('change', (e) => { if (e.target.checked) setMode(Number(e.target.value)); }));
      $('.rc-setval').addEventListener('submit', (e) => {
        e.preventDefault();
        setFromInput($('.rc-setval input').value);
      });
      $('[data-act="copy"]').addEventListener('click', () => {
        const r = compute(state.mode, state.bands);
        const names = keysFor(state.mode).map((k) => BY_ID[state.bands[k]].name.toLowerCase()).join(', ');
        EL.ui.copy(r.value.num + ' ' + r.value.prefix + 'Ω ±' + r.tol.tol + '% (' + names + ')');
      });

      rebuild();

      return {
        state: () => {
          const r = compute(state.mode, state.bands);
          return { mode: state.mode, bands: Object.assign({}, state.bands), ohms: r.sig * Math.pow(10, r.exp), tolerance: Number(r.tol.tol), series: r.series };
        },
        set(patch) {
          if (!patch) return;
          if (patch.value != null) setFromInput(String(patch.value));
        },
        destroy() { host.remove(); },
      };
    },
  });
})();
