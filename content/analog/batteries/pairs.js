/* Sims battery-pair (two batteries connected in four ways, with the currents that flow) and
 * battery-verdicts (which connections are allowed, and why). */
(function () {
  'use strict';
  const EL = window.EL, BT = EL.batt;
  const { h, fmt } = EL.util;
  const T = BT.text, E3 = { notation: 'engineering' };
  const amp = (i) => { const a = Math.abs(i); return a < 5e-4 ? '0 A' : fmt(Number(a.toPrecision(3)), 'A', E3); };

  /* ================================================================= battery-pair */
  const PRE = [
    ['aid', 'Series, both one way', { conn: 's', rev: false, E1: 1.5, E2: 1.5 }],
    ['opp', 'Series, one turned around', { conn: 's', rev: true, E1: 1.5, E2: 1.5 }],
    ['par', 'Parallel, + to +', { conn: 'p', rev: false, E1: 1.5, E2: 1.5 }],
    ['bad', 'Parallel, one turned around', { conn: 'p', rev: true, E1: 1.5, E2: 1.5 }],
    ['un', 'Parallel, 8 V and 2 V', { conn: 'p', rev: false, E1: 8, E2: 2 }],
  ];
  EL.sim('battery-pair', {
    title: 'Two batteries, connected every way',
    kind: 'interactive', category: 'analog', subcategory: 'basics',
    description: 'Connect two batteries in series or in parallel, turn one round, make them unequal, and watch the voltage and the current through each one.',
    howto: '* Pick one of the **ready-made connections**, or choose series or parallel yourself.\n* Click **battery 2** (or use the button) to turn it around.\n* Change the two voltages and the **internal resistance**, and switch the **load** on and off.\n* The moving dots show where current flows and which way. The verdict explains what you see.',
    defaults: { conn: 's', rev: false, E1: 1.5, E2: 1.5, r: 0.15, load: true },
    create(root, params, ctx) {
      let { conn, rev, E1, E2, r } = params, load = params.load !== false, sym = BT.symStart(params), RL = params.RL || 10, off = 0, S = {};
      const row = h('div.bt-pairrow'), box = h('div.bt-pairpic'), ver = h('div.bt-verdict', { 'aria-live': 'polite', html: '<b></b><p></p>' });
      row.append(box, ver); root.append(row);
      const loop = ctx.loop((dt) => { off = (off + dt) % 1000; flow(); });
      const sP = ctx.select({ label: 'Ready-made connections', options: PRE.map((p) => [p[0], p[1]]).concat([['own', 'Your own']]), value: 'own', onChange: (k) => { const q = PRE.find((p) => p[0] === k); if (q) { ({ conn, rev, E1, E2 } = q[2]); sync(); } } });
      const sC = ctx.segmented({ label: 'Connection', options: [['s', 'Series'], ['p', 'Parallel']], value: conn, onChange: (x) => { conn = x; sync(); } });
      ctx.button('Turn battery 2 around', () => { rev = !rev; sync(); }, 'small primary', 'shuffle');
      const tL = ctx.toggle({ label: 'Load connected (10 Ω)', value: load, onChange: (x) => { load = x; sync(); } });
      const s1 = ctx.slider({ label: 'Battery 1', min: 0.5, max: 12, step: 0.5, value: E1, fmt: (x) => x + ' V', onInput: (x) => { E1 = x; sync(); } });
      const s2 = ctx.slider({ label: 'Battery 2', min: 0.5, max: 12, step: 0.5, value: E2, fmt: (x) => x + ' V', onInput: (x) => { E2 = x; sync(); } });
      const sr = ctx.segmented({ label: 'Internal resistance of each', options: [['0.02', '0.02 Ω'], ['0.15', '0.15 Ω'], ['1.5', '1.5 Ω']], value: String(r), onChange: (x) => { r = Number(x); sync(); } });
      ctx.segmented({ label: 'Draw batteries as', options: [['real', 'Real'], ['sym', 'Symbol']], value: sym ? 'sym' : 'real', onChange: (x) => { sym = x === 'sym'; draw(); } });
      const rV = ctx.readout('Voltmeter'), r1 = ctx.readout('Current out of battery 1'), r2 = ctx.readout('Current out of battery 2'), rL = ctx.readout('Load current'), rH = ctx.readout('Heat inside the batteries');

      function calc() {
        const e2 = rev ? -E2 : E2;
        let V, I1, I2, IL;
        if (conn === 's') { IL = load ? (E1 + e2) / (RL + 2 * r) : 0; V = E1 + e2 - IL * 2 * r; I1 = IL; I2 = rev ? -IL : IL; }
        else { const g = 1 / r; V = (E1 * g + e2 * g) / (2 * g + (load ? 1 / RL : 0)); IL = load ? V / RL : 0; I1 = (E1 - V) * g; I2 = (rev ? -1 : 1) * (e2 - V) * g; }
        // I1, I2: out of each battery's own + terminal (negative = driven backward)
        const heat = (I1 * I1 + I2 * I2) * r, circ = conn === 'p' ? Math.max(0, Math.abs(E1 - e2) / (2 * r)) : 0;
        return { V, I1, I2, IL, heat, circ, e2 };
      }
      function verdict() {
        const { V, circ, IL } = S, eq = Math.abs(E1 - E2) < 1e-9, N = BT.num, d = N(Math.abs(E1 - E2));
        if (conn === 's' && !rev) return ['good', 'Series-aiding: ' + N(E1 + E2) + ' V', 'The + of one battery joins the − of the other, so both push the same way and the voltages add: ' + N(E1) + ' + ' + N(E2) + ' = ' + N(E1 + E2) + ' V. The same current runs through both.' + (load ? ' With the load on, the meter shows a little less, because some voltage is lost inside the batteries.' : '')];
        if (conn === 's') return eq ? ['warn', 'Series-opposing: 0 V', 'Two equal batteries push against each other: ' + N(E1) + ' − ' + N(E2) + ' = 0 V. Nothing flows, even with the load on. It does no harm, and no work either.']
          : ['warn', 'Series-opposing: ' + d + ' V', 'They push against each other, so you get the difference, with the polarity of the larger one. ' + (load ? 'The current (' + amp(IL) + ') runs **backward** through the weaker battery. A rechargeable battery is charged by that; an ordinary one can leak.' : 'With no load there is no loop, so no current flows and nothing is harmed. Switch the load on to see who loses.')];
        if (rev) return ['bad', 'Never do this: ' + amp(circ) + ' around and around', 'The + of each battery is wired to the − of the other. Go around the loop and the voltages add: ' + N(E1) + ' + ' + N(E2) + ' = ' + N(E1 + E2) + ' V, with only the internal resistance to limit the current: ' + N(E1 + E2) + ' V / ' + N(2 * r) + ' Ω = ' + amp(circ) + '. The batteries get hot and die, and the meter reads ' + (eq ? '0 V' : BT.volt(Math.round(V * 100) / 100)) + ', as if they were empty.'];
        if (!eq) return ['bad', 'Not allowed: ' + amp(circ) + ' with no load at all', 'The voltages differ by ' + d + ' V. That difference drives ' + d + ' V / ' + N(2 * r) + ' Ω = ' + amp(circ) + ' out of battery ' + (E1 > E2 ? 1 : 2) + ' and backward into battery ' + (E1 > E2 ? 2 : 1) + '. The stronger one empties itself into the weaker one.'];
        return ['good', 'Parallel: ' + N(E1) + ' V, twice the current', 'Same voltage, + to + and − to −. Around the loop the two cancel, so nothing circulates. The voltage stays ' + N(E1) + ' V, and each battery supplies half of the load current' + (load ? ': ' + amp(IL / 2) + ' each' : '') + '. Together they last twice as long.'];
      }
      let paths = [];
      function draw() {
        const hot = Math.min(1, (S.heat || 0) / 12), Wd = 520, H = 316, sg = (d, i) => ({ d, i });
        let s = '', wires, mt;
        paths = [];
        if (conn === 's') {
          const y = 92, xl = 40, xr = 480, yb = 262;
          wires = `M${xl} ${y}H${xr}V${yb}H${xl}Z`;
          s += BT.path(wires) + (sym ? `<rect x="138" y="88" width="12" height="8" style="fill:var(--c-sim-bg)"/><rect x="332" y="88" width="12" height="8" style="fill:var(--c-sim-bg)"/>` : '');
          s += BT.cell(144, y, { v: E1, sym, hot }) + BT.cell(338, y, { v: E2, dir: rev ? 'l' : 'r', sym, hot, attrs: 'class="bt-cell" tabindex="0" role="button" aria-label="Battery 2. Press to turn it around."' });
          s += T(144, y - 38, 'Battery 1', { sz: 14, c: 'var(--c-muted)' }) + T(338, y - 38, 'Battery 2', { sz: 14, c: 'var(--c-muted)' });
          mt = [260, 176]; s += BT.lead(`M${xl} 176H190`, false) + BT.lead(`M330 176H${xr}`, true) + BT.meter(260, 176, BT.num(Math.round(S.V * 100) / 100) + ' V', { w: 142, h: 54 });
          s += loadSvg(260, yb);
          paths.push(sg(`M${xr} ${y + 6}V${yb}H${load ? 312 : 290}`, S.IL), sg(`M${load ? 208 : 230} ${yb}H${xl}V${y + 6}`, S.IL));
          if (load) paths.push(sg(`M${xl} ${y}H78`, S.IL), sg(`M208 ${y}H274`, S.IL), sg(`M404 ${y}H${xr}`, S.IL));
        } else {
          const yt = 40, yb = 276, a = 78, b = 206, c = 334, d = 452;
          s += BT.path(`M${a} ${yt}H${d}V${yb}H${a}ZM${b} ${yt}V${yb}`) + (sym ? `<rect x="74" y="152" width="8" height="12" style="fill:var(--c-sim-bg)"/><rect x="202" y="152" width="8" height="12" style="fill:var(--c-sim-bg)"/>` : '');
          s += BT.cell(a, 158, { v: E1, dir: 'u', len: 118, th: 48, sym, hot }) + BT.cell(b, 158, { v: E2, dir: rev ? 'd' : 'u', len: 118, th: 48, sym, hot, attrs: 'class="bt-cell" tabindex="0" role="button" aria-label="Battery 2. Press to turn it around."' });
          s += T(a, 304, 'Battery 1', { sz: 14, c: 'var(--c-muted)' }) + T(b, 304, 'Battery 2', { sz: 14, c: 'var(--c-muted)' });
          s += BT.lead(`M${c} ${yt}V126`, true) + BT.lead(`M${c} 190V${yb}`, false) + BT.meter(c, 158, BT.num(Math.round(S.V * 100) / 100) + ' V', { w: 128, h: 58, sz: 22 });
          s += loadSvg(d, 158, 1);
          const e2 = rev ? -S.I2 : S.I2;
          paths.push(sg(`M${a} 98V${yt}H${b}`, S.I1), sg(`M${b} ${yb}H${a}V218`, S.I1), sg(`M${b} 98V${yt}`, e2), sg(`M${b} ${yb}V218`, e2));
          if (load) paths.push(sg(`M${b} ${yt}H${d}V118`, S.IL), sg(`M${d} 200V${yb}H${b}`, S.IL));
        }
        if (S.heat > 6) s += (conn === 's' ? [[144, 60], [338, 60]] : [[78, 88], [206, 88]]).map(([x, y]) => `<g class="bt-smoke" fill="none" style="stroke:var(--c-muted)" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M${x - 34} ${y}q-10 -10 0 -20t0 -20M${x + 34} ${y}q-10 -10 0 -20t0 -20"/></g>`).join('');
        s += '<g class="bt-flow"></g>';
        box.innerHTML = BT.wrap(Wd, H, 'Two batteries in ' + (conn === 's' ? 'series' : 'parallel') + (rev ? ', battery 2 turned around' : '') + '. The voltmeter reads ' + BT.volt(S.V), s, 'bt-svg');
        flow(true);
      }
      const loadSvg = (x, y, v) => {
        const on = Math.abs(S.IL) > 1e-3;
        const z = 'M-52 0H-28l4 -11 8 22 8 -22 8 22 8 -22 8 22 8 -22 4 11H52';
        if (!load) return `<g transform="translate(${x} ${y})${v ? ' rotate(90)' : ''}"><rect x="-54" y="-6" width="108" height="12" style="fill:var(--c-sim-bg)"/><path d="M-52 0H-24M24 0H52M-24 0L20 -20" style="stroke:var(--c-wire);stroke-width:3;fill:none;stroke-linecap:round"/><circle cx="-24" r="4" style="fill:var(--c-ink)"/><circle cx="24" r="4" style="fill:var(--c-ink)"/></g>` + (v ? T(x - 14, y + 62, 'load off', { a: 'end', sz: 14, c: 'var(--c-muted)' }) : T(x, y + 34, 'load off', { sz: 14, c: 'var(--c-muted)' }));
        return `<g transform="translate(${x} ${y})${v ? ' rotate(90)' : ''}"><rect x="-54" y="-6" width="108" height="12" style="fill:var(--c-sim-bg)"/><path d="${z}" style="stroke:${on ? 'var(--c-analog)' : 'var(--c-ink)'};stroke-width:3;fill:none;stroke-linejoin:round"/></g>` + (v ? T(x - 14, y + 62, '10 Ω', { a: 'end', sz: 15 }) : T(x, y + 36, '10 Ω', { sz: 15 }));
      };
      function flow(fresh) {
        const g = box.querySelector('.bt-flow');
        if (!g) return;
        if (fresh) g.innerHTML = paths.map((p) => (Math.abs(p.i) < 5e-4 ? '' : `<path d="${p.d}" style="fill:none;stroke:var(--c-warn);stroke-width:7;stroke-linecap:round;stroke-dasharray:0.1 17"/>`)).join('');
        const dir = EL.settings.get('currentFlow') === 'electron' ? -1 : 1, el = g.children;
        let k = 0;
        paths.forEach((p) => { if (Math.abs(p.i) < 5e-4) return; const sp = 14 + 22 * Math.log10(1 + Math.abs(p.i) * 20); el[k++].style.strokeDashoffset = String(-((off * sp * Math.sign(p.i) * dir) % 17)); });
      }
      function sync() {
        S = calc();
        sC.set(conn); tL.set(load); s1.set(E1); s2.set(E2); sr.set(String(r));
        const hit = PRE.find((p) => p[2].conn === conn && p[2].rev === rev && p[2].E1 === E1 && p[2].E2 === E2); sP.set(hit ? hit[0] : 'own');
        const [k, t, p] = verdict();
        ver.className = 'bt-verdict ' + k; ver.firstChild.textContent = t; ver.lastChild.innerHTML = EL.inline(p);
        const back = (i) => (i < -5e-4 ? ' backward' : '');
        rV.set(BT.num(Math.round(S.V * 100) / 100) + ' V'); r1.set(amp(S.I1) + back(S.I1)); r2.set(amp(S.I2) + back(S.I2)); rL.set(amp(S.IL)); rH.set(S.heat < 5e-4 ? '0 W' : fmt(Number(S.heat.toPrecision(3)), 'W', E3));
        draw(); ctx.emit(api.state());
      }
      const turn = (e) => { if (e.target.closest('.bt-cell')) { e.preventDefault(); rev = !rev; sync(); } };
      box.addEventListener('click', turn);
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') turn(e); });
      const api = { state: () => ({ conn, rev, E1, E2, r, load, V: S.V, I1: S.I1, I2: S.I2, IL: S.IL, circ: S.circ, heat: S.heat }), set(p) { if (p.conn) conn = p.conn; if (p.rev != null) rev = p.rev; if (p.E1) E1 = p.E1; if (p.E2) E2 = p.E2; if (p.r) r = p.r; if (p.load != null) load = p.load; sync(); } };
      ctx.onSettings(() => flow(true));
      sync();
      return api;
    },
  });

  /* ================================================================= battery-verdicts */
  const s = (...c) => ({ t: 's', c: c.map((v) => ({ v: Math.abs(v), rev: v < 0 })) });
  const p = (...b) => ({ t: 'p', b: b.map((q) => [].concat(q).map((v) => ({ v: Math.abs(v), dn: v < 0 }))) });
  const ring = (...c) => ({ t: 'ring', c: c.map((v) => ({ v: Math.abs(v), rev: v < 0 })) });
  BT.spec = { s, p, ring };
  const SETS = {
    ws: { n: 'First round', list: [p(3, 3), p(-3, 3), p(8, 2), s(2, 6), s(-2, 6), s(5, -5)] },
    more: { n: 'Second round', list: [p([1.5, 1.5], 3), p([1.5, 1.5], 1.5), ring(1.5, 1.5, 1.5), p(12, -12), { t: 'short', v: 9 }, s(9, 9, 9)] },
  };
  BT.sets = SETS;
  EL.sim('battery-verdicts', {
    title: 'Allowed or not?',
    kind: 'interactive', category: 'analog', subcategory: 'basics',
    description: 'Twelve ways to connect batteries. Decide which ones are allowed before the current decides for you.',
    howto: '* Look at the **+ and −** of every battery and follow the wires.\n* Ask two questions: is there a **closed loop**, and do the voltages in it **cancel**?\n* Press **Allowed** or **Not allowed** on each card. The card then tells you the output voltage or the short-circuit current.\n* The currents are worked out with 0.15 Ω inside every battery.',
    defaults: { set: 'ws' },
    create(root, params, ctx) {
      let set = SETS[params.set] ? params.set : 'ws', pick = {}, sym = BT.symStart(params);
      const grid = h('div.bt-cards'); root.append(grid);
      ctx.segmented({ label: 'Cards', options: Object.entries(SETS).map(([k, v]) => [k, v.n]), value: set, onChange: (k) => { set = k; pick = {}; draw(); } });
      ctx.button('Start again', () => { pick = {}; draw(); }, 'small', 'reset');
      ctx.segmented({ label: 'Draw batteries as', options: [['real', 'Real'], ['sym', 'Symbol']], value: sym ? 'sym' : 'real', onChange: (x) => { sym = x === 'sym'; draw(); } });
      const ro = ctx.readout('Right');
      const st = () => { const L = SETS[set].list; return { set, done: Object.keys(pick).length, right: L.filter((q, i) => pick[i] != null && pick[i] === BT.judge(q).ok).length, cards: L.length }; };
      function draw(at) {
        grid.innerHTML = '';
        SETS[set].list.forEach((q, i) => {
          const j = BT.judge(q), d = pick[i], good = d === j.ok;
          const card = h('div.bt-card' + (d == null ? '' : j.ok ? '.ok' : '.no'), { html: BT.pairSvg(q, { sym }) });
          if (d == null) card.append(h('div.bt-choose', {}, EL.ui.button('Allowed', () => { pick[i] = true; done(i, j.ok === true); }, 'small'), EL.ui.button('Not allowed', () => { pick[i] = false; done(i, j.ok === false); }, 'small')));
          else card.append(h('div.bt-why', { tabindex: '-1', html: '<b>' + EL.icon(good ? 'check' : 'x') + (good ? 'You are right: ' : 'Look again: ') + (j.ok ? 'allowed' : 'not allowed') + '</b><p>' + EL.inline(j.why) + '</p>' }));
          grid.append(card);
          if (at === i) card.querySelector('.bt-why').focus({ preventScroll: true });
        });
        const S = st(); ro.set(S.right + ' of ' + S.cards); ctx.emit(S);
      }
      function done(i, ok) { EL.ui.beep(ok); draw(i); const S = st(); if (S.done === S.cards) EL.ui.toast(S.right + ' of ' + S.cards + ' right.', S.right === S.cards ? 'good' : 'info'); }
      draw();
      return { state: st, set(q) { if (q.set) { set = q.set; pick = {}; } if (q.solve) SETS[set].list.forEach((c, i) => { pick[i] = BT.judge(c).ok; }); draw(); } };
    },
  });
})();
