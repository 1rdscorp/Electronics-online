/* Digital → Computer design: sqrt-processor — a dedicated processor that finds the integer square root
 * of an 8-bit number by subtracting the odd numbers 1, 3, 5, … (1 + 3 + … + (2k − 1) = k²).
 * Datapath (registers N, D, R with their multiplexers and function units, status GE = N ≥ D) beside the
 * ASM chart of its controller: four Moore states, or two states with conditional outputs. Each clock
 * edge moves a token along the chart and loads the registers.
 * Uses EL.rtlKit (X.sq), EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = EL.rtlKit;
  const SQ = X.sq;

  const DPW = 400, DPH = 268; // datapath design box
  const AW = 300, AH = 418; // ASM chart design box

  /* ---------- ASM chart geometry */
  const DIA = { start: [150, 100], ge: [150, 292] }; // decision boxes (half-size 55 × 20)
  const CHART = {
    4: {
      boxes: [
        { s: 0, y: 20, h: 44, lines: ['Ready'] },
        { s: 1, y: 136, h: 48, lines: ['N ← Nin', 'D ← 1,  R ← 0'] },
        { s: 2, y: 220, h: 36, lines: [] },
        { s: 3, y: 330, h: 50, lines: ['N ← N − D,  D ← D + 2', 'R ← R + 1'] },
      ],
      ovals: [],
      paths: {
        '0-0': [[150, 64], [150, 100], [275, 100], [275, 42], [240, 42]],
        '0-1': [[150, 64], [150, 136]],
        '1-2': [[150, 184], [150, 220]],
        '2-3': [[150, 256], [150, 330]],
        '2-0': [[150, 256], [150, 292], [25, 292], [25, 42], [60, 42]],
        '3-2': [[150, 380], [150, 402], [275, 402], [275, 200], [150, 200], [150, 220]],
      },
      block: { 0: ['b0', 'start'], 1: ['b1'], 2: ['b2', 'ge'], 3: ['b3'] },
    },
    2: {
      boxes: [
        { s: 0, y: 20, h: 44, lines: ['Ready'] },
        { s: 1, y: 220, h: 36, lines: [] },
      ],
      ovals: [
        { id: 'init', y: 136, h: 44, lines: ['N ← Nin', 'D ← 1,  R ← 0'] },
        { id: 'step', y: 330, h: 46, lines: ['N ← N − D,  D ← D + 2', 'R ← R + 1'] },
      ],
      paths: {
        '0-0': [[150, 64], [150, 100], [275, 100], [275, 42], [240, 42]],
        '0-1': [[150, 64], [150, 220]],
        '1-1': [[150, 256], [150, 402], [275, 402], [275, 200], [150, 200], [150, 220]],
        '1-0': [[150, 256], [150, 292], [25, 292], [25, 42], [60, 42]],
      },
      block: { 0: ['b0', 'start', 'init'], 1: ['b1', 'ge', 'step'] },
    },
  };

  EL.sim('sqrt-processor', {
    title: 'A dedicated processor: integer square root',
    kind: 'animation',
    category: 'digital',
    subcategory: 'computer',
    description: 'A small processor built for one job: R = ⌊√N⌋ by subtracting 1, 3, 5, … from N while it can. Watch the controller step through its ASM chart while the datapath registers load, and compare the four-state controller with a two-state one that uses conditional outputs.',
    howto:
      '* Choose **Nin** and press **Start**: the Start input is high for one clock edge. Play runs one clock per beat; **Clock ↑** gives a single edge.\n' +
      '* The controller sends the control signals **INIT** and **STEP** to the datapath and reads back the status signal **GE** = (N ≥ D), the carry out of the subtractor N − D.\n' +
      '* INIT makes the three multiplexers pick the start values; INIT or STEP loads the registers. At an edge with STEP = 1 all three transfers happen at once.\n' +
      '* Switch the **Controller** between four Moore states and two states with conditional outputs (ovals), and compare the clock counts in the trace.',
    defaults: { nin: 30, variant: 4 },
    create(root, params, ctx) {
      let v = Number(params.variant) === 2 ? 2 : 4;
      let nin = X.u8(Number(params.nin));
      let s = 0, r = { N: 0, D: 0, R: 0 };
      let start = 0, busy = false, clocks = 0, nEdge = 0, done = null;
      let trace = [];
      let acc = 0, anim = null, flash = 0, lastKey = '';
      const RATE = 1 / 1.1; // clock edges per second at speed 1
      const say = K.narrator(ctx);
      const reduced = () => EL.settings.get('motion') === 'reduced';
      const names = () => (v === 2 ? SQ.names2 : SQ.names4);
      const code = (st) => (v === 2 ? String(st) : X.bin(st, 2));

      function geo(W) {
        const nar = W < 780;
        const G = { nar, rowH: nar ? 19 : 20 };
        if (nar) {
          G.dp = { x: 2, y: 4, w: W - 4 };
          G.dp.h = Math.min(G.dp.w * (DPH / DPW), DPH * 1.15);
          const aw = Math.min(W - 8, AW * 1.15);
          G.as = { x: (W - aw) / 2, y: G.dp.y + G.dp.h + 14, w: aw, h: aw * (AH / AW) };
          G.tb = { x: 8, y: G.as.y + G.as.h + 16, w: W - 16 };
        } else {
          const lw = Math.min(W * 0.55, 600);
          G.dp = { x: 4, y: 8, w: lw, h: Math.min(lw * (DPH / DPW), DPH * 1.45) };
          G.tb = { x: 12, y: G.dp.y + G.dp.h + 18, w: lw - 16 };
          const aw = W - lw - 30;
          const ah = Math.max(G.tb.y + G.rowH * 8 + 26 - 10, Math.min(aw * (AH / AW), AH * 1.4));
          G.as = { x: lw + 22, y: 6, w: aw, h: ah };
        }
        G.tbH = 24 + G.rowH * 8;
        G.H = Math.max(G.tb.y + G.tbH + 6, G.as.y + G.as.h + 6);
        return G;
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      const ctrl = (st, stt, ge) => (v === 2 ? SQ.ctrl2(st, stt, ge) : SQ.ctrl4(st, stt, ge));
      const next = (st, stt, ge) => (v === 2 ? SQ.next2(st, stt, ge) : SQ.next4(st, stt, ge));

      /* ---------------- one clock edge */
      function edge(animate) {
        const ge = SQ.ge(r);
        const cs = ctrl(s, start, ge);
        const ns = next(s, start, ge);
        if (s === 0 && start) {
          busy = true;
          clocks = 0;
          done = null;
        }
        const r2 = SQ.edge(r, cs, nin);
        if (busy) clocks++;
        nEdge++;
        trace.push({ n: nEdge, st: names()[s], start, ge, tr: cs.INIT ? 'INIT' : cs.STEP ? 'STEP' : '—', N: r2.N, D: r2.D, R: r2.R });
        if (trace.length > 60) trace.shift();
        lastKey = s + '-' + ns;
        const path = CHART[v].paths[lastKey];
        anim = animate && !reduced() && path ? { t: 0, path } : null;
        flash = animate && (cs.INIT || cs.STEP) ? 1 : 0;
        r = r2;
        s = ns;
        start = 0;
        if (busy && s === 0) {
          busy = false;
          done = { R: r.R, clocks, nin };
        }
      }
      function reset() {
        s = 0;
        r = { N: 0, D: 0, R: 0 };
        start = 0;
        busy = false;
        clocks = 0;
        nEdge = 0;
        done = null;
        trace = [];
        acc = 0;
        anim = null;
        flash = 0;
        lastKey = '';
      }

      /* ---------------- drawing */
      function drawDatapath(G, t) {
        const F = K.fit(G.dp.w, G.dp.h, DPW, DPH);
        const P = (x, y) => [G.dp.x + F.X(x), G.dp.y + F.Y(y)];
        const s0 = F.s;
        const fs = (q) => q * Math.max(0.9, Math.min(1.3, s0));
        const ge = SQ.ge(r);
        const cs = ctrl(s, start, ge);
        const ld = cs.INIT || cs.STEP;
        const live = t.accent, dim = K.rgba(t.muted, 0.55);
        const wire = (pts, on, o = {}) => X.wire(g, pts.map((q) => P(q[0], q[1])), { col: on ? o.col || live : dim, w: on ? 2.4 : 1.4, arrow: o.arrow, head: 7 });
        const cols = [
          { k: 'N', cx: 75, init: 'Nin', initV: nin, unit: 'N − D', uv: X.u8(r.N - r.D) },
          { k: 'D', cx: 205, init: '1', initV: 1, unit: 'D + 2', uv: X.u8(r.D + 2) },
          { k: 'R', cx: 335, init: '0', initV: 0, unit: 'R + 1', uv: X.u8(r.R + 1) },
        ];
        // wires first
        cols.forEach((cl) => {
          const x = cl.cx;
          wire([[x, 168], [x, 182], [x - 62, 182], [x - 62, 22], [x - 17.5, 22], [x - 17.5, 30]], ld && !cs.INIT, { arrow: true });
          wire([[x + 17.5, 14], [x + 17.5, 30]], !!cs.INIT, { arrow: true });
          wire([[x, 48], [x, 66]], ld, { arrow: true });
        });
        wire([[75, 106], [75, 122], [55, 122], [55, 140]], true, { col: t.digital, arrow: true });
        wire([[205, 106], [205, 140]], true, { col: t.digital, arrow: true });
        wire([[205, 126], [95, 126], [95, 140]], true, { col: t.digital, arrow: true });
        wire([[335, 106], [335, 140]], true, { col: t.digital, arrow: true });
        wire([[110, 168], [110, 214]], true, { col: ge ? t.high : t.muted, arrow: true });
        {
          const p = P(205, 126);
          g.save();
          g.fillStyle = t.digital;
          g.beginPath();
          g.arc(p[0], p[1], 3 * Math.max(0.9, s0), 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        cols.forEach((cl) => {
          const x = cl.cx;
          // start value
          D.label(g, cl.k === 'N' ? 'Nin = ' + nin : cl.init, ...P(x + 17.5, 8), { align: 'center', size: fs(10.5), bold: true, mono: true, color: cs.INIT ? t.accent : t.muted });
          // multiplexer, select = INIT
          const mp = P(x - 35, 30);
          X.mux(g, mp[0], mp[1], 70 * s0, 18 * s0, { n: 2, dir: 'down', sel: cs.INIT ? 1 : 0, active: !!ld, inLabels: ['0', '1'], inSize: fs(8.5), slope: 0.2 });
          D.label(g, 'INIT', ...P(x + 38, 44), { size: fs(9), bold: !!cs.INIT, color: cs.INIT ? t.accent : t.muted });
          // register
          const rp = P(x - 48, 66);
          X.reg(g, rp[0], rp[1], 96 * s0, 40 * s0, { name: cl.k, nameSide: 'inside', val: r[cl.k], flash: flash, active: ld, size: fs(15), binSize: fs(9), nameSize: fs(12) });
          D.label(g, 'LD', ...P(x + 52, 74), { size: fs(9), bold: !!ld, color: ld ? t.accent : t.muted });
          // function unit
          const up = P(x - 45, 140);
          const isSub = cl.k === 'N';
          K.panel(g, up[0], up[1], 90 * s0, 28 * s0, { r: 6, fill: t.panel, stroke: t.ink, lw: 1.4 });
          D.label(g, cl.unit + ' = ' + cl.uv, ...P(x + (isSub ? -6 : 0), 154.5), { align: 'center', size: fs(10.5), bold: true, mono: true, color: t.ink });
        });
        D.label(g, 'GE = ' + ge, ...P(116, 196), { size: fs(10.5), bold: true, mono: true, color: ge ? t.high : t.muted });
        D.label(g, '(N ≥ D: carry out of N + D̄ + 1)', ...P(160, 196), { size: fs(9), color: t.muted });
        // controller strip
        const cp = P(10, 214);
        K.panel(g, cp[0], cp[1], 380 * s0, 50 * s0, { r: 8, fill: K.rgba(t.accent, t.dark ? 0.1 : 0.05), stroke: t.accent, lw: 1.5 });
        D.label(g, 'controller', ...P(20, 226), { size: fs(10), bold: true, color: t.muted });
        D.label(g, 'state ' + names()[s] + ' (' + code(s) + ')', ...P(20, 248), { size: fs(12), bold: true, mono: true, color: t.accent });
        const sig = (x, y, nm, val, col) => X.sig(g, ...P(x, y), nm, val, { size: fs(10.5), r: 4.5 * Math.max(0.9, s0), col });
        sig(156, 228, 'Start', start, t.warn);
        sig(156, 250, 'GE', ge, t.high);
        sig(250, 228, 'Ready', cs.READY, t.good);
        sig(250, 250, 'INIT', cs.INIT, t.accent);
        sig(320, 250, 'STEP', cs.STEP, t.accent);
        D.label(g, 'in', ...P(146, 239), { align: 'right', size: fs(9), color: t.muted });
        D.label(g, 'out', ...P(240, 239), { align: 'right', size: fs(9), color: t.muted });
      }

      function drawChart(G, t) {
        const F = K.fit(G.as.w, G.as.h, AW, AH);
        const P = (x, y) => [G.as.x + F.X(x), G.as.y + F.Y(y)];
        const sc = F.s;
        const fs = (q) => q * Math.max(0.88, Math.min(1.25, sc));
        const C = CHART[v];
        const ge = SQ.ge(r);
        const lit = new Set(C.block[s]);
        const wire = (pts, o = {}) => X.wire(g, pts.map((q) => P(q[0], q[1])), { col: o.col || t.ink, w: o.w || 1.5, arrow: o.arrow, head: 7 });
        // block highlight
        {
          const yTop = C.boxes.find((b) => b.s === s).y - 8;
          const yBot = v === 4 ? { 0: 124, 1: 192, 2: 316, 3: 388 }[s] : { 0: 186, 1: 382 }[s];
          const p = P(36, yTop);
          K.panel(g, p[0], p[1], 228 * sc, (yBot - yTop) * sc, { r: 10, fill: K.rgba(t.accent, t.dark ? 0.1 : 0.05), stroke: K.rgba(t.accent, 0.45), lw: 1, dash: [5, 4] });
        }
        // connections
        wire([[150, 64], [150, 80]]);
        wire([[150, 120], [150, 136]], { arrow: true });
        wire([[205, 100], [275, 100], [275, 42], [240, 42]], { arrow: true });
        if (v === 4) wire([[150, 184], [150, 220]], { arrow: true });
        else wire([[150, 180], [150, 220]], { arrow: true });
        wire([[150, 256], [150, 272]]);
        wire([[150, 312], [150, 330]], { arrow: true });
        wire([[95, 292], [25, 292], [25, 42], [60, 42]], { arrow: true });
        wire([[150, v === 4 ? 380 : 376], [150, 402], [275, 402], [275, 200], [150, 200]]);
        {
          const p = P(150, 200);
          g.save();
          g.fillStyle = t.ink;
          g.beginPath();
          g.arc(p[0], p[1], 3 * Math.max(0.9, sc), 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        D.label(g, '1', ...P(156, 128), { size: fs(10), bold: true, color: t.muted });
        D.label(g, '0', ...P(212, 93), { size: fs(10), bold: true, color: t.muted });
        D.label(g, '1', ...P(156, 321), { size: fs(10), bold: true, color: t.muted });
        D.label(g, '0', ...P(88, 285), { align: 'right', size: fs(10), bold: true, color: t.muted });
        // state boxes
        C.boxes.forEach((b) => {
          const on = b.s === s;
          const p = P(60, b.y);
          K.panel(g, p[0], p[1], 180 * sc, b.h * sc, { r: 3, fill: on ? K.rgba(t.accent, t.dark ? 0.22 : 0.12) : t.panel, stroke: on ? t.accent : t.ink, lw: on ? 2.4 : 1.5 });
          D.label(g, names()[b.s], ...P(60, b.y - 7), { size: fs(11), bold: true, color: on ? t.accent : t.ink });
          D.label(g, code(b.s), ...P(240, b.y - 7), { align: 'right', size: fs(10.5), mono: true, color: t.muted });
          const ln = b.lines.length ? b.lines : ['(no transfer)'];
          ln.forEach((l, i) => D.label(g, l, ...P(150, b.y + b.h / 2 + (i - (ln.length - 1) / 2) * 15), { align: 'center', size: fs(b.lines.length ? 11.5 : 10.5), bold: !!b.lines.length, mono: !!b.lines.length && l !== 'Ready', color: b.lines.length ? t.ink : t.muted }));
        });
        // conditional output boxes (ovals)
        C.ovals.forEach((o) => {
          const active = (o.id === 'init' && s === 0 && start) || (o.id === 'step' && s === 1 && ge);
          const p = P(50, o.y);
          K.panel(g, p[0], p[1], 200 * sc, o.h * sc, { r: (o.h * sc) / 2, fill: active ? K.rgba(t.accent, t.dark ? 0.22 : 0.12) : t.panel, stroke: active ? t.accent : t.ink, lw: active ? 2.2 : 1.5 });
          o.lines.forEach((l, i) => D.label(g, l, ...P(150, o.y + o.h / 2 + (i - (o.lines.length - 1) / 2) * 15), { align: 'center', size: fs(11), bold: true, mono: true, color: t.ink }));
          D.label(g, o.id.toUpperCase(), ...P(254, o.y + o.h / 2), { size: fs(9.5), bold: true, color: active ? t.accent : t.muted });
        });
        // decision boxes
        [['start', 'Start'], ['ge', 'GE']].forEach(([id, nm]) => {
          const [cx, cy] = DIA[id];
          const val = id === 'start' ? start : ge;
          const on = lit.has(id);
          const pts = [[cx, cy - 20], [cx + 55, cy], [cx, cy + 20], [cx - 55, cy]].map((q) => P(q[0], q[1]));
          g.save();
          g.beginPath();
          pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
          g.closePath();
          g.fillStyle = on ? K.rgba(t.warn, t.dark ? 0.2 : 0.1) : t.panel;
          g.fill();
          g.strokeStyle = on ? t.warn : t.ink;
          g.lineWidth = on ? 2.2 : 1.5;
          g.stroke();
          g.restore();
          D.label(g, nm + (on ? ' = ' + val : ''), ...P(cx, cy + 0.5), { align: 'center', size: fs(11), bold: true, color: on ? t.ink : t.ink });
        });
        // token travelling along the transition just taken
        if (anim) {
          const pts = anim.path.map((q) => P(q[0], q[1]));
          const L = D.pathLength(pts);
          const q = D.pointAt(pts, X.ease(anim.t) * L);
          g.save();
          g.shadowColor = t.accent;
          g.shadowBlur = 12;
          g.fillStyle = t.accent;
          g.beginPath();
          g.arc(q[0], q[1], 6.5 * Math.max(0.9, sc), 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }

      function drawTrace(G, t) {
        const T = G.tb;
        let y = T.y;
        const ttl = 'Clock edges' + (busy || done ? ' · this run: ' + clocks + (clocks === 1 ? ' clock' : ' clocks') : '');
        D.label(g, ttl, T.x, y + 6, { size: 12, bold: true, color: t.ink });
        y += 18;
        const cw = [28, 52, 42, 34, 0, 40, 40, 40];
        cw[4] = Math.max(40, T.w - cw.reduce((a, b) => a + b, 0));
        const xs = [];
        cw.reduce((a, w) => (xs.push(a), a + w), T.x);
        const rows = trace.slice(-7);
        K.panel(g, T.x - 4, y - 2, T.w + 8, G.rowH * 8 + 4, { r: 7, fill: K.rgba(t.panel, t.dark ? 0.6 : 0.7) });
        ['#', 'state', 'Start', 'GE', 'transfer', 'N', 'D', 'R'].forEach((h, i) => D.label(g, h, xs[i] + cw[i] / 2, y + G.rowH / 2, { align: 'center', size: 10.5, bold: true, color: t.muted }));
        rows.forEach((e, k) => {
          const yy = y + G.rowH * (k + 1) + G.rowH / 2;
          const last = k === rows.length - 1;
          const cells = [e.n, e.st, e.start, e.ge, e.tr, e.N, e.D, e.R];
          cells.forEach((txt, i) => D.label(g, String(txt), xs[i] + cw[i] / 2, yy, { align: 'center', size: 11, mono: true, bold: last && i >= 4, color: i === 4 && txt !== '—' ? t.accent : last ? t.ink : t.muted }));
        });
        if (!rows.length) D.label(g, 'press Start, then Play or Clock ↑', T.x + T.w / 2, y + G.rowH * 1.5, { align: 'center', size: 11, color: t.muted });
      }

      function narrate() {
        const ge = SQ.ge(r);
        const cs = ctrl(s, start, ge);
        const nm = names()[s];
        let md;
        if (s === 0) {
          if (done) md = '**Done.** R = ' + done.R + ' = ⌊√' + done.nin + '⌋ after **' + done.clocks + ' clocks** (' + (v === 4 ? '2R + 3' : 'R + 2') + ' for this controller). Ready is 1 again; ';
          else md = '**WAIT**: Ready = 1 and no register changes. ';
          md += start ? 'Start = 1, so at the next edge ' + (v === 4 ? 'the controller moves to INIT.' : 'the conditional output INIT loads N ← ' + nin + ', D ← 1, R ← 0 while the controller moves to LOOP.') : 'Press **Start** to begin.';
        } else if (v === 4 && s === 1) md = '**INIT**: INIT = 1 steers the three multiplexers to the start values. At the edge N ← ' + nin + ', D ← 1, R ← 0.';
        else if ((v === 4 && s === 2) || v === 2) {
          md = '**' + nm + '**: GE = (N ≥ D) = (' + r.N + ' ≥ ' + r.D + ') = **' + ge + '**. ';
          if (ge) md += v === 4 ? 'Next state STEP: another odd number fits.' : 'The conditional output STEP is active: at the edge N ← ' + X.u8(r.N - r.D) + ', D ← ' + (r.D + 2) + ', R ← ' + (r.R + 1) + ', and the controller stays in LOOP.';
          else md += 'D does not fit any more, so the answer is R = ' + r.R + ' and the next state is WAIT.';
        } else md = '**STEP**: all three transfers at the same edge — N ← ' + r.N + ' − ' + r.D + ' = ' + X.u8(r.N - r.D) + ', D ← ' + (r.D + 2) + ', R ← ' + (r.R + 1) + '. R counts the odd numbers removed so far.';
        say(md);
        roS.set(nm + ' (' + code(s) + ')');
        roC.set(busy || done ? String(clocks) : '—');
        void cs;
      }

      function draw(dt) {
        const t = ctx.theme();
        const G = geo(c.W);
        if (anim) {
          anim.t += dt / 0.55;
          if (anim.t >= 1) anim = null;
        }
        if (flash > 0) flash = Math.max(0, flash - dt / 0.6);
        c.clear();
        drawDatapath(G, t);
        drawChart(G, t);
        drawTrace(G, t);
        narrate();
      }

      const loop = ctx.loop((dt) => {
        acc += dt * RATE;
        if (acc >= 1) {
          acc = 0;
          if (s === 0 && !start && !busy) {
            loop.pause();
          } else {
            edge(true);
            ctx.emit(api.state());
          }
        }
        draw(dt);
      }, { autoplay: false });
      ctx.playbar(loop, { reset: () => { reset(); loop.redraw(); ctx.emit(api.state()); }, stepDt: 0.3 / RATE });

      const gIn = ctx.group('Input');
      const slN = ctx.slider({ label: 'Nin', min: 0, max: 255, step: 1, value: nin, group: gIn, fmt: (q) => q + '  (√ = ' + (Math.sqrt(q) % 1 ? Math.sqrt(q).toFixed(2) : Math.sqrt(q)) + ')', onInput: (q) => { nin = q; changed(); } });
      ctx.button('Start', () => { start = 1; acc = 0.55; changed(); loop.play(); }, 'primary', null, gIn);
      ctx.button('Clock ↑', () => { edge(true); acc = 0; changed(); if (anim || flash) { loop.play(); } }, '', null, gIn);
      const gV = ctx.group('Controller');
      const segV = ctx.segmented({ label: 'ASM chart', options: [[4, 'four states'], [2, 'two states']], value: v, group: gV, onChange: (q) => { v = Number(q); reset(); changed(); } });
      const roS = ctx.readout('State');
      const roC = ctx.readout('Clocks this run');

      function changed() {
        loop.redraw();
        ctx.emit(api.state());
      }

      const api = {
        state() {
          const ge = SQ.ge(r);
          const cs = ctrl(s, start, ge);
          return {
            variant: v, state: s, stateName: names()[s], N: r.N, D: r.D, R: r.R, GE: ge, start,
            ready: cs.READY, init: cs.INIT, step: cs.STEP, busy, done: !!done, result: done ? done.R : null,
            clocks, edges: nEdge, nin, isqrt: SQ.isqrt(nin), last: lastKey,
          };
        },
        set(p) {
          p = p || {};
          if (p.variant != null && Number(p.variant) !== v) {
            v = Number(p.variant) === 2 ? 2 : 4;
            segV.set(v);
            reset();
          }
          if (p.reset) reset();
          if (p.nin != null) {
            nin = X.u8(Number(p.nin));
            slN.set(nin);
          }
          if (p.start) start = 1;
          for (let i = 0; i < (Number(p.edges) || 0); i++) edge(false);
          if (p.run) {
            if (!busy) start = 1;
            for (let i = 0; i < 600 && (busy || start); i++) edge(false);
          }
          if (p.play) loop.play();
          changed();
        },
        destroy() {},
      };
      changed();
      return api;
    },
  });
})();
