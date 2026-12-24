/* Sims battery-chain (drag the meter leads along a chain of batteries) and battery-table (fill in the
 * readings of a chain, with checking, hints and feedback on the usual mistakes). */
(function () {
  'use strict';
  const EL = window.EL, BT = EL.batt;
  const { h } = EL.util;
  const T = BT.text, WIDE = [860, 56], SLIM = [500, 32];
  const PICT = [['real', 'Real'], ['sym', 'Symbol']];
  BT.pt = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  BT.symStart = (params) => (params.draw ? params.draw === 'sym' : false);

  /* ================================================================= battery-chain */
  EL.sim('battery-chain', {
    title: 'Measure a chain of batteries',
    kind: 'interactive', category: 'analog', subcategory: 'basics',
    description: 'Drag a meter’s red and black leads along a chain of batteries, turn batteries around, move the ground, and see the voltage at every point as a staircase.',
    howto: '* Drag the **red** and **black** leads to any two test points, or choose the points with the buttons.\n* The meter shows the voltage at the red lead **compared with** the black one.\n* Click a battery to select it. Then **turn it around** or change its voltage.\n* The staircase shows the voltage at every point. Its 0 V line follows the black lead, or stays at **ground** when you connect one.\n* **Walk the path** goes from the black lead to the red one, one battery at a time.',
    defaults: { chain: 'w1', red: 'E', black: 'A' },
    create(root, params, ctx) {
      const start = BT.chains[params.chain] || BT.chains.w1;
      let cells = (params.cells || start.cells).map((c) => ({ v: c.v, rev: !!c.rev }));
      let gnd = params.ground != null ? BT.LET.indexOf(params.ground) : start.gnd, sel = null, sym = BT.symStart(params), key = params.cells ? 'own' : params.chain || 'w1';
      if (gnd < 0) gnd = null;
      let R = Math.min(cells.length, BT.LET.indexOf(params.red || 'E')), K = Math.min(cells.length, Math.max(0, BT.LET.indexOf(params.black || 'A')));
      let drag = null, walkT = null, [W, PAD] = WIDE;
      const N = () => cells.length, Y = 72;
      const box = h('div.bt-scroll'), out = h('div.bt-ledger', { 'aria-live': 'polite' });
      root.append(box, out);
      const loop = ctx.loop((dt) => {
        if (walkT == null) { loop.pause && loop.pause(); return; }
        walkT += Math.max(dt, 0.016) * 1.3;
        if (walkT >= Math.abs(R - K) + 0.6) walkT = null;
        draw();
      }, { autoplay: false });

      const sC = ctx.select({ label: 'Circuit', options: [['w1', 'Circuit 1 (10, 8, 5, 12 V)'], ['w2', 'Circuit 2, ground at C'], ['w3', 'Circuit 3 (6, 12, 4, 7 V)'], ['aid', 'Four 1.5 V cells, all one way'], ['split', 'Two 9 V, ground in the middle'], ['rnd', 'Random'], ['own', 'Your own']], value: key, onChange: load });
      const opts = () => Array.from({ length: N() + 1 }, (_, i) => [BT.LET[i], BT.LET[i]]);
      const gA = ctx.group('Leads');
      let sR = null, sK = null, sG = null;
      sR = ctx.segmented({ group: gA, label: 'Red lead on', options: 'ABCDE'.split('').map((x) => [x, x]), value: BT.LET[R], onChange: (x) => put('R', BT.LET.indexOf(x)) });
      sK = ctx.segmented({ group: gA, label: 'Black lead on (reference)', options: 'ABCDE'.split('').map((x) => [x, x]), value: BT.LET[K], onChange: (x) => put('K', BT.LET.indexOf(x)) });
      const gB = ctx.group('Chain');
      sG = ctx.select({ group: gB, label: 'Ground at', options: [['-', 'nowhere']].concat('ABCDE'.split('').map((x) => [x, x])), value: gnd == null ? '-' : BT.LET[gnd], onChange: (x) => { gnd = x === '-' ? null : BT.LET.indexOf(x); if (gnd > N()) gnd = N(); sync(); } });
      const bF = ctx.button('Turn battery around', () => { if (sel != null) { cells[sel].rev = !cells[sel].rev; own(); sync(); } }, 'small', 'shuffle', gB);
      const sV = ctx.slider({ group: gB, label: 'Its voltage', min: 0.5, max: 24, step: 0.5, value: 9, fmt: (x) => x + ' V', onInput: (x) => { if (sel != null) { cells[sel].v = x; own(); sync(); } } });
      ctx.button('Swap leads', () => { [R, K] = [K, R]; sync(); }, 'small', 'shuffle', gA);
      ctx.button('Walk the path', () => { if (R === K) return EL.ui.toast('Put the leads on two different points first.'); walkT = 0; loop.play(); }, 'small primary', 'play', gA);
      ctx.segmented({ label: 'Draw batteries as', options: PICT, value: sym ? 'sym' : 'real', onChange: (x) => { sym = x === 'sym'; draw(); } });
      const rV = ctx.readout('Meter'), rA = ctx.readout('A to the last point');

      function own() { key = 'own'; sC.set('own'); }
      function put(w, i) { i = Math.max(0, Math.min(N(), i)); if (w === 'R') R = i; else K = i; walkT = null; sync(); }
      function load(k) {
        key = k; sel = null;
        if (BT.chains[k]) { cells = BT.chains[k].cells.map((c) => Object.assign({}, c)); gnd = BT.chains[k].gnd; }
        else if (k === 'aid') { cells = [1, 1, 1, 1].map(() => ({ v: 1.5, rev: false })); gnd = null; }
        else if (k === 'split') { cells = [{ v: 9, rev: false }, { v: 9, rev: false }]; gnd = 1; }
        else if (k === 'rnd') { cells = BT.randomChain(RND); gnd = null; }
        R = Math.min(R, N()); K = Math.min(K, N());
        if (gnd != null) { K = gnd; if (R === K) R = N(); }
        sync();
      }
      const RND = { int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick: (a) => a[Math.floor(Math.random() * a.length)] };

      function draw() {
        const xs = BT.xs(N(), W, PAD), P = BT.levels(cells), z = gnd != null ? P[gnd] : P[K], L = P.map((p) => p - z), val = P[R] - P[K];
        const px = (i, w) => xs[i] + (R === K ? (w === 'R' ? 9 : -9) : 0);
        let s = BT.chain(cells, { W, pad: PAD, y: Y, sym, sel, gnd, attrs: (i) => `class="bt-cell" data-i="${i}" tabindex="0" role="button" aria-label="Battery ${i + 1}, ${BT.volt(cells[i].v)}, plus to the ${cells[i].rev ? 'left' : 'right'}. Press to select it."` });
        // meter with its leads
        const mx = W / 2, my = 226, jack = my - 37 + 9;
        const lead = (w) => { const red = w === 'R', jx = mx + (red ? 37 : -37), at = drag && drag.w === w ? drag : { x: px(red ? R : K, w), y: Y + 9 }; return BT.lead(`M${jx} ${jack}C${jx} ${jack - 34} ${at.x} ${at.y + 82} ${at.x} ${at.y + 46}`, red) +
          `<g class="bt-probe" data-w="${w}" tabindex="0" role="slider" aria-label="${red ? 'Red' : 'Black'} lead" aria-valuetext="at ${BT.LET[red ? R : K]}" aria-valuemin="0" aria-valuemax="${N()}" aria-valuenow="${red ? R : K}"><rect x="${at.x - 20}" y="${at.y - 14}" width="40" height="72" fill="transparent"/><path d="M${at.x} ${at.y - 3}V${at.y + 14}" stroke="#aab3c0" stroke-width="4" stroke-linecap="round"/><rect x="${at.x - 7}" y="${at.y + 11}" width="14" height="38" rx="6" fill="${red ? '#d03a2b' : '#20242c'}" style="stroke:${red ? '#7d1d13' : 'var(--c-muted)'}" stroke-width="2"/></g>`; };
        s += lead('K') + lead('R') + BT.meter(mx, my, BT.signed(val) + ' V', { jacks: 1, w: 148, h: 74 });
        // the staircase
        const y0 = 306, y1 = 446, lo = Math.min(0, ...L), hi = Math.max(0, ...L), sp = Math.max(2, hi - lo), YY = (v) => y1 - ((v - lo) / sp) * (y1 - y0), p = W < 600 ? 19 : 26;
        s += T(8, y0 - 27, (W < 600 ? 'Compared with ' : 'Voltage at each point, compared with ') + (gnd != null ? 'ground (' + BT.LET[gnd] + ')' : W < 600 ? 'black (' + BT.LET[K] + ')' : 'the black lead (' + BT.LET[K] + ')'), { a: 'start', sz: 14.5, c: 'var(--c-muted)' });
        s += `<path d="M20 ${YY(0)}H${W - 20}" style="stroke:var(--c-good);stroke-width:2;stroke-dasharray:3 6"/>` + (W < 600 && Math.abs(L[0]) < sp / 5 ? '' : T(6, YY(0) + (YY(0) > y1 - 6 ? -7 : 17), '0 V', { a: 'start', sz: 13, c: 'var(--c-good)', w: 700 }));
        cells.forEach((c, i) => { s += BT.path(`M${xs[i] + p} ${YY(L[i])}L${xs[i + 1] - p} ${YY(L[i + 1])}`, c.rev ? 'var(--c-neg)' : 'var(--c-pos)', 3.4) + T((xs[i] + xs[i + 1]) / 2 + (W < 600 ? (c.rev ? -14 : 16) : c.rev ? 26 : -26), (YY(L[i]) + YY(L[i + 1])) / 2 + (W < 600 ? 21 : 1), BT.signed(c.rev ? -c.v : c.v), { sz: 14.5, w: 700, c: c.rev ? 'var(--c-neg)' : 'var(--c-pos)' }); });
        L.forEach((v, i) => { s += BT.path(`M${xs[i] - p} ${YY(v)}H${xs[i] + p}`, 'var(--c-ink)', 4.5) + T(xs[i], YY(v) - 11, BT.svolt(v), { sz: 16, w: 700 }); });
        [['K', K], ['R', R]].forEach(([w, i]) => { s += `<circle cx="${px(i, w)}" cy="${YY(L[i])}" r="6.5" fill="${w === 'R' ? '#d03a2b' : '#20242c'}" style="stroke:var(--c-sim-bg);stroke-width:2"/>`; });
        xs.forEach((x, i) => { s += T(x, y1 + 26, BT.LET[i], { sz: 15, w: 700, c: 'var(--c-muted)' }); });
        if (walkT != null) {
          const n = Math.abs(R - K), t = Math.min(n, walkT), d = Math.sign(R - K), k = Math.min(n - 1, Math.floor(t)), u = t - k, a = K + d * k, b = a + d, e = Math.max(0, Math.min(1, (u - 0.15) / 0.7));
          const X = xs[a] + (xs[b] - xs[a]) * u, V = L[a] + (L[b] - L[a]) * e;
          s += `<circle cx="${f(X)}" cy="${Y}" r="10" style="fill:var(--c-warn);stroke:var(--c-ink);stroke-width:2.4"/><circle cx="${f(X)}" cy="${f(YY(V))}" r="9" style="fill:var(--c-warn);stroke:var(--c-ink);stroke-width:2.4"/>` + T(X, YY(V) + 30, BT.svolt(Math.round((V - L[K]) * 10) / 10), { sz: 15, w: 700, c: 'var(--c-warn)' });
        }
        box.innerHTML = BT.wrap(W, 484, 'Chain of ' + N() + ' batteries. The meter reads ' + BT.svolt(val) + ' with red on ' + BT.LET[R] + ' and black on ' + BT.LET[K], s, 'bt-svg');
      }
      const f = (n) => Math.round(n * 10) / 10;
      function sync() {
        const P = BT.levels(cells), val = P[R] - P[K];
        sR.set(BT.LET[R]); sK.set(BT.LET[K]); sG.set(gnd == null ? '-' : BT.LET[gnd]);
        [sR, sK].forEach((g) => g.querySelectorAll('button').forEach((b) => { b.disabled = BT.LET.indexOf(b.dataset.value) > N(); }));
        [...sG.input.options].forEach((q) => { q.hidden = q.disabled = q.value !== '-' && BT.LET.indexOf(q.value) > N(); });
        bF.disabled = sel == null; sV.input.disabled = sel == null; if (sel != null) sV.set(cells[sel].v);
        rV.set(BT.svolt(val)); rA.set(BT.svolt(P[N()]));
        const st = BT.walkText(cells, K, R);
        out.innerHTML = R === K ? '<p>Both leads are on the same point, so there is nothing between them: <b>0 V</b>.</p>'
          : '<p><b>From black (' + BT.LET[K] + ') to red (' + BT.LET[R] + '):</b></p><ol>' + st.map((x) => '<li>' + EL.inline(x) + '</li>').join('') + '</ol><p class="bt-sum">' + BT.sumText(cells, K, R) + ' V' + (val < 0 ? ' — negative, because ' + BT.LET[R] + ' is lower than ' + BT.LET[K] : val > 0 ? '' : ' — the batteries on the way cancel') + '</p>';
        draw(); ctx.emit(api.state());
      }
      const api = {
        state: () => { const P = BT.levels(cells), g = gnd == null ? null : BT.LET[gnd]; return Object.assign({ red: BT.LET[R], black: BT.LET[K], V: P[R] - P[K], ground: g, circuit: key, total: P[N()], turned: cells.map((c) => (c.rev ? '1' : '0')).join('') }, ...P.map((p, i) => ({ ['V' + BT.LET[i]]: gnd == null ? p : p - P[gnd] }))); },
        set(q) {
          if (q.circuit && q.circuit !== 'own') load(q.circuit);
          if (q.cells) { cells = q.cells.map((c) => Object.assign({}, c)); own(); R = Math.min(R, N()); K = Math.min(K, N()); }
          if (q.ground !== undefined) gnd = q.ground == null || q.ground === '-' ? null : BT.LET.indexOf(q.ground);
          if (q.red) R = BT.LET.indexOf(q.red);
          if (q.black) K = BT.LET.indexOf(q.black);
          sync();
        },
      };

      box.addEventListener('pointerdown', (e) => {
        const svg = box.querySelector('svg'), pr = e.target.closest && e.target.closest('.bt-probe');
        if (!pr) return;
        e.preventDefault(); walkT = null;
        drag = { w: pr.dataset.w, x: 0, y: 0 };
        const move = (ev) => { const p = BT.pt(box.querySelector('svg'), ev); drag.x = Math.max(12, Math.min(W - 12, p.x)); drag.y = Math.max(20, Math.min(250, p.y - 24)); draw(); };
        const up = () => {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          const xs = BT.xs(N(), W, PAD), d = drag; drag = null;
          let b = 0; xs.forEach((x, i) => { if (Math.abs(x - d.x) < Math.abs(xs[b] - d.x)) b = i; });
          put(d.w, d.x ? b : d.w === 'R' ? R : K); EL.ui.beep(true);
        };
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
        void svg;
      });
      const pick = (g) => { const i = +g.dataset.i; sel = sel === i ? null : i; sync(); const q = box.querySelector(`.bt-cell[data-i="${i}"]`); q && q.focus({ preventScroll: true }); };
      box.addEventListener('click', (e) => { const g = e.target.closest('.bt-cell'); if (g) pick(g); });
      box.addEventListener('keydown', (e) => {
        const g = e.target.closest('.bt-cell'), p = e.target.closest('.bt-probe');
        if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g); }
        if (p && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const w = p.dataset.w; put(w, (w === 'R' ? R : K) + (e.key === 'ArrowRight' ? 1 : -1)); const q = box.querySelector(`.bt-probe[data-w="${w}"]`); q && q.focus({ preventScroll: true }); }
      });
      sync();
      BT.fit(box, (n) => { [W, PAD] = n ? SLIM : WIDE; draw(); });
      return api;
    },
  });

  /* ================================================================= battery-table */
  EL.sim('battery-table', {
    title: 'Fill in the readings',
    kind: 'interactive', category: 'analog', subcategory: 'basics',
    description: 'A chain of batteries and a table of measurements: work out each reading with its sign, check it, and see the path for every row.',
    howto: '* Each row says where the **red** lead goes and where the **black** (reference) lead goes. Type the voltage the meter would show, with its **sign**. The **±** button changes the sign.\n* **Check** marks every row you filled in and tells you what went wrong.\n* **Show** puts the leads on the drawing and lists the steps.\n* **New circuit** makes another chain with new rows.',
    defaults: { chain: 'w1' },
    create(root, params, ctx) {
      let key = BT.chains[params.chain] ? params.chain : params.chain === 'rnd' ? 'rnd' : 'w1', cells, gnd, rows, show = null, sym = BT.symStart(params), [W, PAD] = WIDE;
      const box = h('div.bt-scroll'), tab = h('div.bt-table'), hint = h('div.bt-ledger', { 'aria-live': 'polite' });
      root.append(box, tab, hint);
      const RND = { int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick: (a) => a[Math.floor(Math.random() * a.length)] };
      const sC = ctx.select({ label: 'Circuit', options: [['w1', 'Circuit 1'], ['w2', 'Circuit 2, with ground'], ['w3', 'Circuit 3'], ['rnd', 'A new one']], value: key, onChange: load });
      ctx.button('Check', check, 'small primary', 'check');
      ctx.button('New circuit', () => { sC.set('rnd'); load('rnd'); }, 'small', 'shuffle');
      ctx.button('Clear answers', () => { rows.forEach((r) => { r.val = ''; r.mark = null; r.say = ''; }); show = null; build(); }, 'small');
      ctx.segmented({ label: 'Draw batteries as', options: PICT, value: sym ? 'sym' : 'real', onChange: (x) => { sym = x === 'sym'; draw(); } });
      const ro = ctx.readout('Correct');
      const ix = (x) => (x === 'G' ? gnd : BT.LET.indexOf(x));
      const ans = (r) => BT.reading(cells, ix(r.r), ix(r.k));

      function load(k) {
        key = k;
        if (k === 'rnd') {
          cells = BT.randomChain(RND); gnd = RND.int(0, 1) ? RND.int(1, 3) : null;
          const all = [];
          for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (a !== b) all.push(BT.LET[a] + BT.LET[b]);
          const pick = [];
          while (pick.length < 6) { const q = pick.length < 3 && gnd != null ? BT.LET[(gnd + RND.int(1, 4)) % 5] + 'G' : RND.pick(all); if (!pick.includes(q)) pick.push(q); }
          rows = pick;
        } else { const q = BT.chains[k]; cells = q.cells; gnd = q.gnd; rows = params.rows && k === params.chain ? params.rows : q.rows; }
        rows = rows.map((q) => ({ r: q[0], k: q[1], val: '', mark: null, say: '' }));
        show = null; build();
      }
      const name = (x) => (x === 'G' ? 'GND' : x);
      function build() {
        tab.innerHTML = '<table><thead><tr><th>Red lead on</th><th>Black lead on<br><small>(reference)</small></th><th>Meter shows</th><th><span class="bt-sr">Result</span></th></tr></thead><tbody></tbody></table>';
        const tb = tab.querySelector('tbody');
        rows.forEach((r, i) => {
          const inp = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Reading with red on ' + name(r.r) + ' and black on ' + name(r.k) + ', in volts', value: r.val });
          inp.addEventListener('input', () => { r.val = inp.value; r.mark = null; r.say = ''; paint(i); });
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { check(); const n = tb.querySelectorAll('input')[i + 1]; n && n.focus(); } });
          const flip = h('button.bt-sign', { type: 'button', 'aria-label': 'Change the sign', onclick: () => { const v = r.val.trim(); r.val = /^[-−]/.test(v) ? v.slice(1) : '−' + v.replace(/^\+/, ''); inp.value = r.val; r.mark = null; r.say = ''; paint(i); inp.focus(); } }, '±');
          const see = h('button.btn.btn-small', { type: 'button', onclick: () => { show = show === i ? null : i; draw(); } }, 'Show');
          tb.appendChild(h('tr', {}, h('td.bt-r', {}, name(r.r)), h('td.bt-k', {}, name(r.k)), h('td.bt-in', {}, h('span', {}, flip, inp, ' V')), h('td.bt-res', {}, h('span.bt-mark'), see)));
          paint(i);
        });
        draw();
      }
      function paint(i) {
        const r = rows[i], tr = tab.querySelectorAll('tbody tr')[i], m = tr.querySelector('.bt-mark');
        tr.className = r.mark == null ? '' : r.mark ? 'good' : 'bad';
        m.innerHTML = r.mark == null ? '' : r.mark ? EL.icon('check') + '<span>' + (r.say || 'Right') + '</span>' : EL.icon('x') + '<span>' + r.say + '</span>';
        ro.set(rows.filter((q) => q.mark).length + ' of ' + rows.length); ctx.emit(api.state());
      }
      const api = { state: () => ({ circuit: key, right: rows.filter((q) => q.mark).length, rows: rows.length }), set(q) { if (q.circuit) { sC.set(q.circuit); load(q.circuit); } if (q.answers) { rows.forEach((r, i) => { r.val = String(q.answers[i] != null ? q.answers[i] : ''); }); build(); check(); } if (q.solve) { rows.forEach((r) => { r.val = BT.signed(ans(r)); }); build(); check(); } } };
      function check() {
        let any = false;
        rows.forEach((r, i) => {
          const t = String(r.val).replace(/[−–]/g, '-').replace(',', '.').replace(/[Vv\s+]/g, '');
          if (t === '') { r.mark = null; r.say = ''; return paint(i); }
          any = true;
          const v = Number(t), a = ans(r), w = BT.walk(cells, ix(r.k), ix(r.r)), flat = w.reduce((s, q) => s + q.v, 0);
          if (!isFinite(v)) { r.mark = false; r.say = 'Type a number, such as −13'; }
          else if (Math.abs(v - a) < 0.011) { r.mark = true; r.say = a === 0 ? 'Right: they cancel' : 'Right'; }
          else {
            r.mark = false;
            r.say = Math.abs(v + a) < 0.011 ? 'Right size, wrong sign. Start at the black lead.'
              : Math.abs(Math.abs(v) - flat) < 0.011 ? 'You added a battery that is turned around.'
                : 'Not yet. Press Show for the path.';
          }
          paint(i);
        });
        if (!any) return EL.ui.toast('Type at least one reading first.');
        const ok = rows.every((q) => q.mark); EL.ui.beep(ok);
        if (ok) EL.ui.toast('All ' + rows.length + ' readings are right.', 'good');
      }
      function draw() {
        let s = BT.chain(cells, { W, pad: PAD, y: 62, sym, gnd });
        const xs = BT.xs(cells.length, W, PAD);
        if (gnd != null) s += T(xs[gnd] + 20, 62 + 37, 'GND', { a: 'start', sz: 13.5, c: 'var(--c-good)', w: 700 });
        let H = gnd != null || sym ? 118 : 96;
        if (show != null) {
          const r = rows[show], a = ix(r.r), b = ix(r.k), val = ans(r), y = 74;
          const dn = (i) => y + (gnd === i ? 32 : 0);
          H = 208;
          s += BT.lead(`M${W / 2 - 34} 143C${W / 2 - 34} 118 ${xs[b]} 140 ${xs[b]} ${dn(b)}`, false) + BT.lead(`M${W / 2 + 34} 143C${W / 2 + 34} 118 ${xs[a]} 140 ${xs[a]} ${dn(a)}`, true) + BT.meter(W / 2, 166, BT.signed(val) + ' V', { jacks: 1, w: 138, h: 66, sz: 22 });
          hint.innerHTML = '<p><b>Red on ' + name(r.r) + ', black on ' + name(r.k) + '.</b> Start at ' + BT.LET[b] + (r.k === 'G' ? ' (ground)' : '') + ' and walk to ' + BT.LET[a] + (r.r === 'G' ? ' (ground)' : '') + ':</p><ol>' + BT.walkText(cells, b, a).map((x) => '<li>' + EL.inline(x) + '</li>').join('') + '</ol><p class="bt-sum">' + BT.sumText(cells, b, a) + ' V</p>';
        } else hint.innerHTML = '';
        tab.querySelectorAll('tbody tr').forEach((tr, i) => tr.classList.toggle('on', i === show));
        tab.querySelectorAll('tbody .btn').forEach((b, i) => { b.textContent = i === show ? 'Hide' : 'Show'; });
        box.innerHTML = BT.wrap(W, H, 'Chain of ' + cells.length + ' batteries', s, 'bt-svg');
      }
      load(key);
      BT.fit(box, (n) => { [W, PAD] = n ? SLIM : WIDE; draw(); });
      return api;
    },
  });
})();
