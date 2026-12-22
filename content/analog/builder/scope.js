/* Analog circuit builder: the oscilloscope and the Bode plot beside the drawing.
 * EL.analogBuilder.instruments(ctx, host, run, { panels, circuit: () => circuit }) → { draw(), tick(), invalidate(),
 *   bode(), tab, setTab(name), colorOf(partId) }
 * The data come from the runner (runner.js): run.channels, run.scopeView(), EL.analogBuilder.bode().
 */
(function () {
  'use strict';
  const AB = EL.analogBuilder;
  const D = EL.draw;
  const h = EL.util.h;
  const fmt = AB.fmt;

  const fmtHz = (f) => fmt(f, 'Hz');
  const decade = (e) => (e < 0 ? Number(Math.pow(10, e).toPrecision(1)) + '' : e < 3 ? String(Math.pow(10, e)) : e < 6 ? Math.pow(10, e - 3) + 'k' : e < 9 ? Math.pow(10, e - 6) + 'M' : Math.pow(10, e - 9) + 'G');
  const perDiv = (v, unit) => fmt(v, unit) + '/div';

  AB.instruments = function (ctx, host, run, o) {
    const want = o.panels;
    const api = { tab: want[0] || '' };
    if (!want.length) {
      api.draw = api.tick = api.invalidate = api.setTab = api.redrawBode = api.syncControls = () => {};
      api.bode = () => null;
      api.colorOf = () => null;
      return api;
    }
    const traceColors = () => {
      const t = ctx.theme();
      return [t.trace1, t.trace2, t.trace3, t.trace4];
    };
    api.colorOf = (id) => {
      const k = run.channels.findIndex((c) => c.id === id);
      return k < 0 ? null : traceColors()[k % 4];
    };

    /* ---------------------------------------------- DOM */
    const card = h('div.ab-card.ab-inst');
    host.appendChild(card);
    const head = h('h4');
    const tabs = h('div.ab-tabs', { role: 'group', 'aria-label': 'Instrument' });
    const tabBtn = {};
    [['scope', 'Oscilloscope'], ['bode', 'Bode plot']].forEach(([k, l]) => {
      if (!want.includes(k)) return;
      const b = h('button', { type: 'button', 'aria-pressed': 'false' }, l);
      b.addEventListener('click', () => api.setTab(k));
      tabBtn[k] = b;
      tabs.appendChild(b);
    });
    if (want.length > 1) head.appendChild(tabs);
    else head.appendChild(h('span.ab-tt', want[0] === 'scope' ? 'Oscilloscope' : 'Bode plot'));
    card.appendChild(head);

    const scopeBox = h('div.ab-scope');
    const bodeBox = h('div.ab-bode');
    card.append(scopeBox, bodeBox);

    /* ---------------------------------------------- oscilloscope */
    let sc = null, cursor = null, legendKey = '', lastLegend = 0;
    const legend = h('div.ab-legend', { 'aria-live': 'off' });
    const selT = h('select', { 'aria-label': 'Time per division', title: 'Time per division (how much circuit time one square across shows)' });
    const selV = h('select', { 'aria-label': 'Volts per division', title: 'Volts per division (how many volts one square up shows)' });
    const selM = h('select', { 'aria-label': 'Sweep', title: 'Sweep. Auto: every sweep starts in step with the signal generator, so a repeating signal stands still; with no generator the trace rolls. Triggered: a sweep starts where the first trace rises through its middle. Rolling: the trace scrolls by like a chart recorder.' });
    function fillSel(sel, list, unit, cur, autoText) {
      sel.innerHTML = '';
      sel.appendChild(h('option', { value: 'auto' }, autoText));
      list.forEach((v) => sel.appendChild(h('option', { value: String(v) }, perDiv(v, unit))));
      sel.value = cur === 'auto' ? 'auto' : String(cur);
      if (sel.value !== String(cur)) sel.value = 'auto';
    }
    if (want.includes('scope')) {
      sc = ctx.canvas({ parent: scopeBox, height: 200 });
      sc.cv.setAttribute('role', 'img');
      sc.cv.setAttribute('aria-label', 'Oscilloscope screen');
      fillSel(selT, AB.TDIVS, 's', run.tdivSetting, 'Time: auto');
      fillSel(selV, AB.VDIVS, 'V', run.vdivSetting, 'Volts: auto');
      [['auto', 'Auto sweep'], ['trig', 'Triggered'], ['roll', 'Rolling']].forEach(([v, l]) => selM.appendChild(h('option', { value: v }, l)));
      selT.addEventListener('change', () => run.setScope({ tdiv: selT.value === 'auto' ? 'auto' : Number(selT.value) }));
      selV.addEventListener('change', () => run.setScope({ vdiv: selV.value === 'auto' ? 'auto' : Number(selV.value) }));
      selM.addEventListener('change', () => run.setScope({ mode: selM.value }));
      // "Time: auto (100 ms/div)" needs about 150 px: in the 300 px side panel it takes a row to itself
      selT.style.flexBasis = selV.style.flexBasis = '150px';
      scopeBox.append(h('div.ab-ctl', selT, selV, selM), legend);
      const move = (e) => {
        const p = sc.pos(e);
        cursor = Math.max(0, Math.min(1, p.x / sc.W));
      };
      sc.cv.addEventListener('pointermove', move);
      sc.cv.addEventListener('pointerdown', move);
      sc.cv.addEventListener('pointerleave', () => (cursor = null));
    }

    function drawScope() {
      if (!sc || api.tab !== 'scope') return;
      const g = sc.g, W = sc.W, H = sc.H, t = ctx.theme();
      const cols = traceColors();
      sc.clear();
      const view = run.scopeView();
      D.scope(g, { x: 0, y: 0, w: W, h: H }, { divX: 10, divY: 8, traces: [] });
      const buf = view.buf;
      g.save();
      D.roundRect(g, 0, 0, W, H, 8);
      g.clip();
      const yOf = (c, v) => H / 2 - (v / (c.kind === 'v' ? view.vdiv : view.idiv)) * (H / 8);
      view.sweeps.forEach((sw) => {
        run.channels.forEach((c, k) => {
          const tt = buf.t, vv = buf.ch[k];
          if (!vv || !tt.length) return;
          g.strokeStyle = cols[k % 4];
          g.lineWidth = 2;
          g.lineJoin = 'round';
          g.globalAlpha = sw.dim ? 0.3 : 1;
          g.shadowColor = cols[k % 4];
          g.shadowBlur = sw.dim ? 0 : t.dark ? 5 : 2;
          g.beginPath();
          let started = false;
          for (let i = 0; i < tt.length; i++) {
            if (tt[i] < sw.from) continue;
            if (tt[i] > sw.to) break;
            const x = ((tt[i] - sw.t0) / view.span) * W, y = yOf(c, vv[i]);
            if (started) g.lineTo(x, y);
            else {
              g.moveTo(x, y);
              started = true;
            }
          }
          g.stroke();
        });
      });
      g.globalAlpha = 1;
      g.shadowBlur = 0;
      // the zero line's marker
      g.fillStyle = t.scopeText;
      g.beginPath();
      g.moveTo(0, H / 2 - 5);
      g.lineTo(7, H / 2);
      g.lineTo(0, H / 2 + 5);
      g.closePath();
      g.fill();
      const hasI = run.channels.some((c) => c.kind === 'i'), hasV = run.channels.some((c) => c.kind === 'v');
      g.font = '600 11px ' + t.mono;
      g.textBaseline = 'top';
      g.textAlign = 'left';
      g.fillText(perDiv(view.tdiv, 's'), 10, 6);
      g.textAlign = 'right';
      g.fillText([hasV || !hasI ? perDiv(view.vdiv, 'V') : '', hasI ? perDiv(view.idiv, 'A') : ''].filter(Boolean).join('  '), W - 8, 6);
      if (!run.channels.length) {
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '500 12px ' + t.font;
        g.fillText('No signal: add a scope probe to the circuit', W / 2, H / 2 - 16);
      } else if (cursor != null) {
        // cursor: time from the start of the sweep and each trace's value there
        const x = cursor * W;
        const live = view.sweeps[view.sweeps.length - 1], older = view.sweeps[0];
        let sw = live;
        if (live.t0 + cursor * view.span > live.to && older !== live) sw = older;
        const tc = sw.t0 + cursor * view.span;
        g.strokeStyle = t.scopeText;
        g.lineWidth = 1;
        g.setLineDash([4, 4]);
        g.beginPath();
        g.moveTo(x + 0.5, 0);
        g.lineTo(x + 0.5, H);
        g.stroke();
        g.setLineDash([]);
        const right = x < W - 110;
        g.textAlign = right ? 'left' : 'right';
        g.textBaseline = 'middle';
        g.font = '600 11px ' + t.mono;
        let row = 0;
        const put = (s, color) => {
          const yy = 30 + row++ * 15;
          const tw = g.measureText(s).width;
          g.fillStyle = t.scopeBg;
          g.globalAlpha = 0.8;
          g.fillRect(right ? x + 4 : x - 8 - tw, yy - 7, tw + 4, 14);
          g.globalAlpha = 1;
          g.fillStyle = color;
          g.fillText(s, right ? x + 6 : x - 6, yy);
        };
        put('t = ' + fmt(cursor * view.span, 's'), t.scopeText);
        run.channels.forEach((c, k) => {
          const v = run.sampleAt(k, tc);
          if (v != null) put(fmt(Math.abs(v) < 1e-9 ? 0 : v, c.unit), cols[k % 4]);
        });
      }
      g.restore();
      // the legend: one row per trace with its measurements
      const nowT = performance.now();
      if (nowT - lastLegend > 240) {
        lastLegend = nowT;
        const key = run.channels.map((c) => c.key + c.label).join('|') + '|' + cols.join();
        if (key !== legendKey) {
          legendKey = key;
          legend.innerHTML = '';
          if (!run.channels.length) {
            legend.appendChild(h('p.ab-small', 'Drag a ', h('b', 'Scope probe'), ' from the palette onto a wire, or select a part and choose ', h('b', 'Show on scope'), '. Up to four traces.'));
          }
          run.channels.forEach((c, k) => {
            const row = h('div.ab-leg', h('i', { style: { background: cols[k % 4] } }), h('b', c.label), h('span', ''));
            legend.appendChild(row);
          });
        }
        run.channels.forEach((c, k) => {
          const st = view.stats[k];
          const row = legend.children[k];
          if (!row || !row.lastChild) return;
          const z = (v) => (Math.abs(v) < 1e-9 ? 0 : v);
          const s = !st ? '…' : (st.vpp > 0 ? (c.kind === 'v' ? 'V' : 'I') + 'pp ' + fmt(st.vpp, c.unit) + ' · mean ' + fmt(Math.abs(st.mean) < st.vpp * 2e-3 ? 0 : z(st.mean), c.unit) + ' · RMS ' + fmt(z(st.rms), c.unit) + (st.freq ? ' · ' + fmtHz(st.freq) : '')
            : 'steady at ' + fmt(z(st.last), c.unit));
          if (row.lastChild.textContent !== s) row.lastChild.textContent = s;
        });
        const at = 'Time: auto (' + perDiv(view.auto.tdiv, 's') + ')', av = 'Volts: auto (' + perDiv(view.auto.vdiv, 'V') + ')';
        if (selT.options[0] && selT.options[0].textContent !== at) selT.options[0].textContent = at;
        if (selV.options[0] && selV.options[0].textContent !== av) selV.options[0].textContent = av;
      }
    }

    /* ---------------------------------------------- Bode plot */
    let bc = null, bodeRes = null, bodeDirty = true, bodeHover = null, bodeSource = '', bodeProbe = '', bodeDrawn = false;
    const bodeText = h('p.ab-small', { 'aria-live': 'polite' });
    const selS = h('select', { 'aria-label': 'Signal source for the frequency response', title: 'The source whose frequency is swept' });
    const selO = h('select', { 'aria-label': 'Output for the frequency response', title: 'Where the output is measured' });
    if (want.includes('bode')) {
      bc = ctx.canvas({ parent: bodeBox, height: 250 });
      bc.cv.setAttribute('role', 'img');
      bc.cv.setAttribute('aria-label', 'Bode plot: gain in decibels and phase in degrees against frequency');
      bodeBox.append(h('div.ab-ctl', selS, selO), bodeText);
      selS.addEventListener('change', () => {
        bodeSource = selS.value;
        api.invalidate();
      });
      selO.addEventListener('change', () => {
        bodeProbe = selO.value;
        api.invalidate();
      });
      const move = (e) => {
        bodeHover = bc.pos(e).x;
        bodeDrawn = false;
      };
      bc.cv.addEventListener('pointermove', move);
      bc.cv.addEventListener('pointerdown', move);
      bc.cv.addEventListener('pointerleave', () => {
        bodeHover = null;
        bodeDrawn = false;
      });
    }
    api.invalidate = () => {
      bodeDirty = true;
      bodeDrawn = false;
    };
    api.bode = () => {
      if (!want.includes('bode')) return null;
      if (bodeDirty) {
        bodeDirty = false;
        const c = o.circuit();
        bodeRes = AB.bode(c, { source: bodeSource, probe: bodeProbe });
        const ch = AB.bodeChoices(c);
        const fill = (sel, list, cur) => {
          const key = list.map((x) => x[0] + x[1]).join('|');
          if (sel.dataset.key !== key) {
            sel.dataset.key = key;
            sel.innerHTML = '';
            list.forEach(([v, l]) => sel.appendChild(h('option', { value: v }, l)));
          }
          sel.value = cur || '';
          sel.style.display = list.length > 1 ? '' : 'none';
        };
        fill(selS, ch.sources.map((s) => [s, 'From ' + s]), bodeRes.ok ? bodeRes.source : '');
        fill(selO, ch.outs.map((x) => [x.key, 'To ' + x.label]), bodeRes.ok ? bodeRes.probe : '');
      }
      return bodeRes;
    };
    function drawBode() {
      if (!bc || api.tab !== 'bode') return;
      const fresh = bodeDirty;
      const b = api.bode();
      if (bodeDrawn && !fresh) return;
      bodeDrawn = true;
      const g = bc.g, W = bc.W, H = bc.H, t = ctx.theme();
      bc.clear();
      if (!b || !b.ok) {
        D.label(g, 'No frequency response to show', W / 2, H / 2 - 10, { align: 'center', size: 13, color: t.muted });
        bodeText.textContent = b ? b.error : '';
        return;
      }
      const e0 = Math.floor(Math.log10(b.f[0]) + 1e-9), e1 = Math.ceil(Math.log10(b.f[b.f.length - 1]) - 1e-9);
      const lo = Math.min(...b.db), hi = Math.max(...b.db);
      let y1 = Math.ceil((hi + 1) / 20) * 20, y0 = Math.floor((lo - 1) / 20) * 20;
      y0 = Math.max(y0, y1 - 120);
      const pl = Math.min(...b.phase), ph = Math.max(...b.phase);
      const p1 = Math.ceil((ph + 1) / 90) * 90, p0 = Math.floor((pl - 1) / 90) * 90;
      const rm = { x: 42, y: 20, w: W - 56, h: 92 }, rp = { x: 42, y: 148, w: W - 56, h: 66 };
      const nd = e1 - e0;
      const fx = (v) => (nd > 7 && Math.round(v - e0) % 2 ? '' : decade(Math.round(v)));
      const am = D.axes(g, rm, { x: [e0, e1], y: [y0, y1], ticksX: nd, ticksY: (y1 - y0) / 20, crossX: e0, crossY: y0, fmtX: () => '', fmtY: (v) => String(Math.round(v)), yLabel: 'Gain, dB' });
      const ap = D.axes(g, rp, { x: [e0, e1], y: [p0, p1], ticksX: nd, ticksY: Math.max(1, (p1 - p0) / 90), crossX: e0, crossY: p0, fmtX: fx, fmtY: (v) => Math.round(v) + '°', yLabel: 'Phase', xLabel: 'Frequency, Hz' });
      const pts = b.f.map((f, i) => [Math.log10(f), Math.max(y0, b.db[i])]);
      g.save();
      g.beginPath();
      g.rect(rm.x, rm.y - 2, rm.w, rm.h + 4);
      g.clip();
      D.plot(g, am, pts, { color: t.trace1 });
      g.restore();
      D.plot(g, ap, b.f.map((f, i) => [Math.log10(f), b.phase[i]]), { color: t.trace2 });
      // the generator's frequency, and the −3 dB points
      const vline = (f, color, dash) => {
        const x = am.X(Math.log10(f));
        if (x < rm.x || x > rm.x + rm.w) return;
        g.save();
        g.strokeStyle = color;
        g.lineWidth = 1.2;
        g.setLineDash(dash);
        g.beginPath();
        g.moveTo(x, rm.y);
        g.lineTo(x, rm.y + rm.h);
        g.moveTo(x, rp.y);
        g.lineTo(x, rp.y + rp.h);
        g.stroke();
        g.restore();
      };
      if (b.f0) vline(b.f0, t.muted, [2, 4]);
      b.f3.forEach((f) => {
        const x = am.X(Math.log10(f)), y = am.Y(b.peakDb - 3.01);
        D.dot(g, x, y, 4, t.accent);
      });
      const gainTxt = (db) => (db >= 0 ? '+' : '−') + Math.abs(db).toFixed(Math.abs(db) < 100 ? 1 : 0) + ' dB';
      let msg = 'From ' + b.source + ' to ' + b.label + ': greatest gain ' + gainTxt(b.peakDb) + ' (×' + Number(Math.pow(10, b.peakDb / 20).toPrecision(3)) + ')' +
        (b.f3.length ? '; −3 dB at ' + b.f3.map(fmtHz).join(' and ') : '') + '.';
      if (bodeHover != null && bodeHover >= rm.x && bodeHover <= rm.x + rm.w) {
        const lf = e0 + ((bodeHover - rm.x) / rm.w) * (e1 - e0);
        const f = Math.pow(10, lf);
        const at = AB.bodeAt(b, f);
        if (at) {
          vline(f, t.ink, []);
          D.dot(g, am.X(lf), am.Y(Math.max(y0, at.db)), 3.5, t.trace1);
          D.dot(g, ap.X(lf), ap.Y(at.phase), 3.5, t.trace2);
          msg = 'At ' + fmtHz(f) + ': gain ' + gainTxt(at.db) + ' (×' + Number(Math.pow(10, at.db / 20).toPrecision(3)) + '), phase ' + at.phase.toFixed(1).replace('-', '−') + '°.';
        }
      } else if (b.f0) {
        const at = AB.bodeAt(b, b.f0);
        if (at) msg += ' At the generator’s ' + fmtHz(b.f0) + ' (dotted line): ' + gainTxt(at.db) + ', ' + at.phase.toFixed(0).replace('-', '−') + '°.';
      }
      if (bodeText.textContent !== msg) bodeText.textContent = msg;
    }

    api.setTab = function (k) {
      if (!want.includes(k)) return;
      api.tab = k;
      Object.keys(tabBtn).forEach((n) => tabBtn[n].setAttribute('aria-pressed', n === k ? 'true' : 'false'));
      scopeBox.style.display = k === 'scope' ? '' : 'none';
      bodeBox.style.display = k === 'bode' ? '' : 'none';
      bodeDrawn = false;
      if (k === 'scope' && sc) sc.fit();
      if (k === 'bode' && bc) bc.fit();
      api.draw();
    };
    api.draw = function () {
      drawScope();
      drawBode();
    };
    api.redrawBode = () => (bodeDrawn = false);
    api.syncControls = function () {
      if (!sc) return;
      selT.value = run.tdivSetting === 'auto' ? 'auto' : String(run.tdivSetting);
      if (selT.value !== String(run.tdivSetting)) selT.value = 'auto';
      selV.value = run.vdivSetting === 'auto' ? 'auto' : String(run.vdivSetting);
      selM.value = run.modeSetting;
    };
    api.setTab(api.tab);
    return api;
  };
})();
