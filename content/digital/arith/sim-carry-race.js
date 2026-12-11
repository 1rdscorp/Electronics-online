/* Digital → fast adders: carry-race — a ripple-carry adder and a carry-lookahead adder side by side.
 * Both are simulated gate by gate with a delay of one unit (τ) per gate, from the settled state of the
 * previous inputs, so the learner sees the carry crawl through one adder and arrive at once in the other. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const A = EL.arithKit;
  const sub = A.sub;

  EL.sim('carry-race', {
    title: 'Carry race: ripple-carry vs carry-lookahead',
    kind: 'animation',
    category: 'digital',
    subcategory: 'combinational',
    description: 'Two adders get the same new inputs at t = 0. In the ripple-carry adder the carry crawls from stage to stage; in the carry-lookahead adder every carry arrives after a few gate delays. A gate-delay counter times both.',
    howto:
      '* Every gate takes one gate delay **τ**. At $t = 0$ the inputs change; both adders start from the settled result of the previous inputs.\n' +
      '* **Worst case** adds $(2^n - 1) + 1$ after $0 + 0$: a carry is born in bit 0 and must reach the top. **No carries** picks inputs that create no carry at all.\n' +
      '* Click a bit of A or B (or focus the drawing and use the arrow keys and Space) to change it and start a new race.\n' +
      '* A glowing stage is still working; a sum bit with an amber frame is not final yet. The bars at the bottom show when each adder has settled.\n' +
      '* *Lookahead* chooses how the 4-bit lookahead groups are joined: the carry can ripple from group to group, or a second level of lookahead (a tree) computes the group carries.',
    defaults: { n: 8, mode: 'tree' },
    create(root, params, ctx) {
      A.css();
      const RATE = 2.4; // gate delays per second at 1× speed
      let n = [4, 8, 16].includes(Number(params.n)) ? Number(params.n) : 8;
      let mode = params.mode === 'block' ? 'block' : 'tree';
      let a = 2 ** n - 1, b = 1, a0 = 0, b0 = 0;
      let worst = true;
      let tau = 0;
      let NR, NC, RR, RC, critR, critC;
      let curRow = 0, curBit = n - 1, kbd = false;
      let lastDone = '';
      const say = K.narrator(ctx);

      function build() {
        NR = A.adders.ripple(n);
        NC = A.adders.cla(n, mode);
        critR = NR.critical();
        critC = NC.critical();
      }
      function race(newA, newB, fromA, fromB) {
        a0 = fromA;
        b0 = fromB;
        a = newA;
        b = newB;
        worst = a0 === 0 && b0 === 0 && a === 2 ** n - 1 && b === 1;
        RR = NR.run(A.addIn(a0, b0, n), A.addIn(a, b, n));
        RC = NC.run(A.addIn(a0, b0, n), A.addIn(a, b, n));
        tau = 0;
        lastDone = '';
      }
      build();
      race(a, b, 0, 0);

      /* ---------------- layout */
      const narrow = (w) => w < 640;
      function geo(W) {
        const nar = narrow(W);
        const left = nar ? 30 : 112, right = nar ? 34 : 70;
        const pc = Math.min(66, (W - left - right) / n);
        const x0 = left + (W - left - right - pc * n) / 2;
        const ch = Math.max(16, Math.min(26, pc * 0.78));
        const levels = NC.levels;
        const y = {};
        y.A = 26;
        y.B = y.A + ch + 8;
        y.rTitle = y.B + ch + 30;
        y.rBox = y.rTitle + 18;
        const bh = nar ? 26 : 34;
        y.rSum = y.rBox + bh + 14;
        y.cTitle = y.rSum + ch + 30;
        const barH = nar ? 18 : 22;
        y.root = y.cTitle + 18;
        y.grp = levels > 1 ? y.root + barH + 16 : y.root;
        y.cBox = y.grp + barH + 22;
        y.cSum = y.cBox + bh + 14;
        y.time = y.cSum + ch + 26;
        const H = y.time + 86;
        const colX = (i) => x0 + (n - 1 - i) * pc; // left edge of the column of bit i
        return { nar, left, right, pc, x0, ch, bh, barH, y, H, colX };
      }
      const heightFor = (w) => geo(w).H;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      c.cv.tabIndex = 0;
      c.cv.setAttribute('role', 'application');
      c.cv.setAttribute('aria-label', 'Two adders. Use the left and right arrow keys to pick a bit, up and down to switch between A and B, and Space to flip the bit.');
      let G = geo(c.W);
      let rectsA = [], rectsB = [];

      /* ---------------- drawing */
      const lc = (v) => K.lc(v);
      function unitBusy(R, N, tag, t) {
        let best = -1;
        N.unit(tag).forEach((nm) => (best = Math.max(best, R.busy(nm, t))));
        return best;
      }
      function wireFront(pts, v0, v1, f, width) {
        // the new level v1 has travelled a fraction f along the wire
        if (f < 0) {
          K.wire(g, pts, v0, { width });
          return;
        }
        const L = D.pathLength(pts);
        const d = L * Math.min(1, f);
        K.wire(g, K.sub(pts, d, L), v0, { width });
        K.wire(g, K.sub(pts, 0, d), v1, { width });
        const p = D.pointAt(pts, d);
        const t = ctx.theme();
        g.save();
        g.shadowColor = lc(v1);
        g.shadowBlur = 10;
        g.fillStyle = lc(v1);
        g.beginPath();
        g.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
        g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = t.simBg;
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
      }
      function sigWire(R, name, pts, width) {
        const k = Math.floor(tau);
        const v0 = R.at(name, k), f = R.busy(name, tau);
        wireFront(pts, v0, f >= 0 ? R.at(name, k + 1) : v0, f, width);
      }
      function box(x, y, w, h, busy, label, t, o = {}) {
        g.save();
        if (busy >= 0) {
          g.shadowColor = t.glow;
          g.shadowBlur = 12;
        }
        K.panel(g, x, y, w, h, { fill: busy >= 0 ? K.rgba(t.glow, 0.3 + 0.3 * Math.sin(busy * Math.PI)) : o.fill || t.panel, stroke: o.stroke || t.ink, lw: o.lw || 1.6, r: o.r || 6 });
        g.restore();
        if (label) D.label(g, label, x + w / 2, y + h / 2 + 0.5, { align: 'center', size: o.size || 12, bold: true, color: o.color || t.ink });
      }
      function sumCell(R, i, x, y, w, h, t) {
        const v = R.at('s' + i, tau);
        const final = tau >= R.last('s' + i);
        g.save();
        D.roundRect(g, x, y, w, h, 5);
        g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.24 : 0.14) : t.bg;
        g.fill();
        g.strokeStyle = final ? (v ? t.high : t.line) : t.warn;
        g.lineWidth = final ? 1.4 : 2.4;
        if (!final) g.setLineDash([4, 3]);
        g.stroke();
        g.restore();
        D.label(g, String(v), x + w / 2, y + h / 2 + 0.5, { align: 'center', size: Math.min(15, h * 0.58), bold: true, mono: true, color: v ? t.high : t.muted });
      }
      function status(R, crit, x, y, t, align) {
        const T = R.T;
        const done = tau >= T;
        const txt = done ? (T === 0 ? 'nothing to do' : 'settled after ' + T + ' τ') : 'settling…';
        return A.pill(g, txt, x, y, done ? t.good : t.warn, { align: align || 'right', size: G.nar ? 10.5 : 11.5 });
      }

      function draw() {
        const t = ctx.theme();
        G = geo(c.W);
        c.clear();
        const { pc, ch, bh, y, nar, colX } = G;
        const cw = Math.max(14, pc - (nar ? 3 : 8));
        // ---------- inputs
        const lbl = (txt, yy) => D.label(g, txt, nar ? 4 : 14, yy, { size: nar ? 12 : 13, bold: true, color: t.ink });
        const valTxt = (v) => (nar ? '' : ' = ' + v);
        lbl('A' + valTxt(a), y.A + ch / 2);
        lbl('B' + valTxt(b), y.B + ch / 2);
        rectsA = [];
        rectsB = [];
        for (let i = n - 1; i >= 0; i--) {
          const x = colX(i) + (pc - cw) / 2;
          [[a, y.A, rectsA, 0], [b, y.B, rectsB, 1]].forEach(([val, yy, arr, row]) => {
            const v = Math.floor(val / 2 ** i) % 2;
            const hi = kbd && row === curRow && i === curBit;
            g.save();
            D.roundRect(g, x, yy, cw, ch, 5);
            g.fillStyle = v ? K.rgba(t.digital, t.dark ? 0.3 : 0.16) : t.bg;
            g.fill();
            g.strokeStyle = hi ? t.accent : v ? t.digital : t.line;
            g.lineWidth = hi ? 2.6 : 1.3;
            g.stroke();
            g.restore();
            D.label(g, String(v), x + cw / 2, yy + ch / 2 + 0.5, { align: 'center', size: Math.min(14, ch * 0.58), bold: true, mono: true, color: v ? t.digital : t.muted });
            arr[i] = { x, y: yy, w: cw, h: ch };
          });
          if (!nar || i % 4 === 0 || n <= 8) D.label(g, String(i), colX(i) + pc / 2, y.A - 10, { align: 'center', size: 10, color: t.muted, mono: true });
        }
        if (!nar) D.label(g, 'bit', colX(n - 1) - 4, y.A - 10, { align: 'right', size: 10, color: t.muted });

        // ---------- ripple-carry adder
        D.label(g, nar ? 'Ripple-carry' : 'Ripple-carry adder', nar ? 4 : 14, y.rTitle, { size: nar ? 12 : 13.5, bold: true, color: t.ink });
        status(RR, critR, c.W - 8, y.rTitle, t);
        const bw = Math.max(12, pc * 0.6);
        for (let i = 0; i < n; i++) {
          const bx = colX(i) + (pc - bw) / 2;
          // carry wire from this stage (left edge) to the next stage (right edge of the box on the left)
          const yc = y.rBox + bh / 2;
          const xEnd = i === n - 1 ? (nar ? 10 : colX(n - 1) - 18) : colX(i + 1) + (pc + bw) / 2;
          sigWire(RR, 'c' + (i + 1), [[bx, yc], [xEnd, yc]], 3.2);
          // input stubs (from the A/B rows: drawn short)
          box(bx, y.rBox, bw, bh, unitBusy(RR, NR, 'fa' + i, tau), nar ? '' : pc >= 40 ? 'FA' + sub(i) : 'FA', t, { size: pc >= 40 ? 12 : 10 });
          const sx = colX(i) + (pc - cw) / 2;
          sigWire(RR, 's' + i, [[colX(i) + pc / 2, y.rBox + bh], [colX(i) + pc / 2, y.rSum]], 2);
          sumCell(RR, i, sx, y.rSum, cw, ch, t);
          if (!nar && pc >= 44 && i < n - 1) {
            const cv = RR.at('c' + (i + 1), tau);
            D.label(g, 'c' + sub(i + 1), colX(i) - (pc - bw) / 2 + 1, y.rBox - 7, { align: 'center', size: 10.5, bold: true, color: cv ? t.high : t.muted });
          }
        }
        // carry out
        {
          const cx = nar ? 10 : colX(n - 1) - 30;
          const v = RR.at('c' + n, tau);
          const fin = tau >= RR.last('c' + n);
          if (!nar) D.label(g, 'c' + sub(n), cx, y.rBox - 7, { align: 'center', size: 10.5, bold: true, color: v ? t.high : t.muted });
          D.dot(g, cx, y.rBox + bh / 2, 5, fin ? lc(v) : t.warn);
        }
        if (!nar) D.label(g, 'sum', colX(n - 1) - 8, y.rSum + ch / 2, { align: 'right', size: 11, color: t.muted });

        // ---------- carry-lookahead adder
        const title = n > 4 ? (mode === 'tree' ? 'Carry-lookahead adder: 4-bit groups + lookahead tree' : 'Carry-lookahead adder: 4-bit groups, carry ripples between groups') : 'Carry-lookahead adder (one 4-bit lookahead unit)';
        D.label(g, nar ? 'Carry-lookahead' : title, nar ? 4 : 14, y.cTitle, { size: nar ? 12 : 13.5, bold: true, color: t.ink });
        status(RC, critC, c.W - 8, y.cTitle, t);
        const nG = Math.ceil(n / 4);
        // root bar (tree mode)
        if (NC.levels > 1 && mode === 'tree') {
          const rx = colX(n - 1) + 4, rw = colX(0) + pc - 4 - rx;
          box(rx, y.root, rw, G.barH, unitBusy(RC, NC, 'root', tau), nar ? 'level 2' : 'second-level lookahead: group carries c' + sub(4) + ', c' + sub(8) + ' … from every G, P', t, { size: nar ? 10 : 11, color: t.accent, stroke: t.accent });
          for (let j = 0; j < nG; j++) {
            // group carry-in (from the root) into group j, and its carry-out
            const gx = colX(4 * j) + pc / 2 + pc * 0.18;
            if (j > 0) sigWire(RC, 'c' + 4 * j, [[colX(4 * j - 1) + pc * 0.5, y.root + G.barH], [colX(4 * j - 1) + pc * 0.5, y.grp]], 2.6);
            void gx;
          }
          // carry-out of the whole adder from the root
          const xo = colX(n - 1) - (nar ? 6 : 14);
          sigWire(RC, 'c' + n, [[colX(n - 1) + 4, y.root + G.barH / 2], [xo, y.root + G.barH / 2]], 2.6);
        }
        for (let j = 0; j < nG; j++) {
          const gx = colX(Math.min(n - 1, 4 * j + 3)) + 3, gw = colX(4 * j) + pc - 3 - gx;
          const busy = unitBusy(RC, NC, 'grp' + j, tau);
          box(gx, y.grp, gw, G.barH, busy, nar ? 'LA' : pc >= 40 ? 'lookahead group ' + j : 'LA ' + j, t, { size: nar ? 10 : 11, color: t.accent, stroke: t.accent });
          // group carry-out in block mode (ripples to the next group)
          if (mode === 'block' || NC.levels === 1) {
            const yy = y.grp + G.barH / 2;
            const xs = gx, xe = j === nG - 1 ? colX(n - 1) - (nar ? 6 : 14) : colX(4 * j + 4) + pc - 3;
            sigWire(RC, 'c' + (4 * j + 4), [[xs, yy], [xe, yy]], 3);
          }
        }
        for (let i = 0; i < n; i++) {
          const bx = colX(i) + (pc - bw) / 2;
          // carry into this column from its lookahead group
          sigWire(RC, 'c' + i, [[colX(i) + pc / 2 + bw * 0.22, y.grp + G.barH], [colX(i) + pc / 2 + bw * 0.22, y.cBox]], 2.4);
          // g, p up into the group
          sigWire(RC, 'p' + i, [[colX(i) + pc / 2 - bw * 0.22, y.cBox], [colX(i) + pc / 2 - bw * 0.22, y.grp + G.barH]], 1.6);
          box(bx, y.cBox, bw, bh, unitBusy(RC, NC, 'bit' + i, tau), nar ? '' : pc >= 40 ? 'g p ⊕' : '', t, { size: 10.5 });
          const sx = colX(i) + (pc - cw) / 2;
          sigWire(RC, 's' + i, [[colX(i) + pc / 2, y.cBox + bh], [colX(i) + pc / 2, y.cSum]], 2);
          sumCell(RC, i, sx, y.cSum, cw, ch, t);
        }
        {
          const cx = nar ? 10 : colX(n - 1) - 30;
          const v = RC.at('c' + n, tau);
          const fin = tau >= RC.last('c' + n);
          const yy = NC.levels > 1 && mode === 'tree' ? y.root + G.barH / 2 : y.grp + G.barH / 2;
          if (!nar) D.label(g, 'c' + sub(n), cx, yy - 13, { align: 'center', size: 10.5, bold: true, color: v ? t.high : t.muted });
          D.dot(g, cx, yy, 5, fin ? lc(v) : t.warn);
        }
        if (!nar) D.label(g, 'sum', colX(n - 1) - 8, y.cSum + ch / 2, { align: 'right', size: 11, color: t.muted });

        // ---------- timeline
        const Tmax = Math.max(2 * n, 8) + 2;
        const tl = { x: nar ? 64 : 112, y: y.time, w: c.W - (nar ? 64 : 112) - 16, h: 20 };
        const X = (tt) => tl.x + (Math.min(tt, Tmax) / Tmax) * tl.w;
        const rowY = [tl.y, tl.y + 26];
        [[RR, nar ? 'ripple' : 'Ripple', t.analog || t.warn], [RC, nar ? 'CLA' : 'Lookahead', t.accent]].forEach(([R, name, col], k) => {
          const yy = rowY[k];
          D.label(g, name, tl.x - 8, yy + tl.h / 2, { align: 'right', size: 11.5, bold: true, color: t.ink });
          K.panel(g, tl.x, yy, tl.w, tl.h, { r: 5, fill: t.bg });
          const end = Math.min(tau, R.T);
          if (end > 0) K.panel(g, tl.x, yy, X(end) - tl.x, tl.h, { r: 5, fill: K.rgba(col, t.dark ? 0.55 : 0.4), stroke: col });
          if (tau >= R.T) {
            D.label(g, '✓ ' + R.T + ' τ', Math.min(X(R.T) + 6, tl.x + tl.w - 40), yy + tl.h / 2, { size: 11, bold: true, color: t.good });
          }
        });
        // axis ticks
        const step = Tmax > 20 ? 4 : 2;
        for (let k = 0; k <= Tmax; k += step) {
          const xx = X(k);
          g.save();
          g.strokeStyle = t.grid;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(xx + 0.5, rowY[0] - 4);
          g.lineTo(xx + 0.5, rowY[1] + tl.h + 3);
          g.stroke();
          g.restore();
          D.label(g, String(k), xx, rowY[1] + tl.h + 12, { align: 'center', size: 10, color: t.muted, mono: true });
        }
        D.label(g, 'gate delays τ', tl.x + tl.w, rowY[1] + tl.h + 26, { align: 'right', size: 10.5, color: t.muted });
        // cursor and counter
        const xc = X(tau);
        g.save();
        g.strokeStyle = t.accent;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(xc, rowY[0] - 6);
        g.lineTo(xc, rowY[1] + tl.h + 4);
        g.stroke();
        g.restore();
        D.label(g, 't = ' + (Math.round(Math.min(tau, Tmax) * 10) / 10).toFixed(1) + ' τ', nar ? 4 : 14, rowY[1] + tl.h + 22, { size: nar ? 12 : 14, bold: true, mono: true, color: t.accent });

        // ---------- narration and readouts
        const doneR = tau >= RR.T, doneC = tau >= RC.T;
        const outR = A.sumAt(RR, n, tau), outC = A.sumAt(RC, n, tau);
        roR.set(doneR ? RR.T + ' τ' : 'settling… (' + Math.floor(tau) + ' τ)');
        roC.set(doneC ? RC.T + ' τ' : 'settling… (' + Math.floor(tau) + ' τ)');
        roS.set(a + ' + ' + b + ' = ' + (a + b));
        let md;
        if (tau === 0) md = 'At $t = 0$ the inputs change from ' + a0 + ' + ' + b0 + ' to **' + a + ' + ' + b + '**. Both adders still show the old result. Press ▶ to let the gates work.';
        else if (!doneR || !doneC) {
          md = 'At $t = ' + Math.floor(tau) + '\\,τ$ the ripple adder outputs **' + outR + '** and the lookahead adder **' + outC + '**; the correct sum is ' + (a + b) + '. ';
          md += doneC ? 'The lookahead adder is already finished. ' : 'The lookahead units are computing all carries in parallel. ';
          md += doneR ? '' : 'In the ripple adder the carry is still travelling stage by stage — until it arrives, the upper sum bits can be wrong.';
        } else md = 'Both adders show ' + (a + b) + '. The ripple adder needed **' + RR.T + ' τ**, the lookahead adder **' + RC.T + ' τ**' + (worst ? ' — this is the worst case for both (their critical paths are ' + critR + ' τ and ' + critC + ' τ).' : '. (Worst cases: ' + critR + ' τ and ' + critC + ' τ.)');
        say(md);
        const key = doneR + '/' + doneC;
        if (key !== lastDone) {
          lastDone = key;
          ctx.emit(api.state());
        }
      }

      const loop = ctx.loop((dt) => {
        const end = Math.max(RR.T, RC.T) + 1.5;
        if (tau < end) tau = Math.min(end, tau + dt * RATE);
        draw();
      });
      ctx.playbar(loop, { reset: () => (tau = 0), stepDt: 1 / RATE });

      /* ---------------- controls */
      const grp1 = ctx.group('Adder');
      const segN = ctx.segmented({ label: 'Bits n', options: [[4, '4'], [8, '8'], [16, '16']], value: n, group: grp1, onChange: (v) => setN(Number(v)) });
      const segM = ctx.segmented({
        label: 'Lookahead groups joined by',
        options: [['block', 'carry ripple'], ['tree', 'lookahead tree']],
        value: mode,
        group: grp1,
        onChange: (v) => setMode(v),
      });
      const grp2 = ctx.group('Inputs');
      ctx.button('Worst case', () => doWorst(), '', null, grp2);
      ctx.button('Random', () => doRandom(), '', null, grp2);
      ctx.button('No carries', () => doNone(), '', null, grp2);
      ctx.button('Replay', () => replay(), '', null, grp2);
      const roR = ctx.readout('Ripple-carry settles after');
      const roC = ctx.readout('Lookahead settles after');
      const roS = ctx.readout('A + B');

      function start() {
        if (EL.settings.get('motion') === 'reduced' && !loop.running) loop.redraw();
        else loop.play();
        ctx.emit(api.state());
      }
      function setN(v, quiet) {
        n = v;
        build();
        race(2 ** n - 1, 1, 0, 0);
        curBit = Math.min(curBit, n - 1);
        segN.set(n);
        if (!quiet) start();
      }
      function setMode(v, quiet) {
        mode = v === 'block' ? 'block' : 'tree';
        segM.set(mode);
        build();
        race(a, b, a0, b0);
        if (!quiet) start();
      }
      function doWorst(quiet) {
        race(2 ** n - 1, 1, 0, 0);
        if (!quiet) start();
      }
      function doRandom() {
        const r = () => Math.floor(Math.random() * 2 ** n);
        race(r(), r(), a, b);
        start();
      }
      function doNone() {
        // alternate bits: A = 0101…, B = 1010…  → no column ever makes a carry
        let x = 0;
        for (let i = 0; i < n; i += 2) x += 2 ** i;
        race(x, 2 ** n - 1 - x, a, b);
        start();
      }
      function replay() {
        tau = 0;
        lastDone = '';
        start();
      }
      function flip(row, i) {
        const na = row === 0 ? a ^ (1 << i) : a;
        const nb = row === 1 ? b ^ (1 << i) : b;
        race(na >>> 0, nb >>> 0, a, b);
        start();
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const findIdx = (arr) => arr.findIndex((r) => r && p.x >= r.x - 2 && p.x <= r.x + r.w + 2 && p.y >= r.y - 3 && p.y <= r.y + r.h + 3);
        let i = findIdx(rectsA);
        if (i >= 0) return flip(0, i);
        i = findIdx(rectsB);
        if (i >= 0) return flip(1, i);
      });
      c.cv.addEventListener('focus', () => {
        kbd = true;
        loop.redraw();
      });
      c.cv.addEventListener('blur', () => {
        kbd = false;
        loop.redraw();
      });
      c.cv.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') curBit = Math.min(n - 1, curBit + 1);
        else if (e.key === 'ArrowRight') curBit = Math.max(0, curBit - 1);
        else if (e.key === 'ArrowUp') curRow = 0;
        else if (e.key === 'ArrowDown') curRow = 1;
        else if (e.key === ' ' || e.key === 'Enter') flip(curRow, curBit);
        else return;
        e.preventDefault();
        loop.redraw();
      });

      const api = {
        state: () => ({
          n, mode, A: a, B: b, t: Math.round(tau * 100) / 100,
          rippleT: RR.T, claT: RC.T, rippleCrit: critR, claCrit: critC,
          rippleDone: tau >= RR.T, claDone: tau >= RC.T, done: tau >= Math.max(RR.T, RC.T),
          worst, sum: a + b,
        }),
        set(p) {
          if (p.n != null && [4, 8, 16].includes(Number(p.n)) && Number(p.n) !== n) setN(Number(p.n), true);
          if (p.mode != null && p.mode !== mode) setMode(p.mode, true);
          if (p.A != null || p.B != null) race(p.A != null ? Number(p.A) : a, p.B != null ? Number(p.B) : b, a, b);
          if (p.worst) doWorst(true);
          if (p.t === 'end') tau = Math.max(RR.T, RC.T) + 1.5;
          else if (p.t != null) tau = Number(p.t);
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      return api;
    },
  });
})();
