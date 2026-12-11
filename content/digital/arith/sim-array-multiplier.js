/* Digital → multipliers: array-multiplier — a 4 × 4 array multiplier settling gate by gate.
 * 16 AND gates form the partial products; three rows of four full adders add them up. Every gate takes
 * one gate delay τ, so the learner sees the partial products appear, the carries run along each row and
 * the product bits settle from right to left. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const A = EL.arithKit;
  const sub = A.sub;
  const NB = 4;

  EL.sim('array-multiplier', {
    title: '4 × 4 array multiplier',
    kind: 'animation',
    category: 'digital',
    subcategory: 'combinational',
    description: 'Sixteen AND gates make the partial products of two 4-bit numbers and three rows of full adders add them. Change an input and watch the products appear, the carries run along each row and the product settle.',
    howto:
      '* Each **AND cell** is $a_i \\cdot b_j$: row $j$ is the multiplicand A if $b_j = 1$, or zero — shifted $j$ places to the left, exactly as in long multiplication.\n' +
      '* Each row of **full adders** (FA) adds the next partial product to the running sum from the row above. Sums go down, carries go left; the rightmost sum of every row is already a finished product bit.\n' +
      '* Every gate takes one gate delay τ. A glowing adder is still working; product bits with an amber frame are not final yet.\n' +
      '* **Slowest change** applies the input change that exercises the longest path through this array.',
    defaults: { A: 13, B: 9 },
    create(root, params, ctx) {
      A.css();
      const RATE = 2.4;
      const N = A.arrayMultiplier(NB);
      const crit = N.critical();
      let a = Number(params.A) & 15, b = Number(params.B) & 15, a0 = 3, b0 = 3;
      let R, tau = 0, lastDone = null;
      const say = K.narrator(ctx);
      function race(na, nb, fa, fb) {
        a0 = fa;
        b0 = fb;
        a = na;
        b = nb;
        R = N.run(A.mulIn(a0, b0, NB), A.mulIn(a, b, NB));
        tau = 0;
        lastDone = null;
      }
      race(a, b, a0, b0);

      /* ---------------- geometry (design units, scaled to fit) */
      const geo = (nar) => {
        const G = nar
          ? { nar, pitch: 42, left: 20, right: 44, cell: 30, fa: 34, faH: 30, pp: 22, fs: 12 }
          : { nar, pitch: 78, left: 76, right: 92, cell: 40, fa: 52, faH: 38, pp: 26, fs: 13 };
        G.DW = G.left + 8 * G.pitch + G.right;
        G.colL = (k) => G.left + (7 - k) * G.pitch; // left edge of the column of weight k
        G.cx = (k) => G.colL(k) + G.pitch / 2;
        const y = {};
        y.idx = 12;
        y.A = 26;
        y.pp = [];
        y.fa = [];
        y.pp[0] = y.A + G.cell + 26;
        for (let j = 1; j < NB; j++) {
          y.pp[j] = (j === 1 ? y.pp[0] : y.fa[j - 1]) + (j === 1 ? G.pp + 22 : G.faH + 20);
          y.fa[j] = y.pp[j] + G.pp + 14;
        }
        y.prod = y.fa[NB - 1] + G.faH + 34;
        y.time = y.prod + G.cell + 42;
        G.y = y;
        G.DH = y.time + 52;
        return G;
      };
      const narrow = (w) => w < 600;
      const heightFor = (w) => {
        const G = geo(narrow(w));
        const s = Math.min(1.2, (w - 8) / G.DW);
        return G.DH * s + 4;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null;

      /* ---------------- drawing helpers (design units) */
      function bitCell(x, y, w, h, v, o, t) {
        const col = o.color || t.digital;
        const fin = o.final !== false;
        g.save();
        D.roundRect(g, x, y, w, h, 5);
        g.fillStyle = v ? K.rgba(col, t.dark ? 0.28 : 0.15) : t.bg;
        g.fill();
        g.strokeStyle = !fin ? t.warn : v ? col : t.line;
        g.lineWidth = !fin ? 2.4 : 1.3;
        if (!fin) g.setLineDash([4, 3]);
        g.stroke();
        g.restore();
        D.label(g, String(v), x + w / 2, y + h / 2 + 0.5, { align: 'center', size: o.size || 14, bold: true, mono: true, color: v ? col : t.muted });
      }
      function sigWire(name, pts, width) {
        const k = Math.floor(tau);
        const v0 = R.at(name, k), f = R.busy(name, tau);
        if (f < 0) return K.wire(g, pts, v0, { width });
        const v1 = R.at(name, k + 1);
        const Ln = D.pathLength(pts), d = Ln * f;
        K.wire(g, K.sub(pts, d, Ln), v0, { width });
        K.wire(g, K.sub(pts, 0, d), v1, { width });
        const p = D.pointAt(pts, d);
        g.save();
        g.fillStyle = K.lc(v1);
        g.shadowColor = K.lc(v1);
        g.shadowBlur = 8;
        g.beginPath();
        g.arc(p[0], p[1], 4, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      const cellBusy = (id) => Math.max(...['g', 'p', 't', 'c', 's'].map((x) => R.busy(id + x, tau)));

      function draw() {
        const t = ctx.theme();
        c.clear();
        const G = geo(narrow(c.W));
        const s = Math.min(1.2, (c.W - 8) / G.DW);
        const ox = (c.W - G.DW * s) / 2;
        L = { G, s, ox };
        g.save();
        g.translate(ox, 2);
        g.scale(s, s);
        const { y, pitch, cell } = G;
        const nar = G.nar;
        // weights
        for (let k = 0; k < 8; k++) D.label(g, '2' + A.sup(k), G.cx(k), y.idx, { align: 'center', size: 10.5, color: t.muted, mono: true });
        // multiplicand
        D.label(g, nar ? 'A' : 'A = ' + a, nar ? G.colL(3) - 6 : G.colL(3) - 10, y.A + cell / 2, { align: 'right', size: G.fs, bold: true });
        for (let i = 0; i < NB; i++) bitCell(G.cx(i) - cell / 2, y.A, cell, cell, (a >> i) & 1, {}, t);
        // partial-product rows and adder rows
        const ppw = G.pp + 6;
        const xIn = (k) => G.cx(k) - G.fa * 0.25; // running-sum input of a FA (left quarter)
        const yIn = (k) => G.cx(k) + G.fa * 0.25; // partial-product input (right quarter)
        for (let j = 0; j < NB; j++) {
          const yp = y.pp[j];
          // b_j on the right
          const bx = G.colL(0) + pitch + 8;
          bitCell(bx, yp - (cell - G.pp) / 2, cell, cell, (b >> j) & 1, { color: t.accent }, t);
          if (!nar) D.label(g, 'b' + sub(j), bx + cell + 5, yp + G.pp / 2, { size: 11, bold: true, color: t.muted });
          else if (j === 0) D.label(g, 'B', bx + cell / 2, y.A + cell / 2, { align: 'center', size: G.fs, bold: true });
          for (let i = 0; i < NB; i++) {
            const k = i + j;
            const nm = 'pp' + i + '_' + j;
            const px = (j === 0 ? G.cx(k) : yIn(k)) - ppw / 2;
            // multiplicand bit down / multiplier bit across (thin guide)
            const v = R.at(nm, tau);
            const busy = R.busy(nm, tau);
            g.save();
            if (busy >= 0) {
              g.shadowColor = t.glow;
              g.shadowBlur = 10;
            }
            D.roundRect(g, px, yp, ppw, G.pp, 6);
            g.fillStyle = busy >= 0 ? K.rgba(t.glow, 0.45) : v ? K.rgba(t.high, t.dark ? 0.24 : 0.13) : t.panel;
            g.fill();
            g.strokeStyle = v ? t.high : t.line;
            g.lineWidth = 1.3;
            g.stroke();
            g.restore();
            D.label(g, String(v), px + ppw / 2, yp + G.pp / 2 + 0.5, { align: 'center', size: 12, bold: true, mono: true, color: v ? t.high : t.muted });
            if (!nar && j === 0) D.label(g, 'a' + sub(i) + 'b' + sub(j), px + ppw / 2, yp - 7, { align: 'center', size: 9.5, color: t.muted });
            if (j > 0) sigWire(nm, [[px + ppw / 2, yp + G.pp], [px + ppw / 2, y.fa[j]]], 2);
          }
          if (!nar) D.label(g, j === 0 ? 'A·b' + sub(0) : '+ A·b' + sub(j), G.colL(j + 3) - 8, yp + G.pp / 2, { align: 'right', size: 11, bold: true, color: t.muted });
        }
        // running sums: PP0 → row 1
        for (let k = 1; k < NB; k++) sigWire('pp' + k + '_0', [[G.cx(k), y.pp[0] + G.pp], [G.cx(k), y.pp[1] - 4], [xIn(k), y.pp[1] - 4], [xIn(k), y.fa[1]]], 2);
        // adder cells
        N.cells.forEach((C) => {
          const { j, k, id } = C;
          const x = G.cx(k) - G.fa / 2, yy = y.fa[j];
          // carry to the left
          const cName = id + 'c';
          if (k < j + NB - 1) sigWire(cName, [[x, yy + G.faH / 2], [G.cx(k + 1) + G.fa / 2, yy + G.faH / 2]], 2.6);
          else if (j < NB - 1) {
            // row carry-out goes into the next row at weight j+NB
            sigWire(cName, [[x, yy + G.faH / 2], [G.cx(k + 1), yy + G.faH / 2], [G.cx(k + 1), y.pp[j + 1] - 4], [xIn(k + 1), y.pp[j + 1] - 4], [xIn(k + 1), y.fa[j + 1]]], 2.6);
          } else sigWire(cName, [[x, yy + G.faH / 2], [G.cx(k + 1), yy + G.faH / 2], [G.cx(k + 1), y.prod]], 2.6);
          // sum down
          const sName = id + 's';
          if (k === j) sigWire(sName, [[G.cx(k), yy + G.faH], [G.cx(k), y.prod]], 2.2);
          else if (j < NB - 1) sigWire(sName, [[G.cx(k), yy + G.faH], [G.cx(k), y.pp[j + 1] - 4], [xIn(k), y.pp[j + 1] - 4], [xIn(k), y.fa[j + 1]]], 2.2);
          else sigWire(sName, [[G.cx(k), yy + G.faH], [G.cx(k), y.prod]], 2.2);
          // the box
          const busy = cellBusy(id);
          g.save();
          if (busy >= 0) {
            g.shadowColor = t.glow;
            g.shadowBlur = 12;
          }
          K.panel(g, x, yy, G.fa, G.faH, { fill: busy >= 0 ? K.rgba(t.glow, 0.3 + 0.3 * Math.sin(busy * Math.PI)) : t.panel, stroke: t.ink, lw: 1.6, r: 6 });
          g.restore();
          D.label(g, 'FA', x + G.fa / 2, yy + G.faH / 2 + 0.5, { align: 'center', size: nar ? 10.5 : 12, bold: true });
        });
        // the constant 0 into row 1 at weight 4
        D.label(g, '0', xIn(NB), y.fa[1] - 8, { align: 'center', size: 11, bold: true, color: t.muted, mono: true });
        // product bits
        D.label(g, nar ? 'P' : 'P', G.colL(7) - 8, y.prod + cell / 2, { align: 'right', size: G.fs, bold: true });
        for (let k = 0; k < 2 * NB; k++) {
          const nm = N.outs[k];
          const v = R.at(nm, tau);
          bitCell(G.cx(k) - cell / 2, y.prod, cell, cell, v, { color: t.good, final: tau >= R.last(nm) }, t);
          D.label(g, 'p' + sub(k), G.cx(k), y.prod + cell + 10, { align: 'center', size: 10, color: t.muted });
        }
        // the p0 wire: straight from the AND cell
        sigWire('pp0_0', [[G.cx(0), y.pp[0] + G.pp], [G.cx(0), y.prod]], 2.2);
        bitCell(G.cx(0) - cell / 2, y.prod, cell, cell, R.at('pp0_0', tau), { color: t.good, final: tau >= R.last('pp0_0') }, t);
        // timeline
        const Tmax = crit + 3;
        const tl = { x: nar ? 50 : 76, y: y.time, w: G.DW - (nar ? 50 : 76) - 16, h: 18 };
        const X = (tt) => tl.x + (Math.min(tt, Tmax) / Tmax) * tl.w;
        D.label(g, nar ? 'settle' : 'settling', tl.x - 8, tl.y + tl.h / 2, { align: 'right', size: 11, bold: true });
        K.panel(g, tl.x, tl.y, tl.w, tl.h, { r: 5, fill: t.bg });
        const end = Math.min(tau, R.T);
        if (end > 0) K.panel(g, tl.x, tl.y, X(end) - tl.x, tl.h, { r: 5, fill: K.rgba(t.accent, t.dark ? 0.5 : 0.35), stroke: t.accent });
        // critical-path mark
        g.save();
        g.strokeStyle = t.bad;
        g.setLineDash([4, 3]);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(X(crit), tl.y - 5);
        g.lineTo(X(crit), tl.y + tl.h + 5);
        g.stroke();
        g.restore();
        D.label(g, 'worst ' + crit + ' τ', X(crit), tl.y - 10, { align: 'center', size: 10, color: t.bad, bold: true });
        for (let k = 0; k <= Tmax; k += 2) D.label(g, String(k), X(k), tl.y + tl.h + 11, { align: 'center', size: 9.5, color: t.muted, mono: true });
        g.save();
        g.strokeStyle = t.accent;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(X(tau), tl.y - 4);
        g.lineTo(X(tau), tl.y + tl.h + 4);
        g.stroke();
        g.restore();
        D.label(g, 't = ' + Math.min(tau, Tmax).toFixed(1) + ' τ' + (tau >= R.T ? '   ✓ settled after ' + R.T + ' τ' : ''), tl.x, tl.y + tl.h + 28, { size: 12, bold: true, mono: true, color: tau >= R.T ? t.good : t.accent });
        g.restore();

        // narration
        const P = A.productAt(N, R, tau);
        const done = tau >= R.T;
        ro.set(a + ' × ' + b + ' = ' + a * b);
        roT.set(done ? R.T + ' τ' : 'settling… (' + Math.floor(tau) + ' τ)');
        let md;
        if (tau === 0) md = 'At $t = 0$ the inputs change from ' + a0 + ' × ' + b0 + ' to **' + a + ' × ' + b + '**; the product bits still show ' + a0 * b0 + '. Press ▶.';
        else if (tau < 1.001) md = 'First the 16 AND gates work in parallel: row $j$ becomes a copy of A if $b_j = 1$, or all zeros.';
        else if (!done) md = 'At $t = ' + Math.floor(tau) + '\\,τ$ the outputs read **' + P + '** (correct: ' + a * b + '). Each adder row waits for the sums from the row above and for the carries along its own row, so the left part of the product settles last.';
        else md = 'Settled: P = `' + A.nib(A.bin(a * b, 8)) + '` = **' + a * b + '** after ' + R.T + ' τ. The slowest possible change takes ' + crit + ' τ — for an $n \\times n$ array of this kind about $6n$ gate delays.';
        say(md);
        if (done !== lastDone) {
          lastDone = done;
          ctx.emit(api.state());
        }
      }

      const loop = ctx.loop((dt) => {
        const end = R.T + 1.5;
        if (tau < end) tau = Math.min(end, tau + dt * RATE);
        draw();
      });
      ctx.playbar(loop, { reset: () => (tau = 0), stepDt: 1 / RATE });
      const gi = ctx.group('Inputs');
      const slA = ctx.slider({ label: 'Multiplicand A', min: 0, max: 15, step: 1, value: a, group: gi, fmt: (v) => v + ' = ' + A.bin(v, 4), onInput: (v) => (race(v, b, a, b), go()) });
      const slB = ctx.slider({ label: 'Multiplier B', min: 0, max: 15, step: 1, value: b, group: gi, fmt: (v) => v + ' = ' + A.bin(v, 4), onInput: (v) => (race(a, v, a, b), go()) });
      const gb = ctx.group('Try');
      ctx.button('Slowest change', () => {
        race(13, 9, 3, 3);
        slA.set(13);
        slB.set(9);
        go();
      }, '', null, gb);
      ctx.button('15 × 15', () => {
        race(15, 15, a, b);
        slA.set(15);
        slB.set(15);
        go();
      }, '', null, gb);
      ctx.button('Replay', () => {
        tau = 0;
        lastDone = null;
        go();
      }, '', null, gb);
      const ro = ctx.readout('A × B');
      const roT = ctx.readout('Settles after');
      function go() {
        if (EL.settings.get('motion') === 'reduced' && !loop.running) loop.redraw();
        else loop.play();
        ctx.emit(api.state());
      }

      const api = {
        state: () => ({ A: a, B: b, product: a * b, P: A.productAt(N, R, tau), t: Math.round(tau * 100) / 100, T: R.T, crit, done: tau >= R.T }),
        set(p) {
          const na = p.A != null ? Number(p.A) & 15 : a, nb = p.B != null ? Number(p.B) & 15 : b;
          if (na !== a || nb !== b) race(na, nb, a, b);
          slA.set(a);
          slB.set(b);
          if (p.t === 'end') tau = R.T + 1.5;
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      return api;
    },
  });
})();
