/* Electronics Online — simulation host.
 *
 * A sim is registered with EL.sim(id, { title, kind, category, subcategory, description,
 *   create(root, params, ctx) { ...; return { state(), set(patch), destroy() } } })
 *
 * The ctx object gives every sim the same toolkit:
 *   ctx.canvas({height, aspect, minHeight, maxHeight, minHeightNarrow, parent})  HiDPI canvas that tracks its container width
 *                                 (minHeightNarrow applies when the drawing is narrower than 560 px)
 *   ctx.loop(fn(dt, t), {autoplay}) animation loop (respects speed, pause, reduced motion, visibility);
 *                                 autoplay:false = draw on demand with loop.redraw()
 *   canvas height may also be a function of the drawing width: {height: (w) => w < 500 ? 360 : 280}
 *   ctx.playbar(loop, {reset, stepDt, restartPauses})   play / pause / step / restart / speed buttons;
 *                                 restartPauses: Restart also pauses a running animation
 *   ctx.slider / toggle / select / segmented / button   controls added to the control row
 *   ctx.readout(label)            live value display  -> .set(text)
 *   ctx.note(md, also)            narration text under the stage (markdown); its box keeps the height of the
 *                                 tallest text shown, and of the texts in `also` (ones it may show next)
 *   ctx.theme()                   palette read from CSS (updates with the theme: light, dark, sepia)
 *   ctx.flow()                    +1 conventional current, −1 electron flow (learner setting)
 *   ctx.emit(state)               tell listeners (guided labs) the state changed; the emitted object
 *                                 replaces the previous one ({merge: true} as 2nd argument adds to it)
 *   ctx.onSettings(fn) / ctx.onCleanup(fn)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const { h } = EL.util;

  /* ------------------------------------------------------------ palette */
  const VARS = [
    'bg', 'panel', 'ink', 'muted', 'line', 'grid', 'accent', 'analog', 'digital', 'good', 'bad', 'warn', 'wire',
    'electron', 'hole', 'pos', 'neg', 'field', 'copper', 'metal', 'silicon', 'ntype', 'ptype', 'oxide', 'glow',
    'trace1', 'trace2', 'trace3', 'trace4', 'high', 'low', 'scopeBg', 'scopeGrid', 'scopeText', 'simBg',
  ];
  let palette = null;
  function readPalette() {
    const cs = getComputedStyle(document.documentElement);
    const p = {};
    VARS.forEach((v) => {
      const name = '--c-' + v.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
      p[v] = cs.getPropertyValue(name).trim() || '#888';
    });
    p.dark = EL.settings.isDark();
    p.font = cs.getPropertyValue('--font-body').trim() || 'system-ui, sans-serif';
    p.mono = cs.getPropertyValue('--font-mono').trim() || 'ui-monospace, monospace';
    return p;
  }
  EL.theme = () => (palette = palette || readPalette());
  EL.on('theme', () => (palette = null));
  EL.on('settings', () => (palette = null));

  /* ---------------------------------------------------------- the loop */
  function makeLoop(fn, sim) {
    let raf = 0;
    let last = 0;
    let running = false;
    let t = 0;
    let localSpeed = 1;
    const subs = [];
    const schedule = () => {
      if (running && sim.visible && !document.hidden && !raf) raf = requestAnimationFrame(tick);
    };
    function tick(ts) {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)) * EL.settings.get('animSpeed') * localSpeed;
      last = ts;
      t += dt;
      try {
        fn(dt, t);
      } catch (e) {
        console.error(e);
        running = false;
        return;
      }
      schedule();
    }
    const loop = {
      get running() { return running; },
      get t() { return t; },
      set t(v) { t = v; },
      get speed() { return localSpeed; },
      set speed(v) { localSpeed = v; },
      play() {
        if (running) return;
        running = true;
        last = performance.now();
        schedule();
        subs.forEach((f) => f(true));
      },
      pause() {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        subs.forEach((f) => f(false));
      },
      toggle() {
        running ? loop.pause() : loop.play();
      },
      step(dt = 1 / 30) {
        t += dt;
        fn(dt, t);
      },
      redraw() {
        fn(0, t);
      },
      wake() {
        last = performance.now();
        schedule();
      },
      onState(f) {
        subs.push(f);
      },
    };
    return loop;
  }

  /* ------------------------------------------------------------ mounting */
  EL.simHost = {};

  /**
   * Mount sim `id` into `container`. opts: {params, compact, title, caption, hideHead}
   * Returns the instance: {el, state(), set(patch), on(fn), destroy()}
   */
  EL.simHost.mount = function (container, id, opts = {}) {
    const def = EL.registry.sims[id];
    const wrap = h('figure.sim' + (opts.compact ? '.compact' : ''), { 'data-sim': id });
    container.appendChild(wrap);
    if (!def) {
      wrap.classList.add('sim-missing');
      wrap.innerHTML =
        '<div class="sim-missing-box">' + EL.icon('chip') +
        '<div><b>Interactive "' + EL.util.esc(id) + '" is not available yet.</b><br>' +
        '<span class="muted">It is planned for a later stage of the course. The text above still covers the idea.</span></div></div>';
      return { el: wrap, state: () => ({}), set() {}, on() {}, destroy() {} };
    }
    const params = Object.assign({}, def.defaults || {}, opts.params || {});
    const kindLabel = { animation: 'Animation', interactive: 'Interactive', tool: 'Tool', bench: 'Lab bench' }[def.kind] || 'Interactive';
    const head = h('div.sim-head');
    const title = h('span.sim-title', opts.title || def.title || id);
    const kind = h('span.sim-kind.kind-' + (def.kind || 'interactive'), kindLabel);
    const maxBtn = h('button.icon-btn.sim-max-btn', { type: 'button', 'aria-label': 'Enlarge', title: 'Enlarge' });
    maxBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
    // Symbols | Real switch: shown once the sim draws a part from the drawing kit (event 'el-parts')
    const parts = h('div.sim-parts', { role: 'group', 'aria-label': 'Draw circuit parts as', hidden: true });
    const partBtns = [['schematic', 'Symbols', 'Schematic symbols'], ['real', 'Real', 'Real components']].map(([v, label, tip]) => {
      const b = h('button', { type: 'button', 'data-v': v, title: tip }, label);
      b.addEventListener('click', () => {
        EL.settings.set('parts', v);
        if (v === 'real') setTimeout(partsTip, 150);
      });
      parts.appendChild(b);
      return b;
    });
    const syncParts = () => partBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === EL.settings.get('parts'))));
    syncParts();
    wrap.addEventListener('el-parts', () => {
      parts.hidden = false;
      setTimeout(partsTip, 1500);
    });

    // double-click (double-tap) a resistor, capacitor, inductor or source to change its value, in
    // either drawing mode (js/engines/parts.js)
    const partAt = (e) => {
      const cv = e.target && e.target.closest && e.target.closest('canvas');
      return cv && EL.partEditor ? EL.partEditor.hitAt(cv, e.clientX, e.clientY) : null;
    };
    const openPart = (e) => {
      const hit = partAt(e);
      if (!hit) return false;
      e.preventDefault();
      EL.partEditor.open(hit, wrap);
      return true;
    };
    // shown once, on the first diagram that has a part with a control behind it
    function partsTip() {
      if (!EL.partEditor || EL.store.get('partsTip2') || !wrap.isConnected) return;
      const can = Array.from(wrap.querySelectorAll('canvas')).some((c) => (c.__elHits || []).some((t) => t.edit && EL.partEditor.changeable(t, wrap)));
      if (!can) return;
      EL.store.set('partsTip2', 1);
      EL.ui.toast('Tip: double-click a resistor, capacitor or power source in a diagram to change its value.', 'info', 6000);
    }
    wrap.addEventListener('dblclick', openPart);
    // A switch in the diagram opens and closes at a click, where its sim says how (D.switch's `toggle`,
    // which operates the sim's own control, so the two never disagree).
    const switchAt = (e) => {
      const cv = e.target && e.target.closest && e.target.closest('canvas');
      const hits = cv && cv.__elHits;
      if (!hits || !hits.length) return null;
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const kx = cv.width / r.width;
      const px = (e.clientX - r.left) * kx, py = (e.clientY - r.top) * (cv.height / r.height), pad = 7 * kx;
      return hits.find((t) => {
        if (t.kind !== 'switch' || typeof t.toggle !== 'function') return false;
        const dx = px - t.cx, dy = py - t.cy;
        return Math.abs(dx * t.ux + dy * t.uy) <= t.half + pad && Math.abs(-dx * t.uy + dy * t.ux) <= t.across + pad;
      }) || null;
    };
    let swDown = null;
    wrap.addEventListener('pointerdown', (e) => {
      swDown = e.button > 0 || !switchAt(e) ? null : { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    wrap.addEventListener('pointerup', (e) => {
      const d = swDown;
      swDown = null;
      if (!d || e.pointerId !== d.id || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
      const sw = switchAt(e);   // the switch as it is drawn now (a running sim redraws it every frame)
      if (!sw) return;
      try { sw.toggle(); } catch (err) { console.error('Switch:', err); }
    });
    let lastTap = null;
    wrap.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch') return;
      const now = Date.now();
      const near = lastTap && now - lastTap.t < 350 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 28;
      lastTap = near ? null : { t: now, x: e.clientX, y: e.clientY };
      if (near) openPart(e);
    });
    let hot = null;
    wrap.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const cv = e.target && e.target.closest && e.target.closest('canvas');
      // the hand shows only over a part that can be changed here; a fixed one still opens, to say so
      const at = partAt(e);
      const on = (!!at && EL.partEditor.changeable(at, wrap)) || !!switchAt(e);
      if (hot && (hot !== cv || !on)) {
        hot.classList.remove('el-part-hot');
        hot = null;
      }
      if (on && cv) {
        cv.classList.add('el-part-hot');
        hot = cv;
      }
    });
    head.append(kind, title, parts, maxBtn);
    if (opts.hideHead) head.style.display = 'none';
    const stage = h('div.sim-stage');
    const note = h('div.sim-note');
    /* The note under the stage (ctx.note). Its box never gets shorter while it keeps its width, so the
     * controls and the page below it do not jump when the text changes: it has the height of the tallest
     * text it has shown, of the texts its sim says may come next (ctx.note's `also`), and of the tallest
     * texts tools/note-room.js found by trying the sim's controls (EL.noteRoom, content/sims/note-room.js).
     * A note that goes empty keeps its room too. Measured again when the width changes or the fonts arrive. */
    const noteRoom = (EL.noteRoom && EL.noteRoom[id]) || null;
    let noteMd = null, noteSeen = false, noteMin = 0, noteW = 0, noteAt = 0, noteKey = null, noteList = null, noteLater = 0;
    function fitNote() {
      if (!note.isConnected || note.style.display === 'none') return;
      const w = note.clientWidth;
      if (!w) return;
      const key = noteList ? noteList.join('\u0001') : '';
      if (w !== noteW) {
        noteW = w;
        noteMin = 0;
        noteKey = null;
      }
      note.style.minHeight = '';
      let tall = note.offsetHeight, from = noteMd;
      if (key !== noteKey) {
        noteKey = key;
        if (noteList) {
          const html = note.innerHTML;
          noteList.forEach((t) => {
            note.innerHTML = EL.md(t);
            if (note.offsetHeight > tall) {
              tall = note.offsetHeight;
              from = t;
            }
          });
          note.innerHTML = html;
        }
      }
      if (tall > noteMin) {
        noteMin = tall;
        note.__tallMd = from;   // the text that set the height: tools/note-room.js collects these
      }
      note.style.minHeight = noteMin + 'px';
    }
    const refitNote = () => {
      noteW = 0;   // forget the heights measured at the old width or with the fallback font
      fitNote();
    };
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => { if (note.clientWidth && note.clientWidth !== noteW) refitNote(); });
      ro.observe(note);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refitNote).catch(() => {});
    const readouts = h('div.sim-readouts');
    const controls = h('div.sim-controls');
    wrap.append(head, stage, note, readouts, controls);
    if (opts.caption) wrap.appendChild(h('figcaption', { html: EL.inline(opts.caption) }));

    const cleanups = [];
    const listeners = [];

    // Meter: a multimeter to bring to the circuit (js/engines/meter.js), offered with the Symbols | Real switch
    const meterBtn = h('button.sim-meter-btn', { type: 'button', hidden: true, 'aria-pressed': 'false', title: 'Bring a multimeter to this circuit' });
    meterBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="3"/><rect x="8" y="5.5" width="8" height="4.5" rx="1"/><circle cx="12" cy="15" r="2.6"/><path d="M12 15l1.4-1.4"/></svg><span>Meter</span>';
    head.insertBefore(meterBtn, maxBtn);
    let partsCanvas = null, meter = null;
    wrap.addEventListener('el-parts', (e) => {
      if (!EL.multimeter) return;
      meterBtn.hidden = false;
      if ((!partsCanvas || !partsCanvas.isConnected) && e.target && e.target.tagName === 'CANVAS') partsCanvas = e.target;
    });
    meterBtn.addEventListener('click', () => {
      if (meter) return meter.destroy();
      meter = EL.multimeter.create({
        wrap, stage, canvas: partsCanvas,
        onClose: () => {
          meter = null;
          meterBtn.setAttribute('aria-pressed', 'false');
        },
      });
      if (meter) meterBtn.setAttribute('aria-pressed', 'true');
    });
    cleanups.push(() => meter && meter.destroy());
    const sim = { visible: true, loops: [], resizers: [] };
    let inst = null;
    let lastState = {};

    maxBtn.addEventListener('click', () => {
      const on = !wrap.classList.contains('sim-maxed');
      wrap.classList.toggle('sim-maxed', on);
      document.body.classList.toggle('has-maxed', on);
      maxBtn.setAttribute('aria-label', on ? 'Restore size' : 'Enlarge');
      setTimeout(() => sim.resizers.forEach((f) => f()), 30);
    });
    const onKey = (e) => {
      if (e.key === 'Escape' && wrap.classList.contains('sim-maxed')) maxBtn.click();
    };
    document.addEventListener('keydown', onKey);
    cleanups.push(() => document.removeEventListener('keydown', onKey));

    // pause when scrolled off-screen (not for a lab's bench, whose steps may wait on an animation)
    if ('IntersectionObserver' in window && !opts.keepRunning) {
      const io = new IntersectionObserver((ents) => {
        ents.forEach((en) => {
          sim.visible = en.isIntersecting;
          if (sim.visible) sim.loops.forEach((l) => l.wake());
        });
      });
      io.observe(wrap);
      cleanups.push(() => io.disconnect());
    }
    const onVis = () => !document.hidden && sim.loops.forEach((l) => l.wake());
    document.addEventListener('visibilitychange', onVis);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVis));

    // o.group (from ctx.group()) puts a control inside that group instead of the main row
    const addCtl = (node, group) => {
      (group || controls).appendChild(node);
      return node;
    };

    const ctx = {
      id,
      params,
      root: wrap,
      stage,
      controlsEl: controls,
      settings: EL.settings,
      util: EL.util,
      draw: EL.draw,
      theme: () => EL.theme(),
      flow: () => (EL.settings.get('currentFlow') === 'electron' ? -1 : 1),
      fmt: EL.util.fmt,

      canvas(o = {}) {
        const cv = h('canvas.sim-canvas');
        const host = o.parent || stage;
        host.appendChild(cv);
        const g = cv.getContext('2d');
        const box = { cv, g, W: 300, H: typeof o.height === 'number' ? o.height : 260, dpr: 1 };
        const fns = [];
        const fit = () => {
          // drawing width = the host's content box (clientWidth includes padding)
          const cs = window.getComputedStyle(host);
          const inner = host.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
          const w = Math.max(200, Math.floor(inner) || 600);
          let hh = o.aspect ? w / o.aspect : typeof o.height === 'function' ? o.height(w) : o.height || 260;
          if (o.maxHeight) hh = Math.min(hh, o.maxHeight);
          if (o.minHeight) hh = Math.max(hh, o.minHeight);
          if (o.minHeightNarrow && w < 560) hh = Math.max(hh, o.minHeightNarrow);
          if (wrap.classList.contains('sim-maxed')) hh = Math.min(window.innerHeight * 0.62, w / (o.aspect || w / hh));
          const dpr = Math.min(2.5, window.devicePixelRatio || 1);
          if (box.W === w && box.H === hh && box.dpr === dpr) return;
          box.W = w;
          box.H = hh;
          box.dpr = dpr;
          cv.width = Math.round(w * dpr);
          cv.height = Math.round(hh * dpr);
          cv.style.height = hh + 'px';
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          fns.forEach((f) => f(box));
          sim.loops.forEach((l) => !l.running && l.redraw());
        };
        box.onResize = (f) => fns.push(f);
        box.fit = fit;
        box.clear = (color) => {
          if (EL.draw._fresh) EL.draw._fresh(cv);
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          if (color) {
            g.fillStyle = color;
            g.fillRect(0, 0, cv.width, cv.height);
          } else g.clearRect(0, 0, cv.width, cv.height);
          g.restore();
        };
        /** Pointer position in CSS px relative to the canvas. */
        box.pos = (e) => {
          const r = cv.getBoundingClientRect();
          const p = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
          const sx = r.width ? box.W / r.width : 1;
          const sy = r.height ? box.H / r.height : 1;
          return { x: (p.clientX - r.left) * sx, y: (p.clientY - r.top) * sy };
        };
        sim.resizers.push(fit);
        if ('ResizeObserver' in window) {
          const ro = new ResizeObserver(() => fit());
          ro.observe(host);
          cleanups.push(() => ro.disconnect());
        } else {
          window.addEventListener('resize', fit);
          cleanups.push(() => window.removeEventListener('resize', fit));
        }
        fit();
        return box;
      },

      loop(fn, lo = {}) {
        const l = makeLoop(fn, sim);
        sim.loops.push(l);
        cleanups.push(() => l.pause());
        // initial frame, then autoplay unless the learner prefers reduced motion
        setTimeout(() => {
          if (!wrap.isConnected) return;
          l.redraw();
          if (EL.settings.get('motion') !== 'reduced' && opts.autoplay !== false && def.autoplay !== false && lo.autoplay !== false) l.play();
        }, 0);
        return l;
      },

      playbar(loop, o = {}) {
        const bar = h('div.playbar');
        const play = h('button.icon-btn.pb-play', { type: 'button', 'aria-label': 'Play' });
        const sync = () => {
          play.innerHTML = EL.icon(loop.running ? 'pause' : 'play');
          play.setAttribute('aria-label', loop.running ? 'Pause' : 'Play');
        };
        play.addEventListener('click', () => loop.toggle());
        loop.onState(sync);
        sync();
        const step = h('button.icon-btn', { type: 'button', 'aria-label': 'Step forward', title: 'Step', html: EL.icon('step') });
        step.addEventListener('click', () => {
          loop.pause();
          loop.step(o.stepDt || 1 / 15);
        });
        bar.append(play, step);
        if (o.reset) {
          const rs = h('button.icon-btn', { type: 'button', 'aria-label': 'Restart', title: 'Restart', html: EL.icon('reset') });
          rs.addEventListener('click', () => {
            if (o.restartPauses) loop.pause(); // a sim whose steps start from a known state asks for this
            o.reset();
            loop.t = 0;
            loop.redraw();
          });
          bar.appendChild(rs);
        }
        const sp = h('select.pb-speed', { 'aria-label': 'Animation speed' });
        [[0.1, '0.1×'], [0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×'], [4, '4×']].forEach(([v, l]) => {
          const op = h('option', { value: v }, l);
          if (v === 1) op.selected = true;
          sp.appendChild(op);
        });
        sp.addEventListener('change', () => (loop.speed = Number(sp.value)));
        bar.appendChild(sp);
        controls.insertBefore(bar, controls.firstChild);
        return bar;
      },

      slider: (o) => addCtl(EL.ui.slider(o), o.group),
      toggle: (o) => addCtl(EL.ui.toggle(o), o.group),
      select: (o) => addCtl(EL.ui.select(o), o.group),
      segmented: (o) => addCtl(EL.ui.segmented(o), o.group),
      button: (label, fn, kind, icon, group) => addCtl(EL.ui.button(label, fn, kind || 'small', icon), group),
      group(label) {
        const g = h('div.ctl-group', label ? h('span.ctl-group-label', label) : null);
        controls.appendChild(g);
        return g;
      },
      readout(label, o = {}) {
        const v = h('b', o.value || '—');
        const lab = h('span');
        const setLabel = (t) => (/\$/.test(String(t)) ? (lab.innerHTML = EL.inline(String(t))) : (lab.textContent = t));
        setLabel(label);
        const r = h('div.readout' + (o.big ? '.big' : ''), lab, v);
        r.label = setLabel; // change the label later, e.g. when a mode switches
        if (o.color) r.style.setProperty('--ro', o.color);
        readouts.appendChild(r);
        r.set = (txt) => {
          if (v.textContent !== String(txt)) v.textContent = txt;
        };
        return r;
      },
      /* The narration under the stage. `also` lists other texts the note may show next (the other position
       * of a switch, say), so that room is kept for them from the start; see fitNote above. */
      note(md, also) {
        md = md || '';
        const changed = md !== noteMd;
        if (changed) {
          note.innerHTML = md ? EL.md(md) : '';
          noteMd = md;
          if (md) noteSeen = true;
          // for tools/note-room.js: the longest text shown, which is the tallest at any width
          if (window.__noteProbe && note.textContent.length > ((note.__long || {}).len || 0)) note.__long = { md, len: note.textContent.length };
          // an empty note takes no room only in a sim that has shown none yet and has none on record
          note.style.display = md || noteSeen || noteRoom ? '' : 'none';
        }
        const list = (also || []).concat(noteRoom || []);
        const same = list.length === (noteList ? noteList.length : 0) && list.every((t, i) => t === noteList[i]);
        if (!changed && same) return;
        if (!same) noteList = list.length ? list : null;
        const now = performance.now();
        // measuring forces a layout: at most a few times a second for a note rewritten on every frame,
        // with one more measurement after the last change
        if (same && now - noteAt < 120) {
          if (!noteLater) noteLater = setTimeout(() => { noteLater = 0; noteAt = performance.now(); fitNote(); }, 130);
          return;
        }
        noteAt = now;
        fitNote();
      },
      emit(state, eo) {
        // the emitted state replaces the last one, so keys of an earlier mode do not linger;
        // a sim that reports only the keys that changed passes {merge: true}
        lastState = Object.assign({}, eo && eo.merge ? lastState : {}, state || {});
        listeners.forEach((f) => f(lastState));
      },
      onSettings(fn) {
        const off = EL.on('settings', fn);
        const off2 = EL.on('theme', fn);
        cleanups.push(off, off2);
      },
      onCleanup: (fn) => cleanups.push(fn),
    };
    note.style.display = 'none';

    try {
      inst = def.create(stage, params, ctx) || {};
    } catch (e) {
      console.error('Sim ' + id + ' failed:', e);
      wrap.classList.add('sim-missing');
      stage.innerHTML = '<div class="sim-missing-box">' + EL.icon('warn') + '<div><b>This interactive could not start.</b><br><span class="muted">' + EL.util.esc(e.message) + '</span></div></div>';
      inst = {};
    }
    // a sim whose note is empty at the start but has texts on record keeps their room from the start
    if (noteRoom && noteMd === null) ctx.note('');
    cleanups.push(() => clearTimeout(noteLater));
    // redraw paused loops on theme / settings change
    const offT = EL.on('theme', () => sim.loops.forEach((l) => !l.running && l.redraw()));
    const offS = EL.on('settings', () => sim.loops.forEach((l) => !l.running && l.redraw()));
    const offP = EL.on('settings', syncParts);
    cleanups.push(offT, offS, offP);

    const api = {
      el: wrap,
      def,
      ctx,
      state: () => Object.assign({}, lastState, inst.state ? inst.state() : {}),
      set: (patch) => inst.set && inst.set(patch),
      on: (fn) => listeners.push(fn),
      destroy() {
        try { inst.destroy && inst.destroy(); } catch (e) { console.error(e); }
        cleanups.forEach((f) => {
          try { f(); } catch (e) { /* ignore */ }
        });
        document.body.classList.remove('has-maxed');
      },
    };
    EL.ui.onCleanup(api.destroy);
    wrap.simApi = api; // lets test scripts and the console reach state() / set() of a mounted sim
    return api;
  };
})();
