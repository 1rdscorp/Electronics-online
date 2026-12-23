/* Extra Materials — tool: the resistor color code chart.
 *
 * A color code calculator for 3-, 4-, 5- and 6-band resistors with the whole color chart as its
 * control surface: click a chip in each column (or click a band on the drawing to step its color),
 * read the value, tolerance range, E-series (or the nearest standard values), RKM code and, on a
 * 6-band part, the temperature coefficient, or type a value to set the bands. Tolerance and
 * temperature-coefficient colors follow IEC 60062:2016 (gray ±0.01 %, orange ±0.05 %, yellow
 * ±0.02 %; no band ±20 %). The last setting is kept in this browser (EL.store 'colourChart').
 * Styles: css/extra.css (.rc-…). The id of the color gray and the name of the store keep their older
 * spelling, because settings already saved in browsers use them.
 */
(function () {
  'use strict';
  const EL = window.EL;
  let count = 0;

  /* ---------- color code data and pure helpers ---------- */
  const COLORS = [
    { id: 'black', name: 'Black', hex: '#16181a', text: '#ffffff', digit: 0, exp: 0, tc: 250 },
    { id: 'brown', name: 'Brown', hex: '#7a4a21', text: '#ffffff', digit: 1, exp: 1, tol: '1', e4: 100, letter: 'F', tc: 100 },
    { id: 'red', name: 'Red', hex: '#cf2027', text: '#ffffff', digit: 2, exp: 2, tol: '2', e4: 200, letter: 'G', tc: 50 },
    { id: 'orange', name: 'Orange', hex: '#f07f1c', text: '#111111', digit: 3, exp: 3, tol: '0.05', e4: 5, letter: 'W', tc: 15 },
    { id: 'yellow', name: 'Yellow', hex: '#f5d20f', text: '#111111', digit: 4, exp: 4, tol: '0.02', e4: 2, letter: 'P', tc: 25 },
    { id: 'green', name: 'Green', hex: '#1f7d36', text: '#ffffff', digit: 5, exp: 5, tol: '0.5', e4: 50, letter: 'D', tc: 20 },
    { id: 'blue', name: 'Blue', hex: '#1a4fbf', text: '#ffffff', digit: 6, exp: 6, tol: '0.25', e4: 25, letter: 'C', tc: 10 },
    { id: 'violet', name: 'Violet', hex: '#7b3aa8', text: '#ffffff', digit: 7, exp: 7, tol: '0.1', e4: 10, letter: 'B', tc: 5 },
    { id: 'grey', name: 'Gray', hex: '#868b8f', text: '#111111', digit: 8, exp: 8, tol: '0.01', e4: 1, letter: 'L', tc: 1 },
    { id: 'white', name: 'White', hex: '#f4f5f5', text: '#111111', digit: 9, exp: 9 },
    { id: 'gold', name: 'Gold', hex: '#c6a02a', text: '#111111', exp: -1, tol: '5', e4: 500, letter: 'J' },
    { id: 'silver', name: 'Silver', hex: '#b5bbc0', text: '#111111', exp: -2, tol: '10', e4: 1000, letter: 'K' },
  ];
  /* a resistor with no tolerance band (three bands only) is ±20 % */
  const NO_BAND = { id: 'none', name: 'No band', tol: '20', e4: 2000, letter: 'M' };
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
    tc: { full: 'Tempco', short: 'TC', kind: 'tc', long: 'Temperature coefficient' },
  };
  const MODES = [3, 4, 5, 6];
  const KEYS = { 3: ['d1', 'd2', 'mult'], 4: ['d1', 'd2', 'mult', 'tol'], 5: ['d1', 'd2', 'd3', 'mult', 'tol'], 6: ['d1', 'd2', 'd3', 'mult', 'tol', 'tc'] };
  const keysFor = (mode) => KEYS[mode];
  const digitsFor = (mode) => (mode <= 4 ? 2 : 3);

  function optionsFor(key) {
    const col = COLS[key];
    if (col.kind === 'digit') return COLORS.filter((c) => c.digit !== undefined && !(col.first && c.digit === 0));
    if (col.kind === 'tol') return COLORS.filter((c) => c.tol !== undefined);
    if (col.kind === 'tc') return COLORS.filter((c) => c.tc !== undefined);
    return COLORS;
  }
  function cellText(key, c) {
    const kind = COLS[key].kind;
    if (kind === 'digit') return String(c.digit);
    if (kind === 'tol') return '±' + c.tol + '\u00a0%'; // no-break space: the chip never splits the number from its unit
    if (kind === 'tc') return String(c.tc);
    return MULT_SHORT[c.exp];
  }
  /** The same, in words, for labels and tooltips: "1st digit: Yellow, 4". */
  function cellLabel(key, c) {
    const col = COLS[key];
    return (col.long || col.full) + ': ' + c.name + ', ' + (col.kind === 'tc' ? c.tc + ' ppm/K' : col.kind === 'tol' ? '±' + c.tol + ' %' : cellText(key, c));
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
  /** The nearest E24 and E96 values to sig × 10^exp (sig has n digits), each as { sig, exp }. */
  function nearestStandard(sig, exp, n) {
    const s3 = n === 2 ? sig * 10 : sig, e3 = n === 2 ? exp - 1 : exp;
    const pick = (list) => {
      let best = 1000; // the first value of the next decade
      for (const c of list) if (Math.abs(c - s3) < Math.abs(best - s3) || (Math.abs(c - s3) === Math.abs(best - s3) && c < best)) best = c;
      return best === 1000 ? { sig: 100, exp: e3 + 1 } : { sig: best, exp: e3 };
    };
    return { e24: pick(E24.map((v) => v * 10)), e96: pick(E96) };
  }

  /** RKM code (IEC 60062): the unit letter stands in for the decimal point, then the tolerance letter. */
  function rkm(sig, exp, letter) {
    const f = formatScaled(sig, exp);
    const L = { '': 'R', k: 'K', M: 'M', G: 'G' }[f.prefix];
    let code = f.num.includes('.') ? f.num.replace('.', L) : f.num + L;
    if (code.length > 2 && code[0] === '0' && code[1] === L) code = code.slice(1);
    return code + letter;
  }

  /** "4.7k", "4k7", "330", "470R", "2R2", "1M", "10 kΩ", "4,700", "0" → ohms as a number (zero or more), or null. */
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
    return Number.isFinite(v) && v >= 0 ? v : null;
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
    const n = digitsFor(mode);
    const dk = n === 2 ? ['d1', 'd2'] : ['d1', 'd2', 'd3'];
    const sig = dk.reduce((acc, k) => acc * 10 + BY_ID[bands[k]].digit, 0);
    const exp = BY_ID[bands.mult].exp;
    const t = mode === 3 ? NO_BAND : BY_ID[bands.tol];
    const series = seriesOf(n === 2 ? sig * 10 : sig);
    return {
      n, sig, exp, tol: t,
      tc: mode === 6 ? BY_ID[bands.tc].tc : null,
      value: formatScaled(sig, exp),
      low: ohms(sig * (10000 - t.e4), exp - 4),
      high: ohms(sig * (10000 + t.e4), exp - 4),
      series,
      nearest: series ? null : nearestStandard(sig, exp, n),
      code: rkm(sig, exp, t.letter),
    };
  }
  const scaled = (m, exp) => (exp >= 0 ? m * Math.pow(10, exp) : m / Math.pow(10, -exp));

  /** Band ids for sig × 10^exp in the given mode. */
  function bandsFrom(sig, exp, mode) {
    const n = digitsFor(mode);
    const s = String(sig).padStart(n, '0');
    const out = { d1: BY_DIGIT[s[0]], d2: BY_DIGIT[s[1]], mult: BY_EXP[exp] };
    if (n === 3) out.d3 = BY_DIGIT[s[2]];
    return out;
  }

  /** Keep the resistance when the number of digit bands changes (fromN → toN digits), as far as the code allows. */
  function convert(sig, exp, fromN, toN) {
    if (fromN === toN) return { sig, exp };
    if (toN === 3) return { sig: sig * 10, exp: Math.max(-2, exp - 1) };
    let s = Math.round(sig / 10), e = exp + 1;
    if (s >= 100) { s = 10; e++; }
    return { sig: s, exp: Math.min(9, e) };
  }

  const LAYOUT = {
    3: { w: 30, body: '#cfa878', label: 'Older ±20 % style', x: { d1: 167, d2: 251, mult: 315 } },
    4: { w: 30, body: '#e0c9a0', label: 'Carbon film style', x: { d1: 167, d2: 251, mult: 315, tol: 473 } },
    5: { w: 26, body: '#8ec3de', label: 'Metal film style', x: { d1: 167, d2: 245, d3: 297, mult: 349, tol: 473 } },
    6: { w: 24, body: '#8ec3de', label: 'Precision metal film style', x: { d1: 167, d2: 239, d3: 283, mult: 327, tol: 389, tc: 473 }, hit: 22, font: 16 },
  };
  const BODY = 'M140,52 L188,52 C204,52 206,64 222,64 L418,64 C434,64 436,52 452,52 L500,52 Q522,52 522,74 L522,146 Q522,168 500,168 L452,168 C436,168 434,156 418,156 L222,156 C206,156 204,168 188,168 L140,168 Q118,168 118,146 L118,74 Q118,52 140,52 Z';
  const DEFAULTS = { mode: 4, bands: { d1: 'yellow', d2: 'violet', d3: 'black', mult: 'red', tol: 'gold', tc: 'brown' } };
  const STORE = 'colourChart';

  function load() {
    const raw = EL.store.get(STORE, null);
    if (!raw || !MODES.includes(raw.mode) || !raw.bands) return null;
    const bands = Object.assign({}, DEFAULTS.bands, raw.bands); // a setting saved before 6 bands existed has no tc
    for (const key of Object.keys(COLS)) if (!optionsFor(key).some((c) => c.id === bands[key])) return null;
    const out = {};
    for (const key of Object.keys(COLS)) out[key] = bands[key];
    return { mode: raw.mode, bands: out };
  }

  /**
   * Build the chart in `root`. opts (all optional):
   *   simple    the short form used in a dialog: the drawing, the value, the color columns and the value
   *             box; no band-count switch, details, notes or Copy button, and nothing is remembered
   *   value     ohms to start from (simple form; otherwise the last resistor kept in this browser)
   *   onChange  called with state() after every change, and once when built
   * Returns { state(), set(patch), destroy() }.
   */
  function mount(root, opts) {
      opts = opts || {};
      const simple = !!opts.simple;
      const id = 'rc' + ++count + '-';
      const state = (simple ? startFrom(opts.value) : load()) || { mode: DEFAULTS.mode, bands: Object.assign({}, DEFAULTS.bands) };
      const host = document.createElement('div');
      host.className = 'rc-host';
      host.innerHTML =
        '<div class="rc' + (simple ? ' simple' : '') + '">' +
        (simple ? '' : '<div class="rc-top"><p class="rc-lede">Set the bands, read the value.</p>' +
        '<fieldset class="rc-mode"><legend class="rc-vh">Number of bands</legend>' +
        MODES.map((m) => `<label><input type="radio" name="${id}mode" value="${m}"><span>${m} bands</span></label>`).join('') + '</fieldset></div>') +
        '<div class="rc-bench">' +
        '<section class="rc-panel rc-stage" aria-label="Resistor and value">' +
        '<div class="rc-stage-cap"><span class="rc-bodystyle"></span><span>Click a band to step its color</span></div>' +
        `<svg class="rc-resistor" viewBox="70 28 500 245" role="group" aria-label="Resistor drawing. Each band is a button that steps through its colors.">` +
        `<defs><clipPath id="${id}clip"><path d="${BODY}"/></clipPath>` +
        `<linearGradient id="${id}shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="0.3" stop-color="#fff" stop-opacity="0"/><stop offset="0.68" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.2"/></linearGradient></defs>` +
        '<line class="rc-lead" x1="80" y1="110" x2="124" y2="110"/><line class="rc-lead" x1="516" y1="110" x2="560" y2="110"/>' +
        '<line class="rc-lead-hi" x1="80" y1="108" x2="120" y2="108"/><line class="rc-lead-hi" x1="520" y1="108" x2="560" y2="108"/>' +
        `<g clip-path="url(#${id}clip)"><rect class="rc-bodyfill" x="110" y="44" width="420" height="132" fill="#e0c9a0"/><g class="rc-bandfills"></g>` +
        `<rect x="110" y="52" width="420" height="116" fill="url(#${id}shade)" pointer-events="none"/></g>` +
        `<path class="rc-outline" d="${BODY}"/><g class="rc-bandui"></g></svg>` +
        '<div class="rc-value-row"><div class="rc-value"><span class="rc-valnum"></span><span class="rc-unit"></span></div>' +
        '<div class="rc-tol"></div>' + (simple ? '' : '<button type="button" class="rc-btn ghost" data-act="copy">Copy value</button>') + '</div>' +
        '<p class="rc-vh rc-live" aria-live="polite"></p></section>' +
        '<section class="rc-panel rc-chart-panel" aria-label="Band colors">' +
        '<div class="rc-panel-head"><div class="rc-h" role="heading" aria-level="3">Band colors</div><p class="rc-hint">Pick one color in each column.</p></div>' +
        '<div class="rc-chart"></div></section>' +
        '<section class="rc-panel rc-details" aria-label="' + (simple ? 'Set a value' : 'Details') + '">' + (simple ? '' : '<dl>' +
        '<dt>Reading</dt><dd data-out="reading"></dd><dt>Range</dt><dd data-out="range"></dd>' +
        '<dt>Series</dt><dd data-out="series"></dd><dt>RKM code</dt><dd data-out="code"></dd>' +
        '<dt data-row="tc" hidden>Tempco</dt><dd data-row="tc" data-out="tc" hidden></dd><dt>Bands</dt><dd data-out="bands"></dd></dl>') +
        `<form class="rc-setval" novalidate><label for="${id}value">Set the bands from a value</label>` +
        `<div class="rc-row"><input type="text" id="${id}value" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="4.7k, 330, 1M, 2R2">` +
        '<button type="submit" class="rc-btn">Set bands</button></div><p class="rc-msg" aria-live="polite"></p></form></section>' +
        '</div>' +
        (simple ? '' : '<div class="rc-notes">' +
        '<p><b>Which end first?</b> Start from the end where the bands sit closer together. The tolerance band stands apart from the rest (on a 6-band part it is followed by the temperature-coefficient band), and the first band is never black, gold or silver. If the value comes out as <i>Not standard</i>, try reading from the other end.</p>' +
        '<p><b>Tolerance colors</b> follow IEC 60062:2016, where gray is ±0.01 %. Many older charts and parts use gray for ±0.05 %, so check the datasheet on precision parts. A resistor with only three bands has no tolerance band and is ±20 %.</p>' +
        '<p><b>One black band</b> on its own marks a zero-ohm link: a jumper in a resistor body, used where a machine places every part. It has no value bands to read.</p>' +
        '</div>') + '</div>';
      root.appendChild(host);
      const $ = (sel) => host.querySelector(sel);
      const chart = $('.rc-chart'), bandFills = $('.rc-bandfills'), bandUi = $('.rc-bandui');
      const say = (t, err) => { const msg = $('.rc-msg'); msg.textContent = t; msg.classList.toggle('err', !!err); };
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
            input.setAttribute('aria-label', cellLabel(key, c));
            label.title = cellLabel(key, c);
            const chip = document.createElement('span');
            chip.className = 'rc-chip';
            chip.style.setProperty('--c', c.hex);
            chip.style.setProperty('--t', c.text);
            chip.textContent = cellText(key, c);
            // six columns leave about 48 px a chip at 1024 px: "±0.05 %" needs slightly tighter type to stay inside
            if (COLS[key].kind === 'tol' && keys.length >= 6) chip.style.cssText += ';font-size:.74rem;letter-spacing:-.06em';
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
        $('.rc-hint').textContent = state.mode === 6 ? 'Pick one color in each column. Tempco is in ppm/K.' : 'Pick one color in each column.';
        host.querySelectorAll('[data-row="tc"]').forEach((el) => { el.hidden = state.mode !== 6; });
        bandFills.replaceChildren();
        bandUi.replaceChildren();
        for (const key of keysFor(state.mode)) {
          const cx = lay.x[key];
          bandFills.appendChild(svgEl('rect', { class: 'rc-bandfill', 'data-key': key, x: cx - lay.w / 2, y: 40, width: lay.w, height: 140 }));
          const g = svgEl('g', { class: 'rc-band', tabindex: '0', role: 'button', 'data-key': key });
          const hit = lay.hit || 24;
          g.appendChild(svgEl('title', {})); // the tooltip: the band's color in words (filled in by paint)
          g.appendChild(svgEl('rect', { class: 'hit', x: cx - hit, y: 40, width: 2 * hit, height: 228 }));
          g.appendChild(svgEl('rect', { class: 'ring', x: cx - lay.w / 2 - 5, y: 44, width: lay.w + 10, height: 132, rx: 5 }));
          g.appendChild(svgEl('line', { class: 'leader', x1: cx, y1: 181, x2: cx, y2: 208 }));
          g.appendChild(svgEl('circle', { class: 'dot', cx: cx, cy: 181, r: 2.5 }));
          const val = svgEl('text', { class: 'call-val', 'data-key': key, x: cx, y: 233, 'text-anchor': 'middle' });
          if (lay.font) val.style.fontSize = lay.font + 'px'; // six bands sit closer together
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
          const band = bandUi.querySelector(`.rc-band[data-key="${key}"]`);
          band.setAttribute('aria-label', cellLabel(key, c) + '. Press to step to the next color.');
          band.querySelector('title').textContent = cellLabel(key, c);
          const radio = chart.querySelector(`input[data-key="${key}"][value="${c.id}"]`);
          if (radio) radio.checked = true;
        }
        const modeBtn = host.querySelector(`input[name="${id}mode"][value="${state.mode}"]`);
        if (modeBtn) modeBtn.checked = true;
        const unit = r.value.prefix + 'Ω';
        $('.rc-valnum').textContent = r.value.num;
        $('.rc-unit').textContent = unit;
        $('.rc-tol').textContent = '±' + r.tol.tol + ' %' + (state.mode === 3 ? ' (no tolerance band)' : '');
        $('.rc-live').textContent = r.value.num + ' ' + unit + ', plus or minus ' + r.tol.tol + ' percent' + (r.tc != null ? ', ' + r.tc + ' parts per million per kelvin' : '');
        if (simple) {
          if (opts.onChange) opts.onChange(snapshot());
          return;
        }
        if (r.tc != null) $('[data-out="tc"]').textContent = r.tc + ' ppm/K: up to ' + (r.tc / 10000) + ' % change for each °C';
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
          const a = ohms(r.nearest.e24.sig, r.nearest.e24.exp), b = ohms(r.nearest.e96.sig, r.nearest.e96.exp);
          note.textContent = 'Not in E6 to E192. ' + (a === b ? 'The nearest standard value is ' + a + ' (E24).' : 'The nearest standard values are ' + a + ' (E24) and ' + b + ' (E96).') +
            ' Check the band order, and look again at brown, red and orange.';
        }
        $('[data-out="series"]').replaceChildren(pill, note);
        EL.store.set(STORE, { mode: state.mode, bands: Object.assign({}, state.bands) });
        if (opts.onChange) opts.onChange(snapshot());
      }
      function snapshot() {
        const r = compute(state.mode, state.bands);
        return { mode: state.mode, bands: Object.assign({}, state.bands), ohms: scaled(r.sig, r.exp), tolerance: Number(r.tol.tol), series: r.series,
          min: scaled(r.sig * (10000 - r.tol.e4), r.exp - 4), max: scaled(r.sig * (10000 + r.tol.e4), r.exp - 4), tempco: r.tc };
      }
      function rebuild() {
        buildChart();
        buildDrawing();
        paint();
      }

      /* ---------- actions ---------- */
      function setBand(key, cid) {
        state.bands[key] = cid;
        say(''); // an earlier message ("Bands set to …") no longer describes the bands
        paint();
      }
      function stepBand(key, dir) {
        const opts = optionsFor(key);
        const i = opts.findIndex((c) => c.id === state.bands[key]);
        setBand(key, opts[(i + dir + opts.length) % opts.length].id);
      }
      function setMode(mode) {
        if (mode === state.mode || !MODES.includes(mode)) return;
        const r = compute(state.mode, state.bands);
        const next = convert(r.sig, r.exp, r.n, digitsFor(mode));
        state.mode = mode;
        Object.assign(state.bands, bandsFrom(next.sig, next.exp, mode));
        rebuild();
        const was = scaled(r.sig, r.exp), now = scaled(next.sig, next.exp);
        if (Math.abs(now - was) > was * 1e-9) say(ohms(r.sig, r.exp) + ' cannot be shown with ' + mode + ' bands. The nearest value is ' + ohms(next.sig, next.exp) + '.');
        else say('');
      }
      function applyValue(sig, exp, mode) {
        const modeChanged = mode !== state.mode;
        state.mode = mode;
        Object.assign(state.bands, bandsFrom(sig, exp, mode));
        if (modeChanged) rebuild();
        else paint();
      }
      function setFromInput(text) {
        const v = parseValue(text);
        if (v === null) return say('Could not read that as a resistance. Try 4.7k, 330, 1M or 2R2.', true);
        if (v === 0) return say('0 Ω is a zero-ohm link: a jumper in a resistor body, marked with one black band. It has no value bands to set.');
        const mode = state.mode, other = digitsFor(mode) === 2 ? 5 : 4;
        const here = toBands(v, digitsFor(mode));
        const there = toBands(v, digitsFor(other));
        if (here.inRange && here.exact) {
          applyValue(here.sig, here.exp, mode);
          return say('Bands set to ' + ohms(here.sig, here.exp) + '.');
        }
        if (there.inRange && there.exact) {
          applyValue(there.sig, there.exp, other);
          return say(other === 5
            ? 'Switched to 5 bands. ' + ohms(there.sig, there.exp) + ' needs three digits.'
            : 'Switched to 4 bands. 5- and 6-band values start at 1 Ω.');
        }
        if (here.inRange) {
          applyValue(here.sig, here.exp, mode);
          return say('Rounded to ' + ohms(here.sig, here.exp) + ', the nearest ' + mode + '-band value.');
        }
        say(digitsFor(mode) === 2
          ? 'Out of range. 3- and 4-band values run from 0.1 Ω to 99 GΩ.'
          : 'Out of range. 5- and 6-band values run from 1 Ω to 999 GΩ.', true);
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
      if (!simple) $('[data-act="copy"]').addEventListener('click', () => {
        const r = compute(state.mode, state.bands);
        const names = keysFor(state.mode).map((k) => BY_ID[state.bands[k]].name.toLowerCase()).join(', ');
        EL.ui.copy(r.value.num + ' ' + r.value.prefix + 'Ω ±' + r.tol.tol + ' %' + (r.tc != null ? ', ' + r.tc + ' ppm/K' : '') + ' (' + names + ')');
      });

      rebuild();

      return {
        state: snapshot,
        set(patch) {
          if (!patch) return;
          if (patch.mode != null) setMode(Number(patch.mode));
          if (patch.bands && typeof patch.bands === 'object') { // { d1: 'yellow', mult: 'red' }: the same as picking chips
            let changed = false;
            for (const key of keysFor(state.mode)) {
              const cid = patch.bands[key];
              if (cid == null) continue;
              if (optionsFor(key).some((c) => c.id === cid)) { state.bands[key] = cid; changed = true; }
              else say('That color cannot be the ' + COLS[key].full.toLowerCase() + ' band.', true);
            }
            if (changed) paint();
          }
          if (patch.value != null) setFromInput(String(patch.value));
        },
        destroy() { host.remove(); },
      };
  }

  /** Bands for a value in ohms: four bands where two digits say it exactly, else five, else the nearest four. */
  function startFrom(v) {
    if (!(v > 0) || !isFinite(v)) return null;
    const two = toBands(v, 2), three = toBands(v, 3);
    const pick = two.inRange && two.exact ? [two, 4] : three.inRange && three.exact && three.exp >= 0 ? [three, 5] : two.inRange ? [two, 4] : null;
    if (!pick) return null;
    const bands = Object.assign({}, DEFAULTS.bands, bandsFrom(pick[0].sig, pick[0].exp, pick[1]));
    if (pick[1] === 5) bands.tol = 'brown';
    return { mode: pick[1], bands };
  }

  /* for other parts of the site: the real-parts resistor dialog shows the simple form (js/engines/parts.js) */
  EL.resistorChart = { mount, parseValue };

  const DEF = {
    title: 'Resistor color code chart',
    kind: 'tool',
    category: 'calculator',
    subcategory: 'reference-tools',
    description: 'A color code calculator for 3-, 4-, 5- and 6-band resistors, with the whole color chart to pick from. Read the value, tolerance range, E-series, RKM code and temperature coefficient, or type a value to see its bands.',
    howto:
      '**How many bands:** choose 3, 4, 5 or 6 bands at the top. Three bands are two digits and a multiplier with no tolerance band (±20 %); four add a tolerance band; five have three digits; six add a temperature-coefficient band.\n\n' +
      '**Bands → value:** pick one color in each column of the chart, or click a band on the drawing to step it to the next color (Shift-click steps back). ' +
      'With the keyboard, Tab to a band and press Enter or the arrow keys. Every chip shows what its color stands for, and hovering over a band names its color.\n\n' +
      '**Value → bands:** type a value such as `4.7k`, `4k7`, `330`, `1M` or `2R2` and press **Set bands**. ' +
      'If the value needs three digits, the chart switches to 5 bands; a value that no band code can show is rounded to the nearest one, and the message says so.\n\n' +
      '**Details:** *Range* is the lowest and highest resistance within tolerance; *Series* says which standard E-series has the value (a value in none of them usually means a misread band, and the nearest standard values are listed); ' +
      '*RKM code* is the printed code used on circuit diagrams and small parts, such as 4K7J; *Tempco* (6 bands) is how much the resistance drifts with temperature, in parts per million per kelvin.\n\n' +
      'The tool remembers your last resistor in this browser.',
    defaults: {},
    // params: {value: ohms or text, mode: 3…6} (the older calculator's {bands: 4 | 5, value} also works)
    create(root, params) {
      const api = mount(root, {});
      const p = params || {};
      const mode = p.mode != null ? p.mode : p.bands === 4 || p.bands === 5 ? p.bands : null;
      if (mode != null) api.set({ mode });
      if (p.value != null) api.set({ value: p.value });
      return api;
    },
  };
  EL.sim('resistor-colour-chart', DEF);
  /* The same tool where the first color-code calculator was (Electricity Fundamentals), under that
   * calculator's id, so its lesson, links and bookmarks open the chart. aliasOf keeps it out of flat lists
   * (the Tools page, the search, the count on the home page), which would show the tool twice. */
  EL.sim('resistor-color-code', Object.assign({}, DEF, { category: 'analog', subcategory: 'basics', aliasOf: 'resistor-colour-chart' }));
})();
