/* Component gallery: its page in the site.
 *
 * #components shows every component by category; the Real | Symbols switch changes all pictures.
 * #component-<id> opens the gallery with that component explained. The site's search finds
 * components through EL.components.all (js/app.js). The same gallery is the tool component-gallery, which its
 * entry in Extra Materials embeds (lesson.js). Styles: css/components.css.
 */
(function () {
  'use strict';
  const EL = window.EL, A = window.ATLAS;
  const { h, esc, debounce } = EL.util;
  const all = A.cats.flatMap((c) => c.items.map((i) => Object.assign(i, { cat: c })));
  const byId = Object.fromEntries(all.map((i) => [i.id, i]));
  EL.components = { all, byId, cats: A.cats };

  EL.router.prefixes.push('component');
  EL.router.groups.component = EL.router.groups.components = 'tools';
  EL.router.titles.components = EL.router.titles.component = 'Component gallery';

  const svg = (inner, label) => `<svg viewBox="0 0 200 150" role="img" aria-label="${esc(label)}">${inner}</svg>`;
  const symbol = (i, iec) => { A.flag.iec = iec; const r = i.sym(); A.flag.iec = false; return r; };
  const file = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" width="800" height="600">${inner.replace(/var\(--[os],(#\w+)\)/g, '$1')}</svg>`;
  const plain = (t) => ' ' + t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
  all.forEach((i) => { i.head = plain(`${i.name} ${i.cat.name} ${i.ref}`); i.body = plain(`${i.does} ${i.used} ${i.spot}`); });

  /** Words match the start of a word in the name first; only if no name matches is the text searched. */
  function find(query) {
    const words = plain(query).split(' ').filter(Boolean);
    if (!words.length) return all;
    const names = all.filter((i) => words.every((w) => i.head.includes(' ' + w)));
    return names.length ? names : all.filter((i) => words.every((w) => (i.head + i.body).includes(' ' + w)));
  }

  /** embed: inside a tool frame, without the page's heading and without touching the address. */
  function gallery(view, first, embed) {
    let mode = EL.store.get('componentsView', 'real') === 'symbol' ? 'symbol' : 'real', query = '', open = null, from = null;
    const H = embed ? 'h4' : 'h2';   // a lesson lists its h2 and h3 headings under “On this page”
    const pic = (i) => (mode === 'real' ? svg(i.real(), i.name) : svg(symbol(i, false), i.name + ', symbol'));
    const url = (hash) => { if (embed) return; try { history.replaceState(history.state, '', '#' + hash); } catch (e) { /* the address stays as it was */ } };

    if (!embed) view.append(h('nav.crumbs', h('a', { href: '#tools' }, 'Tools'), h('span', 'Component gallery')),
      h('header.page-head', h('h1', 'Component gallery'), h('p.lead', `${all.length} electronic components in ${A.cats.length} categories. Click one to see what it does, where it is used and how to recognize it.`)));

    const real = h('button', { type: 'button' }, 'Real'), sym = h('button', { type: 'button' }, 'Symbols');
    const input = h('input.q-input', { type: 'search', placeholder: 'Search components', 'aria-label': 'Search components', autocomplete: 'off' });
    const count = h('span.cg-count', { 'aria-live': 'polite' });
    const cats = h('nav.cg-cats', { 'aria-label': 'Categories' });
    const list = h('div.cg-list');
    const bar = h('div.cg-bar', h('div.cg-tools', h('div.cg-switch', { role: 'group', 'aria-label': 'Show pictures as' }, real, sym), input, count), cats);
    const root = h('div.cg' + (embed ? '.cg-embed' : ''), bar, list);
    view.appendChild(root);

    /** Bring a category to the top of the page, or of the frame when embedded. */
    function go(sec) {
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      if (embed) root.scrollTo({ top: sec.offsetTop - bar.offsetHeight, behavior });
      else sec.scrollIntoView({ behavior });
    }
    function draw() {
      const hit = new Set(find(query));
      list.innerHTML = A.cats.map((c) => {
        const items = c.items.filter((i) => hit.has(i));
        return items.length ? `<section data-cat="${c.id}"><div class="cg-head"><${H}>${c.name}</${H}><p>${c.intro}</p></div><ul>${items.map((i) => `<li><button type="button" data-id="${i.id}"><span class="cg-pic">${pic(i)}</span><span>${i.name}</span></button></li>`).join('')}</ul></section>` : '';
      }).join('') || '<p class="muted cg-none">No component matches that. Try a shorter word, such as “diode” or “switch”.</p>';
      count.textContent = query.trim() ? `${hit.size} found` : '';
      cats.innerHTML = '';
      A.cats.filter((c) => c.items.some((i) => hit.has(i))).forEach((c) => cats.appendChild(h('button', { type: 'button', onclick: () => go(list.querySelector(`[data-cat="${c.id}"]`)) }, c.name)));
    }
    function setMode(m, save) {
      mode = m;
      if (save) EL.store.set('componentsView', m);
      real.setAttribute('aria-pressed', String(m === 'real'));
      sym.setAttribute('aria-pressed', String(m === 'symbol'));
      list.querySelectorAll('button[data-id]').forEach((b) => { b.firstChild.innerHTML = pic(byId[b.dataset.id]); });
    }

    /* the explanation */
    const icon = (name, label, fn) => h('button.icon-btn', { type: 'button', 'aria-label': label, title: label, html: EL.icon(name), onclick: fn });
    const dCat = h('span.cg-dcat'), dTitle = h('h2', { id: 'cg-title' }), body = h('div.cg-body');
    const dlg = h('dialog.cg.cg-dialog', { 'aria-labelledby': 'cg-title' },
      h('div.cg-top', h('div', dCat, dTitle), icon('chevronLeft', 'Previous component', () => step(-1)), icon('chevron', 'Next component', () => step(1)), icon('x', 'Close', () => dlg.close())), body);
    view.appendChild(dlg);
    function show(id) {
      const i = byId[id];
      if (!i) return;
      open = id;
      const us = symbol(i, false), iec = symbol(i, true), two = us !== iec;
      dCat.textContent = i.cat.name;
      dTitle.textContent = i.name;
      body.innerHTML = `<div class="cg-pics"><figure>${svg(i.real(), i.name)}<figcaption>Real part</figcaption></figure>
        <figure>${svg(us, i.name + ' symbol')}<figcaption>${two ? 'Symbol (US)' : 'Symbol'}</figcaption></figure>
        ${two ? `<figure>${svg(iec, i.name + ' international symbol')}<figcaption>Symbol (international)</figcaption></figure>` : ''}</div>
        <p class="cg-does">${i.does}</p>
        <dl><dt>Where it is used</dt><dd>${i.used}</dd><dt>How to recognize it</dt><dd>${i.spot}</dd><dt>Good to know</dt><dd>${i.tip}</dd>
        ${i.ref === '—' ? '' : `<dt>Letter on a circuit board</dt><dd><b>${i.ref}</b> followed by a number, such as ${i.ref}1</dd>`}</dl>`;
      const copy = (label, get) => EL.ui.button(label, () => {
        try { navigator.clipboard.writeText(file(get())).then(() => EL.ui.toast('Copied', 'good'), () => EL.ui.toast('Copying is blocked here', 'bad')); } catch (e) { EL.ui.toast('Copying is blocked here', 'bad'); }
      }, '', 'copy');
      body.appendChild(h('div.btn-row', copy('Copy picture as SVG', () => i.real()), copy('Copy symbol as SVG', () => us)));
      if (!dlg.open) { from = document.activeElement; dlg.showModal(); }
      body.scrollTop = 0;
      url('component-' + id);
    }
    function step(n) {
      const l = find(query), k = l.findIndex((i) => i.id === open);
      if (l.length) show(l[k < 0 ? 0 : (k + n + l.length) % l.length].id);
    }
    dlg.addEventListener('close', () => {
      open = null;
      if (!dlg.isConnected) return;
      url('components');
      const back = from && from.isConnected && from !== document.body ? from : null;
      if (back) back.focus({ preventScroll: true });
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });

    list.addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) show(b.dataset.id); });
    real.onclick = () => setMode('real', true);
    sym.onclick = () => setMode('symbol', true);
    input.addEventListener('input', debounce(() => { query = input.value; draw(); }, 80));
    draw();
    setMode(mode);
    if (first) setTimeout(() => { if (root.isConnected) show(first); }, 0);
  }

  EL.sim('component-gallery', {
    title: 'Component gallery',
    kind: 'tool', category: 'calculator', subcategory: 'reference-tools',
    description: all.length + ' electronic components in ' + A.cats.length + ' categories, as real parts or as circuit symbols. Click one to see what it does, where it is used and how to recognize it.',
    create(root) { gallery(root, null, true); return { state: () => ({}), set() {} }; },
  });

  EL.pages.components = (view) => gallery(view);
  EL.pages.component = (view, id) => (byId[id] ? gallery(view, id) : EL.pages.notfound(view, 'component-' + id));
})();
