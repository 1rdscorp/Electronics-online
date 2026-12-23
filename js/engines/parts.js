/* Electronics Online — change a part's value by double-clicking it.
 *
 * A double-click (or double-tap) on a resistor, capacitor, inductor or source in a sim's diagram opens
 * its value: a slider over the values the diagram offers, and a box to type one. In real-components
 * mode (setting `parts: 'real'`) a resistor opens the resistor color code instead.
 * Apply moves the sim's own control for that part, so the sim, its readouts and any lab step see an
 * ordinary change of that control.
 *
 * Which control? The drawing kit records these parts with their label and value (js/engines/draw.js,
 * mark()). This file looks among the sim's sliders for one of the same name (R₁, R_L, C_1, V_S, …), or
 * else one showing the same value, or else the only one of that kind. A part with no such
 * control is fixed in its diagram: the dialog then shows its value and has no Apply.
 * A slider is read through what EL.ui.slider keeps on it (fmt, labelText), so index-based sliders over a
 * list of values work like plain ones.
 */
(function () {
  const { h } = EL.util;
  const U = EL.util;
  const D = EL.draw;
  const P = (EL.partEditor = {});

  const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₓ': 'x', 'ₕ': 'h', 'ₖ': 'k', 'ₗ': 'l', 'ₘ': 'm', 'ₙ': 'n', 'ₚ': 'p', 'ₛ': 's', 'ₜ': 't' };
  const SUBS = '₀₁₂₃₄₅₆₇₈₉ₐₑₒₓₕₖₗₘₙₚₛₜ';
  // short words that start like a name (R…, V…, I…) but are words
  const STOP = new Set(['rate', 'real', 'ramp', 'run', 'rise', 'view', 'vary', 'volt', 'into', 'ring', 'rail', 'read', 'row', 'rows', 'roll', 'is', 'in', 'it', 'if', 'vs', 'ice']);
  // R, V and I names may run on in letters (Rf, Vin); C and L names only with a subscript or digits
  // (C_1, L2, C), since so many words start with those letters
  const NAME_RE = new RegExp('(?:^|[^A-Za-z0-9])([RVI](?:_\\{[^}]*\\}|_[A-Za-z0-9]+|[' + SUBS + ']+|[A-Za-z0-9]*)|[CL](?:_\\{[^}]*\\}|_[A-Za-z0-9]+|[' + SUBS + ']+|\\d*)(?![A-Za-z0-9]))', 'g');
  // controls with a voltage or current that never belong to a source
  const NOT_SOURCE = /div|scale|range|meter|threshold|zener|ripple|offset|noise|hyster|trigger|drop|gain|slew|limit|knee|forward/i;
  // a control for two parts at once (a ratio) is no single part's
  const SHARED = /ratio|\//i;
  // what a control's label says when it sets this kind of value (for the last-resort match)
  const ABOUT = { 'Ω': /resist|load|ohm|\bR/i, V: /volt|suppl|source|batter|amplitude|mains|emf|input|reference|excitation|\bV/i, A: /current|\bI/, F: /capacit|\bC\b/i, H: /induct|\bL\b/i };
  const SUPPLY_HINT = /suppl|source|batter|emf|\bV_?\{?(s|in|cc|dd|bb|ee|ref|supply)\}?\b|^\s*voltage\b/i;

  const canon = (s) => String(s).replace(/./g, (c) => SUB[c] || c).replace(/[_{}$\s]/g, '').toLowerCase();

  /** Names such as R₁, R_L, R_{TH}, Rf, V_S, Vin in a label, in canonical form. */
  function namesIn(label) {
    const out = [];
    String(label || '').replace(NAME_RE, (m, w) => {
      const marked = /[_]/.test(w) || new RegExp('[' + SUBS + ']').test(w);
      if (marked || (w.length <= 4 && !STOP.has(w.toLowerCase()))) out.push(canon(w));
      return m;
    });
    return out;
  }
  /** The name a part's label starts with ("R_1 = 4.7 kΩ" → "R_1"), or ''. */
  function partName(label) {
    const s = String(label || '').trim();
    if (!/^[RVICL]/.test(s)) return '';
    const m = s.match(new RegExp('^([RVI](?:_\\{[^}]*\\}|_[A-Za-z0-9]+|[' + SUBS + ']+|[A-Za-z0-9]*)|[CL](?:_\\{[^}]*\\}|_[A-Za-z0-9]+|[' + SUBS + ']+|\\d*)(?![A-Za-z0-9]))'));
    if (!m) return '';
    const w = m[1];
    const marked = /_/.test(w) || new RegExp('[' + SUBS + ']').test(w);
    return marked || (w.length <= 4 && !STOP.has(w.toLowerCase())) ? w : '';
  }
  /** "R_{TH}" → "R<sub>TH</sub>" */
  const nameHtml = (n) => U.esc(n).replace(/_\{([^}]*)\}|_(.)/g, (m, a, b) => '<sub>' + (a || b) + '</sub>');

  const parse = (text, unit) => D.partValue(String(text == null ? '' : text), unit);
  const close = (a, b) => Math.abs(a - b) <= 1e-12 + 0.006 * Math.max(Math.abs(a), Math.abs(b));
  const unitOf = (hit) => (hit.kind === 'resistor' ? 'Ω' : hit.kind === 'capacitor' ? 'F' : hit.kind === 'inductor' ? 'H' : hit.type === 'current' ? 'A' : 'V');
  const isReal = () => !!(EL.settings && EL.settings.get('parts') === 'real');

  function hitValue(hit, unit) {
    const own = unit === 'Ω' ? hit.ohms : unit === 'A' ? hit.amps : hit.volts;
    if (typeof own === 'number' && isFinite(own)) return own;
    const v = parse(hit.value, unit);
    return isFinite(v) ? v : parse(hit.label, unit);
  }

  /* ------------------------------------------------------------ hit test */
  /** The part drawn under a pointer position (client px) on a canvas, or null. */
  P.hitAt = function (cv, clientX, clientY) {
    const hits = cv && cv.__elHits;
    if (!hits || !hits.length) return null;
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const kx = cv.width / r.width;
    const px = (clientX - r.left) * kx, py = (clientY - r.top) * (cv.height / r.height);
    const pad = 5 * kx;
    let best = null, bestD = Infinity;
    hits.forEach((t) => {
      if (!t.edit) return;
      const dx = px - t.cx, dy = py - t.cy;
      const along = Math.abs(dx * t.ux + dy * t.uy), across = Math.abs(-dx * t.uy + dy * t.ux);
      if (along <= t.half + pad && across <= t.across + pad) {
        const d = Math.hypot(dx, dy);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
    });
    return best;
  };

  /* ----------------------------------------------------- the part's control */
  /** The sim's controls that set a value in this unit: sliders, dropdowns and button groups. */
  function controls(wrap, unit) {
    const out = [];
    wrap.querySelectorAll('.ctl-slider, .ctl-select, .ctl-seg').forEach((el) => {
      const label = el.labelText || '';
      const c = { el, label, names: namesIn(label), visible: !!el.offsetParent, text: '' };
      if (el.classList.contains('ctl-slider')) {
        if (typeof el.fmt !== 'function' || !el.input || el.input.disabled) return;
        c.kind = 'slider';
        try { c.text = String(el.fmt(Number(el.input.value))); } catch (e) { return; }
      } else if (el.classList.contains('ctl-select')) {
        const sel = el.input;
        if (!sel || sel.disabled || !sel.options) return;
        c.kind = 'select';
        const o = sel.options[sel.selectedIndex];
        c.text = o ? o.textContent : '';
      } else {
        if (!el.querySelector('.seg button')) return;
        c.kind = 'seg';
        const on = el.querySelector('.seg button[aria-pressed=true]');
        c.text = on ? on.textContent : '';
      }
      c.cur = parse(c.text, unit);
      if (isFinite(c.cur) && !/\//.test(c.text) && !SHARED.test(c.label) && !((unit === 'V' || unit === 'A') && NOT_SOURCE.test(c.label))) out.push(c);
    });
    return out;
  }
  const visibleFirst = (list) => list.slice().sort((a, b) => b.visible - a.visible);

  /**
   * Every part the sim drew in its latest pass, with what is known of it and the control behind it:
   * [{hit, unit, name, value, ctl, how}], how = 'name' | 'value' | 'only' (ctl null: fixed).
   */
  function analyse(wrap) {
    const hits = [], labels = [];
    wrap.querySelectorAll('canvas').forEach((cv) => {
      (cv.__elHits || []).forEach((t) => hits.push({ t, cv }));
      (cv.__elLabels || []).forEach((l) => labels.push({ l, cv }));
    });
    // each text drawn beside a part goes to the nearest part on its canvas
    const near = hits.map(() => []);
    labels.forEach(({ l, cv }) => {
      let best = -1, bd = Infinity;
      hits.forEach(({ t, cv: c2 }, k) => {
        if (c2 !== cv) return;
        const dx = l.x - t.cx, dy = l.y - t.cy;
        const da = Math.max(0, Math.abs(dx * t.ux + dy * t.uy) - t.half);
        const dc = Math.max(0, Math.abs(-dx * t.uy + dy * t.ux) - t.across);
        const d = Math.hypot(da, dc);
        if (d < bd && d <= 44 * t.scale) {
          bd = d;
          best = k;
        }
      });
      if (best >= 0) near[best].push({ text: l.text, d: bd });
    });
    // every part drawn takes the texts nearest to it; only the parts a learner can change are analyzed
    const res = hits.map(({ t }, k) => {
      if (!t.edit) return null;
      const unit = unitOf(t);
      const lead = unit === 'Ω' ? /^R/ : unit === 'F' ? /^C/ : unit === 'H' ? /^L/ : unit === 'A' ? /^I/ : /^[VE]/;
      const texts = (t.label ? [{ text: String(t.label) }] : []).concat(near[k].sort((a, b) => a.d - b.d));
      let name = '';
      let value = hitValue(t, unit);
      texts.forEach(({ text }) => {
        String(text).split('\n').forEach((line) => {
          if (!name) {
            const n = partName(line);
            if (n && lead.test(n)) name = n;
          }
          if (!isFinite(value)) value = parse(line, unit);
        });
      });
      return { hit: t, unit, name, nc: name ? canon(name) : '', value, ctl: null, how: '' };
    }).filter(Boolean);
    const pools = {};
    const ctlsOf = (unit) => pools[unit] || (pools[unit] = controls(wrap, unit));
    const otherName = (r, c) => r.nc && c.names.length && !c.names.includes(r.nc);
    res.forEach((r) => {
      const cs = ctlsOf(r.unit);
      const same = (c) => isFinite(r.value) && close(c.cur, r.value);
      if (r.nc) {
        const byName = cs.filter((c) => c.names.includes(r.nc));
        if (byName.length) {
          r.ctl = visibleFirst(byName).sort((a, b) => same(b) - same(a))[0];
          r.how = 'name';
          return;
        }
      }
      if (isFinite(r.value)) {
        const byVal = cs.filter((c) => same(c) && !otherName(r, c));
        if (byVal.length) {
          r.ctl = visibleFirst(byVal)[0];
          r.how = 'value';
        }
      }
    });
    // a control that another part has by its name is not this part's
    res.forEach((r) => {
      if (r.how === 'value' && res.some((q) => q !== r && q.how === 'name' && q.ctl.el === r.ctl.el)) {
        r.ctl = null;
        r.how = '';
      }
    });
    // the only part of its kind, with no name or value to go by, takes the only free control of its kind
    res.forEach((r) => {
      if (r.ctl || isFinite(r.value) || res.filter((q) => q.unit === r.unit).length !== 1) return;
      const cs = ctlsOf(r.unit).filter((c) => ABOUT[r.unit].test(c.label) && !otherName(r, c) && !res.some((q) => q.ctl && q.ctl.el === c.el));
      const vis = cs.filter((c) => c.visible);
      const pool = vis.length ? vis : cs;
      let c = pool.length === 1 ? pool[0] : null;
      if (!c && r.unit === 'V') {
        const sup = pool.filter((x) => SUPPLY_HINT.test(x.label));
        if (sup.length === 1) c = sup[0];
      }
      if (c) {
        r.ctl = c;
        r.how = 'only';
      }
    });
    return res;
  }

  /** Every setting of a control with the value it shows: {list: [{p, v}], vals: distinct values, sorted}. */
  function probe(c, unit) {
    const list = [];
    if (c.kind === 'select') {
      Array.from(c.el.input.options).forEach((o) => {
        const v = parse(o.textContent, unit);
        if (isFinite(v) && !o.disabled) list.push({ p: o.value, v });
      });
    } else if (c.kind === 'seg') {
      c.el.querySelectorAll('.seg button').forEach((b, k) => {
        const v = parse(b.textContent, unit);
        if (isFinite(v)) list.push({ p: k, v });
      });
    } else {
      const inp = c.el.input;
      const min = Number(inp.min), max = Number(inp.max);
      const st = inp.step === 'any' || !(Number(inp.step) > 0) ? 0 : Number(inp.step);
      const n = st ? Math.floor((max - min) / st + 1e-9) : 0;
      const pos = [];
      if (st && n <= 3000) for (let k = 0; k <= n; k++) pos.push(Number((min + k * st).toFixed(10)));
      else {
        for (let k = 0; k <= 600; k++) {
          let p = min + ((max - min) * k) / 600;
          if (st) p = Number((min + Math.round((p - min) / st) * st).toFixed(10));
          pos.push(p);
        }
      }
      pos.forEach((p) => {
        let t;
        try { t = String(c.el.fmt(p)); } catch (e) { return; }
        const v = parse(t, unit);
        if (isFinite(v)) list.push({ p, v });
      });
    }
    const vals = [];
    list.slice().sort((a, b) => a.v - b.v).forEach((e) => {
      if (!vals.length || !close(vals[vals.length - 1].v, e.v)) vals.push(e);
    });
    return { list, vals };
  }
  /** The entry nearest a value (on a log scale for resistances). */
  function nearest(vals, v, log) {
    let best = null, bd = Infinity;
    vals.forEach((e) => {
      const d = log && e.v > 0 && v > 0 ? Math.abs(Math.log(e.v / v)) : Math.abs(e.v - v);
      if (d < bd) {
        bd = d;
        best = e;
      }
    });
    return best;
  }
  /** Set the control as the learner would, so the sim hears an ordinary change. */
  function moveTo(c, entry) {
    if (c.kind === 'seg') {
      const b = c.el.querySelectorAll('.seg button')[entry.p];
      if (b) b.click();
      return;
    }
    const inp = c.el.input;
    inp.value = entry.p;
    if (c.kind === 'slider') inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const ctlHtml = (c) => (/\$/.test(c.label) ? EL.inline(c.label) : U.esc(c.label));

  /* --------------------------------------------------------- color code */
  const NAMES = ['Black', 'Brown', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet', 'Gray', 'White'];
  const TOLS = [['brown', 'Brown', '±1 %'], ['red', 'Red', '±2 %'], ['gold', 'Gold', '±5 %'], ['silver', 'Silver', '±10 %']];
  const tolColor = (k) => (k === 'gold' ? D.bandColors.gold : k === 'silver' ? D.bandColors.silver : D.bandColors.digits[k === 'brown' ? 1 : 2]);
  const multName = (e) => (e === -1 ? 'Gold' : e === -2 ? 'Silver' : NAMES[e]);
  const multColor = (e) => (e === -1 ? D.bandColors.gold : e === -2 ? D.bandColors.silver : D.bandColors.digits[e]);
  const multText = (e) => '×' + (e === -1 ? '0.1' : e === -2 ? '0.01' : e <= 3 ? String(Math.pow(10, e)) : '10' + U.sup(e));
  const bandValue = (b) => (b[0] * 10 + b[1]) * Math.pow(10, b[2]);

  /** A row of color swatches that works like a radio group (arrow keys move the choice). */
  function swatches(label, items, value, onPick) {
    const row = h('div.pe-swatches', { role: 'radiogroup', 'aria-label': label });
    const btns = items.map((it) => {
      const b = h('button.pe-sw', { type: 'button', role: 'radio', title: it.title, 'aria-label': it.title, 'data-v': String(it.v) });
      b.style.setProperty('--sw', it.color);
      if (it.light) b.classList.add('pe-sw-light');
      b.addEventListener('click', () => {
        set(it.v);
        onPick(it.v);
      });
      row.appendChild(b);
      return b;
    });
    function set(v) {
      btns.forEach((b, k) => {
        const on = String(items[k].v) === String(v);
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
    }
    row.addEventListener('keydown', (e) => {
      const k = btns.indexOf(document.activeElement);
      if (k < 0) return;
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const j = (k + step + btns.length) % btns.length;
      btns[j].focus();
      btns[j].click();
    });
    set(value);
    row.set = set;
    return row;
  }

  function resistorDialog(r) {
    const unit = 'Ω';
    const ctl = r.ctl;
    const pr = ctl ? probe(ctl, unit) : null;
    const known = r.value;
    const start = isFinite(known) ? known : ctl ? ctl.cur : 1000;
    let bands = D.resistorBands(start) || [1, 0, 3];
    if (bands[0] === 0) bands = [1, 0, bands[2]];
    let tol = 'gold';
    const name = r.name;

    const body = h('div.pe');
    if (name) body.appendChild(h('p.pe-part', { html: 'Resistor <b>' + nameHtml(name) + '</b> in this diagram' }));
    const cv = h('canvas.pe-preview', { 'aria-hidden': 'true' });
    const valueEl = h('p.pe-value', { 'aria-live': 'polite' });
    const readEl = h('p.pe-read');
    body.append(cv, valueEl, readEl);

    const rows = [];
    const addRow = (title, row) => {
      body.appendChild(h('div.pe-band', h('span.pe-band-label', title), row));
      rows.push(row);
      return row;
    };
    const digitItems = (from) => NAMES.slice(from).map((n, k) => ({ v: k + from, color: D.bandColors.digits[k + from], title: n + ', ' + (k + from), light: k + from === 9 }));
    const b1 = addRow('1st band: first digit', swatches('First band', digitItems(1), bands[0], (v) => { bands[0] = v; update(); }));
    const b2 = addRow('2nd band: second digit', swatches('Second band', digitItems(0), bands[1], (v) => { bands[1] = v; update(); }));
    const multItems = NAMES.map((n, k) => ({ v: k, color: D.bandColors.digits[k], title: n + ', ' + multText(k), light: k === 9 }))
      .concat([{ v: -1, color: D.bandColors.gold, title: 'Gold, ×0.1' }, { v: -2, color: D.bandColors.silver, title: 'Silver, ×0.01', light: true }]);
    const b3 = addRow('3rd band: multiplier', swatches('Multiplier band', multItems, bands[2], (v) => { bands[2] = v; update(); }));
    const b4 = addRow('4th band: tolerance', swatches('Tolerance band', TOLS.map(([k, n, p]) => ({ v: k, color: tolColor(k), title: n + ', ' + p, light: k === 'silver' })), tol, (v) => { tol = v; update(); }));

    const typed = h('input.pe-input', { type: 'text', inputmode: 'decimal', placeholder: 'e.g. 4.7k, 220, 1M', 'aria-label': 'Type a resistance' });
    const typedNote = h('span.pe-note');
    body.appendChild(h('label.pe-type', h('span', 'Or type a value'), typed, typedNote));
    typed.addEventListener('change', () => {
      const t = typed.value.trim();
      let v = /^\d+[RkKM]\d+$/.test(t) ? parse(t, unit) : U.parseNum(t, unit);
      if (!isFinite(v)) v = parse(t, unit);
      const bd = isFinite(v) && v > 0 ? D.resistorBands(v) : null;
      if (!bd || bd[0] === 0) {
        typedNote.textContent = 'Not a resistance the color code can show.';
        return;
      }
      setBands(bd);
      typedNote.textContent = close(bandValue(bd), v) ? '' : 'Rounded to two significant figures: ' + U.fmt(bandValue(bd), unit) + '.';
    });

    const ctlBox = h('div.pe-ctl');
    body.appendChild(ctlBox);
    let target = null;
    if (ctl && pr && pr.vals.length) {
      const lo = pr.vals[0].v, hi = pr.vals[pr.vals.length - 1].v;
      ctlBox.appendChild(h('p', { html: 'Changes <b>' + ctlHtml(ctl) + '</b> in this diagram (' + U.esc(U.fmt(lo, unit)) + ' to ' + U.esc(U.fmt(hi, unit)) + ').' }));
      const willEl = h('p.pe-will');
      ctlBox.appendChild(willEl);
      if (pr.vals.length <= 30) {
        const chips = h('div.pe-chips', { role: 'group', 'aria-label': 'Values this diagram offers' });
        pr.vals.forEach((e) => {
          const bd = D.resistorBands(e.v);
          if (!bd || bd[0] === 0) return;
          chips.appendChild(h('button.chip', { type: 'button', onclick: () => setBands(bd) }, U.fmt(e.v, unit)));
        });
        if (chips.children.length) ctlBox.append(h('p.pe-chips-label', 'Values it offers:'), chips);
      }
      ctlBox.willEl = willEl;
    } else {
      ctlBox.appendChild(h('p.pe-fixed', 'This resistor has a fixed value in this diagram, so it can’t be changed here. You can still use the bands to practice the color code.'));
    }

    function setBands(bd) {
      bands = bd.slice();
      b1.set(bands[0]);
      b2.set(bands[1]);
      b3.set(bands[2]);
      update();
    }
    function draw() {
      const W = Math.max(200, cv.clientWidth || 440), H = 96;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const k = Math.min(3.2, W / 120);
      const b = (W / k) * 0.94;
      g.translate((W - b * k) / 2, H / 2);
      g.scale(k, k);
      D.paintResistor(g, b, { bands, tolColor: tolColor(tol) });
    }
    function update() {
      const v = bandValue(bands);
      const tolText = TOLS.find((t) => t[0] === tol)[2];
      valueEl.textContent = U.fmt(v, unit) + '  ' + tolText;
      readEl.textContent = NAMES[bands[0]] + ' ' + bands[0] + ', ' + NAMES[bands[1]] + ' ' + bands[1] + ', ' + multName(bands[2]) + ' ' + multText(bands[2]) + ', ' + TOLS.find((t) => t[0] === tol)[1] + ' ' + tolText;
      if (ctlBox.willEl) {
        target = nearest(pr.vals, v, true);
        const exact = target && close(target.v, v);
        ctlBox.willEl.innerHTML = exact
          ? 'Apply sets it to <b>' + U.esc(U.fmt(target.v, unit)) + '</b>.'
          : 'It doesn’t offer ' + U.esc(U.fmt(v, unit)) + ': Apply sets the nearest value it has, <b>' + U.esc(U.fmt(target.v, unit)) + '</b>.';
      }
      draw();
    }

    const m = EL.ui.modal({
      title: 'Resistor color code',
      body,
      onClose: () => (P.open.busy = false),
      actions: ctl
        ? [{ label: 'Cancel' }, { label: 'Apply', kind: 'primary', onClick: () => { if (target) moveTo(ctl, target); } }]
        : [{ label: 'Close', kind: 'primary' }],
    });
    m.box.classList.add('pe-modal');
    requestAnimationFrame(update);
    // start on the bands (the modal would focus the text box, which opens a phone's keyboard)
    setTimeout(() => {
      const f = body.querySelector('.pe-sw[aria-checked=true]');
      if (f) f.focus();
    }, 60);
    return m;
  }

  /* ------------------------------------------- a value: sources, and passive parts as symbols */
  const PRESETS = [1.5, 3, 4.5, 5, 6, 9, 12, 15, 24];
  const WHAT = { 'Ω': 'resistance', F: 'capacitance', H: 'inductance', A: 'current', V: 'voltage' };
  const EG = { 'Ω': 'e.g. 4.7k, 330', F: 'e.g. 100n, 4.7u', H: 'e.g. 10m, 470u', A: 'e.g. 2m, 0.5', V: 'e.g. 9, 1.5, 500m' };
  const SUCH = { 'Ω': '4.7k for 4.7 kΩ.', F: '100n for 100 nF.', H: '10m for 10 mH.', A: '2m for 2 mA.', V: '9 or 1.5.' };

  function valueDialog(r) {
    const hit = r.hit;
    const unit = r.unit;
    const ctl = r.ctl;
    const pr = ctl ? probe(ctl, unit) : null;
    const known = r.value;
    const what = WHAT[unit];
    const source = hit.kind === 'source';
    const log = !source; // resistances, capacitances and inductances are compared by ratio
    const title = hit.kind === 'resistor' ? 'Resistor' : hit.kind === 'capacitor' ? 'Capacitor' : hit.kind === 'inductor' ? 'Inductor'
      : hit.type === 'current' ? 'Current source' : hit.type === 'ac' ? 'AC source' : 'Power source';
    const thing = source ? 'source' : title.toLowerCase();
    const name = r.name;
    const body = h('div.pe');
    if (name) body.appendChild(h('p.pe-part', { html: title + ' <b>' + nameHtml(name) + '</b> in this diagram' }));
    let chosen = null;

    if (!ctl || !pr || !pr.vals.length) {
      body.appendChild(h('p.pe-fixed', isFinite(known)
        ? 'This ' + thing + ' has a fixed ' + what + ' in this diagram: ' + U.fmt(known, unit) + '.'
        : 'This ' + thing + ' has a fixed ' + what + ' in this diagram, so it can’t be changed here.'));
    } else {
      const vals = pr.vals;
      const cur = nearest(vals, ctl.cur, log);
      let idx = Math.max(0, vals.indexOf(cur));
      const out = h('output.pe-src-value', { 'aria-live': 'polite' });
      const range = h('input.pe-range', { type: 'range', min: 0, max: vals.length - 1, step: 1, value: idx, 'aria-label': what.charAt(0).toUpperCase() + what.slice(1) });
      const minus = h('button.icon-btn.pe-step', { type: 'button', 'aria-label': 'Lower', title: 'Lower' }, '−');
      const plus = h('button.icon-btn.pe-step', { type: 'button', 'aria-label': 'Higher', title: 'Higher' }, '+');
      const set = (k) => {
        idx = Math.max(0, Math.min(vals.length - 1, k));
        range.value = idx;
        chosen = vals[idx];
        out.textContent = U.fmt(chosen.v, unit);
      };
      range.addEventListener('input', () => set(Number(range.value)));
      minus.addEventListener('click', () => set(idx - 1));
      plus.addEventListener('click', () => set(idx + 1));
      body.append(h('div.pe-src', h('span.pe-src-label', what.charAt(0).toUpperCase() + what.slice(1)), out), h('div.pe-src-row', minus, range, plus));

      const typed = h('input.pe-input', { type: 'text', inputmode: 'decimal', placeholder: EG[unit], 'aria-label': 'Type a ' + what });
      const note = h('span.pe-note');
      typed.addEventListener('change', () => {
        let v = U.parseNum(typed.value.trim(), unit);
        if (!isFinite(v)) v = parse(typed.value.trim() + (unit === 'Ω' ? ' Ω' : ''), unit); // 4k7, "4.7 kΩ"
        if (!isFinite(v) || (!source && !(v > 0))) {
          note.textContent = 'Type a number, such as ' + SUCH[unit];
          return;
        }
        const e = nearest(vals, v, log);
        set(vals.indexOf(e));
        note.textContent = close(e.v, v) ? '' : 'Nearest it offers: ' + U.fmt(e.v, unit) + '.';
      });
      body.appendChild(h('label.pe-type', h('span', 'Or type a value'), typed, note));

      if (unit === 'V' && hit.type === 'dc') {
        const lo = vals[0].v, hi = vals[vals.length - 1].v;
        const chips = h('div.pe-chips', { role: 'group', 'aria-label': 'Common battery and supply voltages' });
        PRESETS.filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9).forEach((v) => {
          chips.appendChild(h('button.chip', { type: 'button', onclick: () => { const e = nearest(vals, v, false); set(vals.indexOf(e)); } }, U.fmt(v, 'V')));
        });
        if (chips.children.length) body.append(h('p.pe-chips-label', 'Common values:'), chips);
      } else if (!source && vals.length <= 24) {
        const chips = h('div.pe-chips', { role: 'group', 'aria-label': 'Values this diagram offers' });
        vals.forEach((e, k) => chips.appendChild(h('button.chip', { type: 'button', onclick: () => set(k) }, U.fmt(e.v, unit))));
        body.append(h('p.pe-chips-label', 'Values it offers:'), chips);
      }
      body.appendChild(h('p.pe-ctl', { html: 'Changes <b>' + ctlHtml(ctl) + '</b> in this diagram (' + U.esc(U.fmt(vals[0].v, unit)) + ' to ' + U.esc(U.fmt(vals[vals.length - 1].v, unit)) + ').' }));
      set(idx);
    }

    const m = EL.ui.modal({
      title,
      body,
      onClose: () => (P.open.busy = false),
      actions: chosen
        ? [{ label: 'Cancel' }, { label: 'Apply', kind: 'primary', onClick: () => { if (chosen) moveTo(ctl, chosen); } }]
        : [{ label: 'Close', kind: 'primary' }],
    });
    m.box.classList.add('pe-modal');
    return m;
  }

  /** Open the editor for a part (from P.hitAt) of the sim in `wrap` (its figure.sim). */
  P.open = function (hit, wrap) {
    if (!hit || P.open.busy) return null;
    P.open.busy = true;
    try {
      const r = analyse(wrap).find((x) => x.hit === hit) || { hit, unit: unitOf(hit), name: partName(hit.label), value: hitValue(hit, unitOf(hit)), ctl: null };
      return hit.kind === 'resistor' && isReal() ? resistorDialog(r) : valueDialog(r);
    } catch (e) {
      P.open.busy = false;
      console.error('Part editor:', e);
      return null;
    }
  };
  P.open.busy = false;

  /** Is this part (from P.hitAt) one the sim has a control for? Worked out for the whole sim at most
   *  a few times a second, since a hover asks on every pointer move. */
  P.changeable = function (hit, wrap) {
    if (!hit || !wrap) return false;
    const now = Date.now();
    let c = wrap.__peCan;
    if (!c || now - c.at > 400) {
      const set = new Set();
      try {
        analyse(wrap).forEach((r) => r.ctl && set.add(r.hit.kind + ':' + Math.round(r.hit.cx) + ':' + Math.round(r.hit.cy)));
      } catch (e) { /* nothing changeable */ }
      c = wrap.__peCan = { at: now, set };
    }
    return c.set.has(hit.kind + ':' + Math.round(hit.cx) + ':' + Math.round(hit.cy));
  };

  // for tests and the console
  P._ = { namesIn, partName, analyse, probe, controls };
})();
