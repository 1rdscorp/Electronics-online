/* Digital → HDL: delta-cycles — inside a VHDL simulator at one simulation time. A process assigns a
 * variable (new value at once) and signals (new values only after the process suspends, in the next
 * delta cycle). The event queue, the delta counter and the processes that wake up are shown step by
 * step. Leaving s out of the sensitivity list leaves y2 stale: simulation then disagrees with the
 * hardware synthesis would build. (Behavior checked against ghdl.) */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.blocksKit;
  const H = EL.hdlKit;

  const FRAME = 1.15; // seconds per step at 1×
  const SIGS = ['x', 's', 'y1', 'y2', 'z'];

  function codeLines(full) {
    return [
      'p: process (' + (full ? 'x, s' : 'x') + ')',
      '  variable v : natural;',
      'begin',
      '  v  := x + 1;   -- variable',
      '  s  <= x + 1;   -- signal',
      '  y1 <= v * 2;',
      '  y2 <= s * 2;',
      'end process;',
      '',
      'z <= y2 + 1;     -- concurrent',
    ];
  }

  /** Build the list of frames for x changing to xNew. st = {x, s, y1, y2, z, v}. */
  function plan(st0, xNew, full, tns) {
    const st = Object.assign({}, st0);
    const frames = [];
    const deltaLog = []; // per delta: {updates:[], runs:[]}
    const snap = (o) => Object.assign({ sig: Object.assign({}, st), queue: {}, delta: 0, line: null, runs: null, changed: [], log: deltaLog.map((d) => ({ updates: d.updates.slice(), runs: d.runs.slice() })) }, o);
    const old = st.x;
    st.x = xNew;
    deltaLog.push({ updates: ['x: ' + old + '→' + xNew], runs: [] });
    frames.push(snap({ delta: 0, kind: 'set', changed: ['x'], text: 'At **t = ' + tns + ' ns** the testbench changes **x** from ' + old + ' to ' + xNew + '. This event starts delta cycle **δ0**.' }));
    let changed = old !== xNew ? ['x'] : [];
    let d = 0;
    while (changed.length && d < 8) {
      const sensP = full ? ['x', 's'] : ['x'];
      const runP = changed.some((n) => sensP.includes(n));
      const runC = changed.includes('y2');
      const ignored = changed.filter((n) => !sensP.includes(n) && n !== 'y2' && n !== 'z' && n !== 'y1');
      const queue = {};
      let why = [];
      if (runP) why.push('**' + changed.filter((n) => sensP.includes(n)).join(', ') + '** changed → process **p** wakes');
      if (runC) why.push('**y2** changed → the concurrent statement for **z** wakes');
      if (ignored.length) why.push('**' + ignored.join(', ') + '** changed, but p is **not** sensitive to it' + (ignored.length > 1 ? 'm' : '') + ' — nothing wakes');
      if (!runP && !runC) {
        frames.push(snap({ delta: d, kind: 'idle', text: 'δ' + d + ': ' + (why.length ? why.join('; ') + '.' : 'nothing is sensitive to the change.') }));
        break;
      }
      frames.push(snap({ delta: d, kind: 'wake', runs: { p: runP, c: runC }, text: 'δ' + d + ': ' + why.join('; ') + '.' }));
      if (runP) {
        deltaLog[d].runs.push('p runs');
        st.v = st.x + 1;
        frames.push(snap({ delta: d, kind: 'exec', line: 3, runs: { p: true }, varFlash: true, queue: Object.assign({}, queue), text: '`v := x + 1` — a **variable** takes its new value **immediately**: v = ' + st.v + '.' }));
        queue.s = st.x + 1;
        frames.push(snap({ delta: d, kind: 'exec', line: 4, runs: { p: true }, queue: Object.assign({}, queue), text: '`s <= x + 1` — a **signal** assignment only **schedules** s = ' + queue.s + ' for the next delta. s still reads ' + st.s + '.' }));
        queue.y1 = st.v * 2;
        frames.push(snap({ delta: d, kind: 'exec', line: 5, runs: { p: true }, queue: Object.assign({}, queue), text: '`y1 <= v * 2` uses the **new** v = ' + st.v + ', so y1 is scheduled to become ' + queue.y1 + '.' }));
        queue.y2 = st.s * 2;
        frames.push(snap({ delta: d, kind: 'exec', line: 6, runs: { p: true }, queue: Object.assign({}, queue), text: '`y2 <= s * 2` reads the **old** s = ' + st.s + ' (its new value is still waiting), so y2 is scheduled to become ' + queue.y2 + '.' }));
        frames.push(snap({ delta: d, kind: 'exec', line: 7, runs: { p: true }, queue: Object.assign({}, queue), text: '`end process` — p **suspends** until one of the signals in its sensitivity list changes. Only now can the scheduled signal values be written.' }));
      }
      if (runC) {
        deltaLog[d].runs.push('z stmt runs');
        queue.z = st.y2 + 1;
        frames.push(snap({ delta: d, kind: 'exec', line: 9, runs: { c: true }, queue: Object.assign({}, queue), text: '`z <= y2 + 1` — a concurrent statement is a tiny process sensitive to y2. It schedules z = ' + queue.z + '.' }));
      }
      // update phase: next delta
      d++;
      const ups = [];
      const ch = [];
      Object.keys(queue).forEach((n) => {
        if (queue[n] !== st[n]) {
          ups.push(n + ': ' + st[n] + '→' + queue[n]);
          ch.push(n);
        } else ups.push(n + ': stays ' + st[n]);
        st[n] = queue[n];
      });
      deltaLog.push({ updates: ups, runs: [] });
      const same = Object.keys(queue).filter((n) => !ch.includes(n));
      frames.push(snap({
        delta: d, kind: 'update', changed: ch,
        text: '**δ' + d + '**: all scheduled signal values are written **together**' + (ch.length ? ': ' + ch.map((n) => n + ' becomes ' + st[n]).join(', ') : '') + '.' +
          (same.length ? ' ' + same.join(', ') + ' got ' + (same.length > 1 ? 'their' : 'its') + ' old value again — no change, so no event.' : ''),
      }));
      changed = ch;
    }
    const stale = st.y2 !== 2 * st.s;
    frames.push(snap({
      delta: d, kind: 'end',
      text: 'No more events at t = ' + tns + ' ns after **' + d + ' delta cycle' + (d === 1 ? '' : 's') + '**: simulation time can move on. ' +
        (stale ? '⚠ **y2 = ' + st.y2 + ' is stale** — it should be 2·s = ' + 2 * st.s + '. s changed, but p was not woken by it. Synthesis ignores sensitivity lists and builds y2 = 2·s, so the **simulation and the real hardware disagree**. Add s to the list.' : 'Every signal now agrees with the code: y2 = 2·s and z = y2 + 1.'),
    }));
    return { frames, final: st, deltas: d };
  }

  EL.sim('delta-cycles', {
    title: 'Delta cycles: signals and variables in a VHDL simulator',
    kind: 'animation',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Step through what a VHDL simulator does when one input changes: a process wakes, its variable changes at once, its signal assignments wait for the next delta cycle, and other processes wake in turn — all at the same simulation time.',
    howto:
      '* Press **x + 1** (or **x − 1**) to change the input. Then watch, or use the step button to go one action at a time.\n' +
      '* The **variable** v (inside the process) changes the moment its line runs. A **signal** assignment only puts a value in the **queue**; all queued values are written together when the process has suspended — one **delta cycle** later.\n' +
      '* A process runs again only if a signal in its **sensitivity list** changes. Switch **s in the sensitivity list** off and see y2 go stale.\n' +
      '* The strip at the bottom lists, for every delta cycle, which signals changed and which processes ran. Simulation time stays at the same nanosecond throughout.',
    defaults: { full: true },
    create(root, params, ctx) {
      let full = params.full !== false && params.full !== 'false';
      const say = K.narrator(ctx);
      let st = { x: 3, s: 4, y1: 8, y2: 8, z: 9, v: 4 };
      let tns = 0;
      let P = null; // current plan
      let fi = 0; // frame index
      let ft = 0; // time inside the frame
      let changes = 0;

      function start(xNew) {
        const xn = Math.max(0, Math.min(99, xNew));
        if (xn === (P ? P.final : st).x) return; // x keeps its value (already at 0 or 99): no event, nothing to simulate
        if (P) st = Object.assign({}, P.final);
        tns += 10;
        changes++;
        P = plan(st, xn, full, tns);
        fi = 0;
        ft = 0;
        if (!loop.running && EL.settings.get('motion') !== 'reduced') loop.play();
        draw();
        emit();
      }
      function finish() {
        if (!P) return;
        fi = P.frames.length - 1;
        draw();
        emit();
      }
      const cur = () => (P ? P.frames[fi] : null);
      const values = () => (P ? cur().sig : st);
      const vNow = () => values().v;

      /* ---------------- layout */
      function geo(W) {
        const nar = W < 720;
        const cs = W < 420 ? 11.3 : 12.5;
        const codeH = H.codeH(10, { size: cs, title: true });
        const sigH = 20 + 18 + SIGS.length * 27 + 6 + 36;
        if (!nar) {
          const cw = Math.min(380, W * 0.42);
          const tlY = Math.max(10 + codeH, 18 + sigH) + 24;
          return { nar, cs, code: { x: 10, y: 10, w: cw }, sig: { x: cw + 30, y: 18, w: W - cw - 40 }, tl: { x: 10, y: tlY, w: W - 20 }, H: tlY + 100 };
        }
        const sigY = 10 + codeH + 16;
        const tlY = sigY + sigH + 22;
        return { nar, cs, code: { x: 8, y: 10, w: W - 16 }, sig: { x: 8, y: sigY, w: W - 16 }, tl: { x: 8, y: tlY, w: W - 16 }, H: tlY + 190 };
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        const F = cur();
        const sig = values();
        const queue = F ? F.queue : {};
        /* code */
        const mark = {};
        if (F && F.line != null) mark[F.line] = t.accent;
        if (F && F.kind === 'wake') {
          if (F.runs.p) mark[0] = t.accent;
          if (F.runs.c) mark[9] = t.accent;
        }
        const notes = {};
        if (F && F.line === 3) notes[3] = { text: 'v = ' + sig.v, color: '#ffd166' };
        if (F && F.line >= 4 && F.line <= 6) {
          const n = ['s', 'y1', 'y2'][F.line - 4];
          notes[F.line] = { text: 'queue ' + queue[n], color: '#89ddff' };
        }
        if (F && F.line === 9) notes[9] = { text: 'queue ' + queue.z, color: '#89ddff' };
        H.code(g, codeLines(full), G.code.x, G.code.y, { lang: 'vhdl', size: G.cs, w: G.code.w, mark, arrow: F && F.line != null ? F.line : null, notes, title: 'VHDL · architecture body' });
        drawSignals(G, t, F, sig, queue);
        drawTimeline(G, t, F);
        narrate(F);
      }

      function drawSignals(G, t, F, sig, queue) {
        const S = G.sig;
        const nar = G.nar;
        // header: time and delta
        const dTxt = F ? 'δ' + F.delta : '—';
        H.text(g, 'simulation time ', S.x, S.y, { size: 12, color: t.muted });
        const tw = H.measure(g, 'simulation time ', 12);
        H.text(g, tns + ' ns', S.x + tw, S.y, { size: 13, bold: true, mono: true, color: t.ink });
        H.text(g, 'delta ' + dTxt, S.x + S.w, S.y, { size: 13, bold: true, mono: true, align: 'right', color: t.accent });
        // table of signals: name | now | queued for next delta
        const top = S.y + 20;
        const rowH = 27;
        const c0 = S.x, c1 = S.x + (nar ? 60 : 78), c2 = S.x + (nar ? 150 : 190);
        H.text(g, 'signal', c0 + 4, top + 6, { size: 11, color: t.muted });
        H.text(g, 'now', c1 + 26, top + 6, { size: 11, color: t.muted, align: 'center' });
        H.text(g, 'queued for the next delta', c2, top + 6, { size: 11, color: t.muted });
        SIGS.forEach((n, i) => {
          const y = top + 18 + i * rowH;
          const flashOn = F && F.kind === 'update' && F.changed.includes(n) || (F && F.kind === 'set' && n === 'x');
          H.text(g, n, c0 + 4, y + 11, { size: 13, mono: true, bold: true, color: t.ink });
          H.box(g, c1, y, 52, 22, { value: sig[n], size: 13.5, flash: flashOn ? 0.9 : 0, col: t.digital, stale: F && F.kind === 'end' && n === 'y2' && sig.y2 !== 2 * sig.s });
          if (queue[n] != null) {
            K.tag(g, n + ' ← ' + queue[n], c2, y + 11, t.accent, { size: 11.5 });
          }
        });
        // the process box with its variable
        const py = top + 18 + SIGS.length * rowH + 6;
        const running = F && F.runs && F.runs.p && F.kind !== 'update';
        K.panel(g, S.x, py, Math.min(S.w, nar ? S.w : 330), 36, { r: 8, fill: running ? K.rgba(t.accent, t.dark ? 0.16 : 0.08) : t.panel, stroke: running ? t.accent : t.line });
        H.text(g, 'process p: ' + (running ? 'running' : 'suspended'), S.x + 10, py + 18, { size: 12, bold: true, color: running ? t.accent : t.muted });
        const vx = S.x + (nar ? S.w - 70 : 250);
        H.text(g, 'v', vx - 8, py + 18, { size: 13, mono: true, bold: true, align: 'right', color: t.ink });
        H.box(g, vx, py + 7, 52, 22, { value: sig.v, size: 13.5, flash: F && F.varFlash ? 0.9 : 0, col: t.warn });
      }

      function drawTimeline(G, t, F) {
        const T = G.tl;
        H.text(g, 'Delta cycles at t = ' + tns + ' ns (simulation time does not advance)', T.x, T.y, { size: 11.5, bold: true, color: t.ink });
        const log = F ? F.log : [];
        const n = Math.max(4, log.length);
        const per = G.nar ? 2 : n;
        const cw = (T.w - 4) / Math.min(n, G.nar ? 2 : n);
        const ch = 80;
        log.forEach((d, i) => {
          const col = i % per, row = Math.floor(i / per);
          const x = T.x + col * cw, y = T.y + 12 + row * (ch + 6);
          const on = F && F.delta === i;
          K.panel(g, x + 2, y, cw - 4, ch, { r: 6, fill: on ? K.rgba(t.accent, t.dark ? 0.18 : 0.1) : t.panel, stroke: on ? t.accent : t.line });
          H.text(g, 'δ' + i, x + 10, y + 12, { size: 12.5, bold: true, mono: true, color: on ? t.accent : t.ink });
          const lines = d.updates.concat(d.runs.map((r) => '▸ ' + r));
          lines.slice(0, 4).forEach((l, k) => H.text(g, l, x + 10, y + 30 + k * 14, { size: 11, mono: true, color: l[0] === '▸' ? t.accent : l.includes('stays') ? t.muted : t.ink }));
        });
        if (!log.length) H.text(g, 'press x + 1 to start', T.x + 4, T.y + 30, { size: 11.5, color: t.muted });
      }

      function narrate(F) {
        if (!F) {
          say('The design is settled at x = ' + st.x + '. Press **x + 1** to change x and follow the simulator one action at a time.' + (full ? '' : ' (s is **not** in the sensitivity list now.)'));
          return;
        }
        say(F.text);
      }

      let lastKey = '';
      function emit() {
        const s = api.state();
        const k = JSON.stringify(s);
        if (k !== lastKey) {
          lastKey = k;
          ctx.emit(s);
        }
      }
      const loop = ctx.loop((dt) => {
        if (P && dt > 0 && fi < P.frames.length - 1) {
          ft += dt;
          while (ft >= FRAME && fi < P.frames.length - 1) {
            ft -= FRAME;
            fi++;
          }
          emit();
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { st = { x: 3, s: 4, y1: 8, y2: 8, z: 9, v: 4 }; P = null; tns = 0; changes = 0; emit(); }, stepDt: FRAME });

      const gX = ctx.group('Input x');
      ctx.button('x + 1', () => start(values().x + 1), 'primary', null, gX);
      ctx.button('x − 1', () => start(values().x - 1), '', null, gX);
      ctx.button('Skip to the end', () => finish(), '', null, gX);
      const gS = ctx.group('Process p');
      const tg = ctx.toggle({ label: 's in the sensitivity list', value: full, group: gS, onChange: (v) => setFull(v) });
      function setFull(v) {
        full = !!v;
        tg.input.checked = full;
        if (P) { st = Object.assign({}, P.final); P = null; }
        draw();
        emit();
      }

      const api = {
        state() {
          const sig = values();
          const F = cur();
          return {
            full, x: sig.x, s: sig.s, v: sig.v, y1: sig.y1, y2: sig.y2, z: sig.z, tns, changes,
            delta: F ? F.delta : 0, frame: fi, frames: P ? P.frames.length : 0,
            done: !P || fi === P.frames.length - 1, deltas: P ? P.deltas : 0,
            stale: sig.y2 !== 2 * sig.s, kind: F ? F.kind : 'idle',
          };
        },
        set(p) {
          if (p.full != null) setFull(p.full === true || p.full === 'true' || p.full === 1);
          if (p.x != null) { start(Number(p.x)); }
          if (p.finish) finish();
          draw();
          emit();
        },
        destroy() {},
      };
      void vNow;
      return api;
    },
  });
})();
