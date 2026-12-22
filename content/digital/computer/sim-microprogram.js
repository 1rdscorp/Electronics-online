/* Digital → Computer design: microprogram-sequencer — the square-root processor's controller built as
 * microprogrammed control. Control memory (one word per ASM state), control address register CAR,
 * condition-select multiplexer and next-address multiplexer; two microinstruction formats (two-address,
 * increment-or-branch). A hardwired controller for the same chart runs alongside for comparison.
 * Bits of the control memory can be clicked to change the microprogram.
 * Uses EL.rtlKit (X.sq), EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = EL.rtlKit;
  const SQ = X.sq;

  const MW = 440, MH = 330; // design box of the control unit drawing
  const CELL = 24, GAP = 8, X0 = 60, ROW0 = 48, ROWH = 32;
  const NICK = { READY: 'RDY', INIT: 'INIT', STEP: 'STEP' };

  /** Column geometry of a format: [{key, bits, x, w, group}] */
  function columns(fmt) {
    const out = [];
    let x = X0;
    let prevGroup = null;
    fmt.fields.forEach(([k, n]) => {
      const grp = ['READY', 'INIT', 'STEP'].indexOf(k) >= 0 ? 'out' : k;
      if (prevGroup && grp !== prevGroup) x += GAP;
      out.push({ key: k, bits: n, x, w: n * CELL, group: grp });
      x += n * CELL;
      prevGroup = grp;
    });
    return out;
  }

  EL.sim('microprogram-sequencer', {
    title: 'Microprogrammed control: the sequencer at work',
    kind: 'animation',
    category: 'digital',
    subcategory: 'computer',
    description: 'The square-root processor again, but its controller is a small memory. The control address register CAR picks a word; some bits of the word are the control signals, the rest choose the next address. Compare two microinstruction formats and check every step against the hardwired controller.',
    howto:
      '* **CAR** holds the address of the current microinstruction; here the addresses are the ASM state codes (00 WAIT, 01 INIT, 10 TEST, 11 STEP).\n' +
      '* The outputs field (READY, INIT, STEP) drives the datapath directly. **COND** picks a condition through the condition-select multiplexer; its value steers the next-address multiplexer.\n' +
      '* **Two-address** format: next = A1 if the condition is 1, else A0. **Increment-or-branch**: next = ADDR if the condition is 1, else CAR + 1 — one address field fewer, so the words are narrower.\n' +
      '* Press **Start**, then Play or **Clock ↑**. The panel shows the next state a hardwired controller would choose; they always agree unless you change the microprogram by clicking its bits (**Restore** puts it back).',
    defaults: { format: 'two', nin: 30 },
    create(root, params, ctx) {
      let fmt = SQ.formats[params.format === 'inc' ? 'inc' : 'two'];
      let words = fmt.words.map((w) => Object.assign({}, w));
      let nin = X.u8(Number(params.nin));
      let car = 0, r = { N: 0, D: 0, R: 0 };
      let start = 0, busy = false, clocks = 0, nEdge = 0, done = null;
      let seq = [0];
      let acc = 0, anim = null, flash = 0;
      let bitRects = [];
      const RATE = 1 / 1.1;
      const say = K.narrator(ctx);
      const reduced = () => EL.settings.get('motion') === 'reduced';

      const edited = () => words.some((w, i) => fmt.fields.some(([k]) => w[k] !== fmt.words[i][k]));
      /** The sequencer with the (possibly edited) words. */
      function step(cr, st, ge) {
        const w = words[cr];
        let cv, nx;
        if (fmt.id === 'two') {
          cv = [0, st, ge, 1][w.COND];
          nx = cv ? w.A1 : w.A0;
        } else {
          cv = [0, 1 - st, 1 - ge, 1][w.COND];
          nx = cv ? w.ADDR : (cr + 1) & 3;
        }
        return { w, cv, next: nx, READY: w.READY, INIT: w.INIT, STEP: w.STEP };
      }

      function geo(W) {
        const nar = W < 800;
        const G = { nar };
        if (nar) {
          G.dp = { x: 8, y: 6, w: W - 16, h: 150 };
          G.mc = { x: 2, y: G.dp.y + G.dp.h + 10, w: W - 4 };
          G.mc.h = G.mc.w * (MH / MW);
          G.H = G.mc.y + G.mc.h + 6;
        } else {
          const mw = Math.min(W * 0.62, 680);
          G.mc = { x: 4, y: 6, w: mw, h: mw * (MH / MW) };
          G.dp = { x: mw + 22, y: 10, w: W - mw - 30, h: G.mc.h - 10 };
          G.H = Math.max(G.mc.y + G.mc.h + 6, 330);
        }
        return G;
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      /* ---------------- clock edge */
      function edge(animate) {
        const ge = SQ.ge(r);
        const q = step(car, start, ge);
        if (car === 0 && q.next !== 0 && !busy) {
          busy = true;
          clocks = 0;
          done = null;
        }
        const r2 = SQ.edge(r, q, nin);
        if (busy) clocks++;
        nEdge++;
        anim = animate && !reduced() ? { t: 0 } : null;
        flash = animate && (q.INIT || q.STEP) ? 1 : 0;
        r = r2;
        car = q.next;
        start = 0;
        seq.push(car);
        if (seq.length > 40) seq.shift();
        if (busy && car === 0) {
          busy = false;
          done = { R: r.R, clocks, nin };
        }
        if (busy && clocks > 400) busy = false; // an edited microprogram may never return
      }
      function reset() {
        car = 0;
        r = { N: 0, D: 0, R: 0 };
        start = 0;
        busy = false;
        clocks = 0;
        nEdge = 0;
        done = null;
        seq = [0];
        acc = 0;
        anim = null;
        flash = 0;
      }

      /* ---------------- drawing: control unit */
      function drawControl(G, t) {
        const F = K.fit(G.mc.w, G.mc.h, MW, MH);
        const P = (x, y) => [G.mc.x + F.X(x), G.mc.y + F.Y(y)];
        const s = F.s;
        const fs = (v) => v * Math.max(0.88, Math.min(1.3, s));
        const ge = SQ.ge(r);
        const q = step(car, start, ge);
        const cols = columns(fmt);
        const right = cols[cols.length - 1].x + cols[cols.length - 1].w;
        const live = t.accent, dim = K.rgba(t.muted, 0.55);
        const wire = (pts, on, o = {}) => X.wire(g, pts.map((p) => P(p[0], p[1])), { col: on ? o.col || live : dim, w: on ? 2.4 : 1.4, arrow: o.arrow, head: 7 });
        const center = (k) => {
          const cl = cols.find((cc) => cc.key === k);
          return cl.x + cl.w / 2;
        };
        // ---- wires
        const cCond = center('COND');
        wire([[cCond, 218], [cCond, 244]], true, { arrow: true });
        const isTwo = fmt.id === 'two';
        const in1 = 220, in0 = 276; // next-address multiplexer inputs: left = taken when cond = 1
        if (isTwo) {
          wire([[center('A1'), 218], [in1, 256]], q.cv === 1, { arrow: true });
          wire([[center('A0'), 218], [in0, 256]], q.cv === 0, { arrow: true });
        } else {
          wire([[center('ADDR'), 218], [in1, 256]], q.cv === 1, { arrow: true });
          wire([[365, 132], [365, 160]], q.cv === 0, { arrow: true });
          wire([[365, 182], [365, 234], [in0, 234], [in0, 256]], q.cv === 0, { arrow: true });
        }
        wire([[178, 267], [202, 267]], true, { col: q.cv ? t.high : t.muted, arrow: true });
        const fb = [[248, 278], [248, 298], [405, 298], [405, 132]];
        wire(fb, true, { arrow: true });
        // pointer from CAR to the selected row
        const rowY = (k) => ROW0 + ROWH * k + ROWH / 2;
        wire([[350, 112], [326, 112], [326, rowY(car)], [right + 8, rowY(car)]], true, { arrow: true });
        // condition inputs (stubs)
        const condNames = isTwo ? ['0', 'Start', 'GE', '1'] : ['0', '¬Start', '¬GE', '1'];
        const condVals = isTwo ? [0, start, ge, 1] : [0, 1 - start, 1 - ge, 1];
        condNames.forEach((nm, i) => {
          const y = 246 + 14 * i;
          const on = w0().COND === i;
          wire([[106, y], [150, y]], on, { col: condVals[i] ? t.high : on ? live : undefined });
          const txt = nm === '0' || nm === '1' ? nm : nm + ' = ' + condVals[i];
          D.label(g, txt, ...P(102, y), { align: 'right', size: fs(10), bold: on, mono: true, color: on ? t.ink : t.muted });
        });
        function w0() {
          return words[car];
        }

        // ---- control memory table
        const fr = P(16, 16);
        K.panel(g, fr[0], fr[1], (right + 6 - 16) * s, (ROW0 + ROWH * 4 + 4 - 16) * s, { r: 8, fill: K.rgba(t.panel, 0.6), stroke: t.line, lw: 1.2 });
        D.label(g, 'control memory  (4 × ' + fmt.width + ' bits)', ...P(16, 7), { size: fs(10.5), bold: true, color: t.muted });
        D.label(g, 'addr', ...P(38, 40), { align: 'center', size: fs(8.5), bold: true, color: t.muted });
        const groupsDone = {};
        cols.forEach((cl) => {
          if (cl.group === 'out') {
            if (!groupsDone.out) {
              D.label(g, 'outputs', ...P(X0 + 36, 27), { align: 'center', size: fs(9.5), bold: true, color: t.muted });
              groupsDone.out = 1;
            }
            D.label(g, NICK[cl.key], ...P(cl.x + CELL / 2, 40), { align: 'center', size: fs(7.5), bold: true, color: q[cl.key] ? t.accent : t.muted });
          } else D.label(g, cl.key, ...P(cl.x + cl.w / 2, 33), { align: 'center', size: fs(10), bold: true, color: t.muted });
        });
        bitRects = [];
        for (let k = 0; k < 4; k++) {
          const y = ROW0 + ROWH * k;
          const on = k === car;
          if (on) {
            const p = P(20, y + 2);
            K.panel(g, p[0], p[1], (right + 2 - 20) * s, (ROWH - 4) * s, { r: 6, fill: K.rgba(t.accent, t.dark ? 0.22 : 0.12), stroke: t.accent, lw: 1.6 });
          }
          D.label(g, X.bin(k, 2), ...P(38, y + ROWH / 2 - 5), { align: 'center', size: fs(11), bold: on, mono: true, color: on ? t.accent : t.muted });
          D.label(g, SQ.names4[k], ...P(38, y + ROWH / 2 + 8), { align: 'center', size: fs(7.5), bold: on, color: on ? t.accent : t.muted });
          cols.forEach((cl) => {
            const b = X.bin(words[k][cl.key], cl.bits);
            const ed = words[k][cl.key] !== fmt.words[k][cl.key];
            for (let i = 0; i < cl.bits; i++) {
              const bx = cl.x + i * CELL;
              const p = P(bx + 2, y + 5);
              K.panel(g, p[0], p[1], (CELL - 4) * s, (ROWH - 10) * s, { r: 4, fill: ed ? K.rgba(t.warn, 0.18) : t.bg, stroke: ed ? t.warn : t.line, lw: 1 });
              D.label(g, b[i], ...P(bx + CELL / 2, y + ROWH / 2 + 0.5), { align: 'center', size: fs(12), bold: true, mono: true, color: b[i] === '1' ? t.high : t.muted });
              bitRects.push({ k, key: cl.key, bit: cl.bits - 1 - i, x: p[0], y: p[1], w: (CELL - 4) * s, h: (ROWH - 10) * s });
            }
          });
        }
        // ---- selected word (memory output)
        cols.forEach((cl) => {
          const b = X.bin(q.w[cl.key], cl.bits);
          const p = P(cl.x, 194);
          K.panel(g, p[0], p[1], cl.w * s, 24 * s, { r: 4, fill: K.rgba(t.accent, t.dark ? 0.16 : 0.08), stroke: t.accent, lw: 1.4 });
          for (let i = 0; i < cl.bits; i++) D.label(g, b[i], ...P(cl.x + CELL * (i + 0.5), 206.5), { align: 'center', size: fs(12), bold: true, mono: true, color: b[i] === '1' ? t.high : t.muted });
        });
        D.label(g, '→ datapath', ...P(X0 + 36, 229), { align: 'center', size: fs(9.5), bold: true, color: t.accent });
        // ---- condition-select multiplexer (inputs on the left, select from the top)
        {
          const p = P(150, 239);
          X.mux(g, p[0], p[1], 28 * s, 56 * s, { n: 4, dir: 'right', sel: q.w.COND, slope: 0.22 });
          D.label(g, 'cond = ' + q.cv, ...P(176, 307), { align: 'center', size: fs(10), bold: true, mono: true, color: q.cv ? t.high : t.muted });
        }
        // ---- next-address multiplexer
        {
          const p = P(192, 256);
          X.mux(g, p[0], p[1], 112 * s, 22 * s, { n: 2, dir: 'down', sel: q.cv ? 0 : 1, inLabels: ['1', '0'], inSize: fs(8.5), slope: 0.18 });
          D.label(g, 'next = ' + X.bin(q.next, 2), ...P(256, 313), { size: fs(10.5), bold: true, mono: true, color: t.accent });
        }
        if (!isTwo) {
          const p = P(345, 160);
          K.panel(g, p[0], p[1], 40 * s, 22 * s, { r: 5, fill: t.panel, stroke: q.cv === 0 ? live : t.ink, lw: 1.4 });
          D.label(g, '+1', ...P(365, 171.5), { align: 'center', size: fs(11), bold: true, mono: true, color: t.ink });
          D.label(g, X.bin((car + 1) & 3, 2), ...P(372, 204), { size: fs(10), mono: true, color: q.cv === 0 ? t.accent : t.muted });
        }
        // ---- CAR
        {
          const p = P(350, 92);
          X.reg(g, p[0], p[1], 70 * s, 40 * s, { name: 'CAR', val: null, flash: anim ? 1 - anim.t : 0, nameSize: fs(11) });
          D.label(g, X.bin(car, 2), ...P(388, 112.5), { align: 'center', size: fs(18), bold: true, mono: true, color: t.ink });
          // clock wedge
          const a = P(350, 120), b = P(357, 125), cc = P(350, 130);
          X.wire(g, [a, b, cc], { col: t.ink, w: 1.3 });
        }
        if (anim) {
          const pts = fb.map((p) => P(p[0], p[1]));
          const pp = D.pointAt(pts, X.ease(anim.t) * D.pathLength(pts));
          X.token(g, pp[0], pp[1], X.bin(seq[seq.length - 1], 2), t.accent, { size: fs(10.5), glow: 10 });
        }
        // ---- CAR sequence
        const sq = 'CAR: ' + seq.slice(-14).map((v) => X.bin(v, 2)).join(' ');
        D.label(g, sq, ...P(16, 322), { size: X.fitSize(g, sq, 300 * s, fs(10.5), { mono: true }), mono: true, color: t.muted });
      }

      /* ---------------- drawing: datapath and hardwired comparison */
      function drawDatapath(G, t) {
        const B = G.dp;
        const ge = SQ.ge(r);
        const q = step(car, start, ge);
        const hw = SQ.hw(car, start, ge);
        const nar = G.nar;
        D.label(g, 'datapath', B.x, B.y + 6, { size: 12, bold: true, color: t.ink });
        const rw = nar ? Math.min(100, (B.w - 20) / 3) : Math.min(120, B.w - 10);
        ['N', 'D', 'R'].forEach((k, i) => {
          const x = nar ? B.x + i * (rw + 10) : B.x;
          const y = nar ? B.y + 20 : B.y + 22 + i * 48;
          X.reg(g, x, y, rw, 40, { name: k, nameSide: 'inside', val: r[k], flash, active: !!(q.INIT || q.STEP), size: 16, binSize: 9.5 });
        });
        const sx = nar ? B.x : B.x + rw + 18;
        let sy = nar ? B.y + 78 : B.y + 32;
        const lamp = (x, y, nm, v, col) => X.sig(g, x, y, nm, v, { size: 11.5, col });
        if (nar) {
          lamp(sx + 6, sy, 'Start', start, t.warn);
          lamp(sx + 6, sy + 20, 'GE', ge, t.high);
          lamp(sx + 112, sy, 'READY', q.READY, t.good);
          lamp(sx + 112, sy + 20, 'INIT', q.INIT, t.accent);
          lamp(sx + 212, sy + 20, 'STEP', q.STEP, t.accent);
          sy += 44;
        } else {
          D.label(g, 'status in', sx, sy - 12, { size: 10, color: t.muted });
          lamp(sx + 6, sy + 4, 'Start', start, t.warn);
          lamp(sx + 6, sy + 24, 'GE', ge, t.high);
          D.label(g, 'control out', sx, sy + 50, { size: 10, color: t.muted });
          lamp(sx + 6, sy + 66, 'READY', q.READY, t.good);
          lamp(sx + 6, sy + 86, 'INIT', q.INIT, t.accent);
          lamp(sx + 6, sy + 106, 'STEP', q.STEP, t.accent);
          sy = B.y + 22 + 3 * 48 + 8;
        }
        // hardwired comparison
        const same = hw.next === q.next && hw.READY === q.READY && hw.INIT === q.INIT && hw.STEP === q.STEP;
        const bw = B.w;
        const bh = nar ? 0 : 92;
        if (!nar) {
          K.panel(g, B.x - 4, sy, bw + 4, bh, { r: 8, fill: same ? K.rgba(t.good, t.dark ? 0.12 : 0.06) : K.rgba(t.bad, t.dark ? 0.16 : 0.08), stroke: same ? t.good : t.bad, lw: 1.3 });
          D.label(g, 'Hardwired controller, same chart', B.x + 4, sy + 14, { size: 11, bold: true, color: t.ink });
          const l1 = 'D₁ = Q₀ + Q₁·GE = ' + hw.d1;
          const l2 = 'D₀ = Q̄₀·(Q̄₁·Start + Q₁·GE) = ' + hw.d0;
          D.label(g, l1, B.x + 4, sy + 34, { size: X.fitSize(g, l1, bw - 10, 11.5, { mono: true }), mono: true, color: t.ink });
          D.label(g, l2, B.x + 4, sy + 52, { size: X.fitSize(g, l2, bw - 10, 11.5, { mono: true }), mono: true, color: t.ink });
          const v = 'next ' + X.bin(hw.next, 2) + (same ? '  ✓ agrees with the microprogram' : '  ✗ the microprogram says ' + X.bin(q.next, 2));
          D.label(g, v, B.x + 4, sy + 74, { size: X.fitSize(g, v, bw - 10, 11.5, { bold: true }), bold: true, color: same ? t.good : t.bad });
        } else {
          const v = 'hardwired next ' + X.bin(hw.next, 2) + (same ? ' ✓ same' : ' ✗ differs');
          D.label(g, v, B.x, sy + 6, { size: 11.5, bold: true, color: same ? t.good : t.bad });
        }
        return same;
      }

      function narrate(same) {
        const ge = SQ.ge(r);
        const q = step(car, start, ge);
        const nm = SQ.names4[car];
        const isTwo = fmt.id === 'two';
        let md = '**CAR = ' + X.bin(car, 2) + '** (' + nm + ') selects the word **' + SQ.wordBits(fmt, q.w) + '**. ';
        const outs = ['READY', 'INIT', 'STEP'].filter((k) => q[k]);
        md += outs.length ? 'It drives ' + outs.join(' and ') + ' = 1. ' : 'All its control outputs are 0. ';
        const cn = (isTwo ? ['0', 'Start', 'GE', '1'] : ['0', 'not Start', 'not GE', '1'])[q.w.COND];
        md += 'COND = ' + X.bin(q.w.COND, 2) + ' selects ' + (cn === '0' || cn === '1' ? 'the constant ' + cn : cn + ' = ' + q.cv) + ', so the next address is ';
        md += isTwo ? (q.cv ? 'A1 = ' : 'A0 = ') + X.bin(q.next, 2) + '. ' : (q.cv ? 'ADDR = ' : 'CAR + 1 = ') + X.bin(q.next, 2) + '. ';
        if (done && car === 0) {
          // An edited microprogram can stop with a wrong answer: say so instead of calling it the square root.
          const root = SQ.isqrt(done.nin);
          md += done.R === root ? '**Done:** R = ' + done.R + ' = ⌊√' + done.nin + '⌋ after ' + done.clocks + ' clocks. ' : '**Stopped with a wrong result:** R = ' + done.R + ' after ' + done.clocks + ' clocks, but ⌊√' + done.nin + '⌋ = ' + root + '. ';
        }
        else if (car === 0 && !start) md += 'Press **Start**. ';
        if (!same) md += 'The edited microprogram no longer matches the hardwired controller.';
        say(md);
        roCar.set(X.bin(car, 2) + ' ' + nm);
        roW.set(SQ.wordBits(fmt, q.w));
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
        drawControl(G, t);
        const same = drawDatapath(G, t);
        narrate(same);
      }

      const loop = ctx.loop((dt) => {
        acc += dt * RATE;
        if (acc >= 1) {
          acc = 0;
          if (car === 0 && !start && !busy) loop.pause();
          else {
            edge(true);
            ctx.emit(api.state());
          }
        }
        draw(dt);
      }, { autoplay: false });
      ctx.playbar(loop, { reset: () => { reset(); loop.redraw(); ctx.emit(api.state()); }, stepDt: 0.3 / RATE });

      const gIn = ctx.group('Input');
      const slN = ctx.slider({ label: 'Nin', min: 0, max: 255, step: 1, value: nin, group: gIn, onInput: (v) => { nin = v; changed(); } });
      ctx.button('Start', () => { start = 1; acc = 0.55; changed(); loop.play(); }, 'primary', null, gIn);
      ctx.button('Clock ↑', () => { edge(true); acc = 0; changed(); loop.play(); }, '', null, gIn);
      const gF = ctx.group('Microinstruction format');
      const segF = ctx.segmented({ label: 'Format', options: [['two', 'two-address (9 bits)'], ['inc', 'increment-or-branch (7 bits)']], value: fmt.id, group: gF, onChange: (v) => setFormat(v) });
      ctx.button('Restore microprogram', () => { words = fmt.words.map((w) => Object.assign({}, w)); changed(); }, '', null, gF);
      const roCar = ctx.readout('CAR');
      const roW = ctx.readout('Microinstruction');

      function setFormat(id) {
        fmt = SQ.formats[id === 'inc' ? 'inc' : 'two'];
        words = fmt.words.map((w) => Object.assign({}, w));
        segF.set(fmt.id);
        reset();
        changed();
      }
      function changed() {
        loop.redraw();
        ctx.emit(api.state());
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = bitRects.find((q) => p.x >= q.x - 1 && p.x <= q.x + q.w + 1 && p.y >= q.y - 1 && p.y <= q.y + q.h + 1);
        if (!hit) return;
        words[hit.k][hit.key] ^= 1 << hit.bit;
        changed();
      });

      const api = {
        state() {
          const ge = SQ.ge(r);
          const q = step(car, start, ge);
          const hw = SQ.hw(car, start, ge);
          return {
            format: fmt.id, width: fmt.width, memBits: 4 * fmt.width, car, carBits: X.bin(car, 2), stateName: SQ.names4[car],
            word: SQ.wordBits(fmt, q.w).replace(/ /g, ''), cond: q.cv, next: q.next, hwNext: hw.next, same: hw.next === q.next && hw.INIT === q.INIT && hw.STEP === q.STEP && hw.READY === q.READY,
            ready: q.READY, init: q.INIT, step: q.STEP, N: r.N, D: r.D, R: r.R, GE: ge, start, busy, done: !!done, result: done ? done.R : null,
            clocks, edges: nEdge, nin, seq: seq.map((v) => X.bin(v, 2)).join(' '), edited: edited(),
          };
        },
        set(p) {
          p = p || {};
          if (p.format && p.format !== fmt.id) setFormat(p.format);
          if (p.reset) reset();
          if (p.restore) words = fmt.words.map((w) => Object.assign({}, w));
          if (p.nin != null) {
            nin = X.u8(Number(p.nin));
            slN.set(nin);
          }
          if (p.poke) {
            const pk = p.poke;
            const fd = fmt.fields.find(([k]) => k === pk.field);
            if (fd && words[pk.addr & 3]) words[pk.addr & 3][fd[0]] = Number(pk.value) & ((1 << fd[1]) - 1);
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
