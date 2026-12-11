/* Digital → HDL: blocking-nonblocking — what a Verilog simulator does at one rising clock edge.
 * Statements of an always @(posedge clk) block run in order in the active region. A blocking
 * assignment (=) writes its register at once, so later statements see the new value; a non-blocking
 * assignment (<=) only computes its value and parks it in the NBA queue, and all parked values are
 * written together after every statement has run. Swap and three-register-shift examples. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const H = EL.hdlKit;

  const SCEN = {
    swap: {
      title: 'swap a and b',
      regs: ['a', 'b'],
      init: { a: 5, b: 9 },
      stmts: [['a', 'b'], ['b', 'a']],
      width: 4,
    },
    shift: {
      title: 'three-register shift',
      regs: ['d', 'q1', 'q2', 'q3'],
      input: 'd',
      init: { d: 1, q1: 0, q2: 0, q3: 0 },
      stmts: [['q1', 'd'], ['q2', 'q1'], ['q3', 'q2']],
      width: 1,
    },
    shiftrev: {
      title: 'shift, written backwards',
      regs: ['d', 'q1', 'q2', 'q3'],
      input: 'd',
      init: { d: 1, q1: 0, q2: 0, q3: 0 },
      stmts: [['q3', 'q2'], ['q2', 'q1'], ['q1', 'd']],
      width: 1,
    },
  };
  // durations of the animation, in seconds at 1×
  const T_WAKE = 0.7, T_STMT = 1.1, T_NBA = 1.2;

  EL.sim('blocking-nonblocking', {
    title: 'Blocking (=) and non-blocking (<=) at a clock edge',
    kind: 'animation',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Watch a Verilog simulator handle one rising clock edge: statements run in order, blocking assignments write at once, non-blocking ones wait in a queue and are written together. Swap two registers, or build a shift register — and see which version works.',
    howto:
      '* Choose an example and **blocking** (`=`) or **non-blocking** (`<=`), then press **Clock edge**.\n' +
      '* In the **active region** the statements run one after another. Each reads its right-hand side *now*.\n' +
      '* A **blocking** assignment writes its register straight away (the token flies into the register), so the next statement already sees the new value.\n' +
      '* A **non-blocking** assignment parks its value in the **NBA queue**. When every statement has run, all parked values are written at once — like flip-flops sharing a clock edge.\n' +
      '* The table lists the register values after each edge. *Reset values* restores the start values.',
    defaults: { scenario: 'swap', mode: 'blocking' },
    create(root, params, ctx) {
      let scen = SCEN[params.scenario] ? params.scenario : 'swap';
      let mode = params.mode === 'nonblocking' ? 'nonblocking' : 'blocking';
      const say = K.narrator(ctx);
      let R = {};
      let edges = 0;
      let hist = [];
      // animation state
      let anim = null; // {t, before:{}, plan:[{lhs, rhs, v}], queue:{}, phase}
      let flash = {};
      let tNow = 0;

      const SC = () => SCEN[scen];
      const op = () => (mode === 'blocking' ? '=' : '<=');
      function reset() {
        R = Object.assign({}, SC().init);
        edges = 0;
        hist = [];
        anim = null;
        flash = {};
      }
      reset();
      const fmt = (v) => String(v);

      /** Run one edge instantly; returns the new register values. */
      function runEdge(regs) {
        const r = Object.assign({}, regs);
        if (mode === 'blocking') SC().stmts.forEach(([l, rr]) => (r[l] = r[rr]));
        else {
          const vals = SC().stmts.map(([, rr]) => r[rr]);
          SC().stmts.forEach(([l], i) => (r[l] = vals[i]));
        }
        return r;
      }
      function finishEdge(newR) {
        R = newR;
        edges++;
        hist.push(Object.assign({ edge: edges }, R));
        if (hist.length > 6) hist.shift();
      }
      function startEdge() {
        if (anim) finishAnim();
        if (EL.settings.get('motion') === 'reduced' && !loop.running) {
          finishEdge(runEdge(R));
          SC().stmts.forEach(([l]) => (flash[l] = tNow));
          draw();
          emit();
          return;
        }
        anim = { t: 0, before: Object.assign({}, R), queue: {}, live: Object.assign({}, R), done: [] };
        if (!loop.running) loop.play();
        emit();
      }
      function finishAnim() {
        if (!anim) return;
        finishEdge(runEdge(anim.before));
        anim = null;
      }
      const nSt = () => SC().stmts.length;
      const total = () => T_WAKE + nSt() * T_STMT + (mode === 'nonblocking' ? T_NBA : 0) + 0.2;
      /** Where the animation is: {phase, i (statement), f (0..1 within it)}. */
      function where(t) {
        if (t < T_WAKE) return { phase: 'wake', f: t / T_WAKE };
        const k = (t - T_WAKE) / T_STMT;
        if (k < nSt()) return { phase: 'active', i: Math.floor(k), f: k - Math.floor(k) };
        if (mode === 'nonblocking') {
          const f = (t - T_WAKE - nSt() * T_STMT) / T_NBA;
          if (f < 1) return { phase: 'nba', f };
        }
        return { phase: 'end', f: 1 };
      }
      /** Apply the effects of the animation up to time t to anim.live / anim.queue. */
      function stepAnim(t) {
        const w = where(t);
        const live = Object.assign({}, anim.before);
        const queue = {};
        SC().stmts.forEach(([l, rr], i) => {
          const doneStmt = w.phase === 'nba' || w.phase === 'end' || (w.phase === 'active' && (i < w.i || (i === w.i && w.f >= 0.8)));
          if (!doneStmt) return;
          if (mode === 'blocking') live[l] = live[rr];
          else queue[l] = { v: anim.readAt[i] };
        });
        if (mode === 'nonblocking' && (w.phase === 'end' || (w.phase === 'nba' && w.f >= 0.85))) Object.keys(queue).forEach((l) => (live[l] = queue[l].v));
        return { w, live, queue };
      }

      /* ---------------- layout */
      function geo(W) {
        const nar = W < 700;
        const cs = W < 420 ? 11.5 : 12.5;
        const codeH = H.codeH(5, { size: cs, title: true });
        if (!nar) {
          const lw = Math.min(330, W * 0.36);
          const rx = lw + 30;
          const histY = 10 + codeH + 26;
          return {
            nar, cs, code: { x: 10, y: 10, w: lw }, hist: { x: 10, y: histY, w: lw },
            regs: { x: rx, y: 42, w: W - rx - 12 }, queue: { y: 132 }, tl: { x: rx, y: 210, w: W - rx - 12 },
            H: Math.max(histY + 150, 300),
          };
        }
        const regsY = 10 + codeH + 34;
        const qY = regsY + 88;
        const tlY = qY + 74;
        const histY = tlY + 86;
        return {
          nar, cs, code: { x: 8, y: 10, w: W - 16 }, regs: { x: 8, y: regsY, w: W - 16 }, queue: { y: qY },
          tl: { x: 8, y: tlY, w: W - 16 }, hist: { x: 8, y: histY, w: W - 16 }, H: histY + 140,
        };
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      function code() {
        const o = op();
        return ['always @(posedge clk) begin'].concat(SC().stmts.map(([l, r]) => '  ' + l + ' ' + o + ' ' + r + ';')).concat(['end']);
      }

      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        const A = anim ? stepAnim(anim.t) : null;
        const w = A ? A.w : { phase: 'idle' };
        const vals = A ? A.live : R;
        const queue = A ? A.queue : {};
        /* code */
        const mark = {};
        if (w.phase === 'active') mark[1 + w.i] = t.accent;
        if (w.phase === 'wake') mark[0] = t.accent;
        const notes = {};
        if (A) SC().stmts.forEach(([l], i) => {
          if (w.phase === 'active' && i > w.i) return;
          if (w.phase === 'active' && i === w.i && w.f < 0.35) return;
          notes[1 + i] = { text: mode === 'blocking' ? '→ ' + l + ' = ' + fmt(anim.readAt[i]) : 'queue ' + fmt(anim.readAt[i]), color: mode === 'blocking' ? '#ffd166' : '#89ddff' };
        });
        H.code(g, code(), G.code.x, G.code.y, { lang: 'verilog', size: G.cs, w: G.code.w, mark, arrow: w.phase === 'active' ? 1 + w.i : null, notes, title: SC().title + ' · ' + (mode === 'blocking' ? 'blocking =' : 'non-blocking <=') });

        /* registers */
        const regs = SC().regs;
        const n = regs.length;
        const bw = Math.min(70, (G.regs.w - 20) / n - 18), bh = 40;
        const gap = (G.regs.w - n * bw) / (n + 1);
        const bx = (i) => G.regs.x + gap + i * (bw + gap);
        H.text(g, 'registers', G.regs.x, G.regs.y - 26, { size: 11, color: t.muted });
        const pos = {};
        regs.forEach((r, i) => {
          const isIn = r === SC().input;
          const f = flash[r] != null ? Math.max(0, 1 - (tNow - flash[r]) / 0.8) : 0;
          H.box(g, bx(i), G.regs.y, bw, bh, { name: isIn ? r + ' (input)' : r, value: fmt(vals[r]), col: isIn ? t.muted : t.digital, flash: f, size: 17, nameSize: 12 });
          pos[r] = [bx(i) + bw / 2, G.regs.y + bh / 2];
        });
        /* queue */
        const qy = G.queue.y;
        if (mode === 'nonblocking') {
          K.panel(g, G.regs.x, qy - 8, G.regs.w, 50, { r: 8, fill: K.rgba(t.accent, t.dark ? 0.08 : 0.05), stroke: K.rgba(t.accent, 0.5), dash: [5, 4] });
          H.text(g, 'NBA queue: values waiting to be written', G.regs.x + 8, qy + 2, { size: 11, color: t.accent, bold: true });
          regs.forEach((r) => {
            if (!SC().stmts.some(([l]) => l === r)) return;
            const [x] = pos[r];
            const q = queue[r];
            K.panel(g, x - 26, qy + 12, 52, 24, { r: 5, fill: q ? K.rgba(t.accent, 0.2) : t.panel, stroke: q ? t.accent : t.line, dash: q ? null : [3, 3] });
            H.text(g, q ? r + '←' + fmt(q.v) : r + '←?', x, qy + 24, { align: 'center', size: 11.5, mono: true, bold: true, color: q ? t.accent : t.muted });
          });
        } else {
          H.text(g, 'blocking: each statement writes its register immediately — no queue', G.regs.x + 8, qy + 14, { size: 11.5, color: t.muted });
        }
        /* moving tokens */
        if (A && w.phase === 'active' && w.f >= 0.3 && w.f < 0.8) {
          const [l, rr] = SC().stmts[w.i];
          const f = H.ease((w.f - 0.3) / 0.5);
          const from = pos[rr];
          const to = mode === 'blocking' ? pos[l] : [pos[l][0], qy + 24];
          const arc = mode === 'blocking' ? -46 : 0;
          const x = from[0] + (to[0] - from[0]) * f;
          const y = from[1] + (to[1] - from[1]) * f + arc * Math.sin(Math.PI * f);
          token(x, y, fmt(anim.readAt[w.i]), mode === 'blocking' ? t.warn : t.accent);
        }
        if (A && w.phase === 'nba' && w.f < 0.85) {
          const f = H.ease(w.f / 0.85);
          Object.keys(queue).forEach((l) => {
            const from = [pos[l][0], qy + 24], to = pos[l];
            token(from[0], from[1] + (to[1] - from[1]) * f, fmt(queue[l].v), t.accent);
          });
        }
        /* timeline of the time step */
        drawTimeline(G, t, w);
        /* history */
        drawHist(G, t);
        narrate(w);
      }
      function token(x, y, txt, col) {
        const t = ctx.theme();
        g.save();
        g.shadowColor = col;
        g.shadowBlur = 10;
        g.beginPath();
        g.arc(x, y, 14, 0, Math.PI * 2);
        g.fillStyle = col;
        g.fill();
        g.restore();
        H.text(g, txt, x, y + 0.5, { align: 'center', size: 13, mono: true, bold: true, color: t.dark ? '#111' : '#fff' });
      }
      function drawTimeline(G, t, w) {
        const T = G.tl;
        H.text(g, 'one time step: t = ' + (edges + (anim ? 1 : 0)) * 10 + ' ns, rising edge of clk', T.x, T.y - 2, { size: 11, color: t.muted });
        const y = T.y + 10, h = 30;
        const nS = nSt();
        const nb = mode === 'nonblocking';
        const wAct = nb ? T.w * 0.64 : T.w;
        // active region
        K.panel(g, T.x, y, wAct - 6, h, { r: 6, fill: w.phase === 'active' || w.phase === 'wake' ? K.rgba(t.accent, 0.16) : t.panel, stroke: w.phase === 'active' ? t.accent : t.line });
        H.text(g, G.nar ? 'active' : 'active region', T.x + 8, y + h / 2, { size: 11.5, bold: true, color: t.ink });
        const lab = G.nar ? 42 : 92;
        const sw = (wAct - 6 - lab - 8) / nS;
        for (let i = 0; i < nS; i++) {
          const x = T.x + lab + i * sw;
          const on = w.phase === 'active' && w.i === i;
          const done = (w.phase === 'active' && i < w.i) || w.phase === 'nba' || w.phase === 'end';
          K.panel(g, x + 2, y + 5, sw - 4, h - 10, { r: 4, fill: on ? t.accent : done ? K.rgba(t.good, 0.2) : t.bg, stroke: on ? t.accent : t.line });
          H.text(g, String(i + 1), x + sw / 2, y + h / 2 + 0.5, { align: 'center', size: 11.5, mono: true, bold: true, color: on ? (t.dark ? '#111' : '#fff') : t.ink });
        }
        if (nb) {
          const x = T.x + wAct;
          K.panel(g, x, y, T.w - wAct, h, { r: 6, fill: w.phase === 'nba' ? K.rgba(t.accent, 0.3) : t.panel, stroke: w.phase === 'nba' ? t.accent : t.line });
          H.text(g, G.nar ? 'NBA' : 'NBA region: write all', x + (T.w - wAct) / 2, y + h / 2, { align: 'center', size: 11.5, bold: true, color: t.ink });
        }
        // time arrow
        D.arrow(g, T.x, y + h + 10, T.x + T.w, y + h + 10, { color: t.muted, width: 1.2, head: 6 });
        H.text(g, 'order of events inside the same simulation time', T.x + T.w / 2, y + h + 20, { align: 'center', size: 10, color: t.muted });
      }
      function drawHist(G, t) {
        const P = G.hist;
        const regs = SC().regs.filter((r) => r !== SC().input);
        H.text(g, 'after each edge', P.x, P.y, { size: 11, color: t.muted });
        const cols = ['edge'].concat(regs);
        const cw = Math.min(56, (P.w - 4) / cols.length);
        const rh = 18;
        cols.forEach((cn, j) => H.text(g, cn, P.x + j * cw + cw / 2, P.y + 18, { align: 'center', size: 11.5, mono: true, bold: true, color: t.ink }));
        g.save();
        g.strokeStyle = t.line;
        g.beginPath();
        g.moveTo(P.x, P.y + 28);
        g.lineTo(P.x + cw * cols.length, P.y + 28);
        g.stroke();
        g.restore();
        const rows = [Object.assign({ edge: 0 }, SC().init)].concat(hist).slice(-5);
        rows.forEach((row, k) => {
          cols.forEach((cn, j) => H.text(g, String(row[cn]), P.x + j * cw + cw / 2, P.y + 38 + k * rh, { align: 'center', size: 12, mono: true, color: cn === 'edge' ? t.muted : t.ink }));
        });
      }

      function narrate(w) {
        const sc = scen, bl = mode === 'blocking';
        let md;
        if (w.phase === 'wake') md = 'Rising edge of clk: the always block wakes up. Its statements now run **one after another**, all at the same simulation time.';
        else if (w.phase === 'active') {
          const [l, rr] = SC().stmts[w.i];
          md = 'Statement ' + (w.i + 1) + ' reads **' + rr + ' = ' + anim.readAt[w.i] + '**' + (bl ? ' and writes it into ' + l + ' **at once** — any later statement that reads ' + l + ' gets the new value.' : ' and parks “' + l + ' ← ' + anim.readAt[w.i] + '” in the NBA queue. ' + l + ' itself does **not** change yet.');
        } else if (w.phase === 'nba') md = 'Every statement has run. Now the NBA region writes **all queued values together**, exactly like flip-flops that share a clock edge.';
        else {
          if (sc === 'swap') md = bl ? 'After `a = b; b = a;` **both registers hold the old b**: the second statement read the a that the first had just overwritten. Synthesis would build a.D = b and b.D = b — not a swap.' : 'After `a <= b; b <= a;` the values are **swapped**: both right-hand sides were read before anything was written. Synthesis builds two flip-flops with crossed inputs.';
          else if (sc === 'shift') md = bl ? 'With blocking assignments **q1, q2 and q3 all take d at the first edge**: each statement passed the new value straight on. This is not a shift register.' : 'With non-blocking assignments each register takes the **old** value of its neighbour: d moves one place per edge — a three-stage shift register.';
          else md = bl ? 'Written backwards, the blocking version happens to shift correctly, because each statement reads its neighbour **before** that neighbour is overwritten. It works, but only because of the order — move one line and it breaks.' : 'Non-blocking assignments do not care about the order: written backwards it is the same shift register.';
          if (!edges && !anim) md = 'Choose blocking or non-blocking and press **Clock edge**. Start values: ' + SC().regs.map((r) => r + ' = ' + SC().init[r]).join(', ') + '.';
        }
        say(md);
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
        tNow += dt;
        if (anim && dt > 0) {
          if (!anim.readAt) anim.readAt = [];
          anim.t += dt;
          if (anim.t >= total()) {
            const after = runEdge(anim.before);
            SC().stmts.forEach(([l]) => { if (after[l] !== anim.before[l] || mode === 'nonblocking') flash[l] = tNow; });
            finishAnim();
            emit();
          }
        }
        draw();
      }, { autoplay: true });
      // the value each statement reads (computed when the edge starts)
      const origStart = startEdge;
      function startEdgeWithReads() {
        origStart();
        if (anim) {
          const r = Object.assign({}, anim.before);
          anim.readAt = SC().stmts.map(([l, rr]) => {
            const v = r[rr];
            if (mode === 'blocking') r[l] = v;
            return v;
          });
        }
      }
      ctx.playbar(loop, { reset: () => { reset(); }, stepDt: 0.25 });

      /* ---------------- controls */
      const gC = ctx.group('Example');
      const selS = ctx.select({ label: 'Code', options: Object.keys(SCEN).map((k) => [k, SCEN[k].title]), value: scen, group: gC, onChange: (v) => setScen(v) });
      const segM = ctx.segmented({ label: 'Assignment', options: [['blocking', 'blocking  ='], ['nonblocking', 'non-blocking  <=']], value: mode, group: gC, onChange: (v) => setMode(v) });
      const gA = ctx.group('Actions');
      ctx.button('Clock edge ↑', () => startEdgeWithReads(), 'primary', null, gA);
      ctx.button('Reset values', () => { reset(); draw(); emit(); }, '', null, gA);
      const btnD = ctx.button('Toggle d', () => { if (SC().input) { R.d = 1 - R.d; draw(); emit(); } }, '', null, gA);
      function setScen(v) {
        if (!SCEN[v]) return;
        scen = v;
        selS.input.value = v;
        reset();
        K.show(btnD, !!SC().input);
        draw();
        emit();
      }
      function setMode(v) {
        mode = v === 'nonblocking' ? 'nonblocking' : 'blocking';
        segM.set(mode);
        anim = null;
        draw();
        emit();
      }
      K.show(btnD, !!SC().input);
      const roV = ctx.readout('Edges given');

      const api = {
        state() {
          const s = { scenario: scen, mode, edges, busy: !!anim, phase: anim ? where(anim.t).phase : 'idle' };
          Object.keys(R).forEach((k) => (s[k] = R[k]));
          roV.set(String(edges));
          return s;
        },
        set(p) {
          if (p.scenario != null && p.scenario !== scen) setScen(p.scenario);
          if (p.mode != null && p.mode !== mode) setMode(p.mode);
          if (p.reset) reset();
          ['a', 'b', 'd'].forEach((k) => { if (p[k] != null && k in R) R[k] = Number(p[k]); });
          if (p.edge) {
            if (anim) finishAnim();
            const k = p.edge === true ? 1 : Number(p.edge);
            for (let i = 0; i < k; i++) finishEdge(runEdge(R));
          }
          draw();
          emit();
        },
        destroy() {},
      };
      return api;
    },
  });
})();
