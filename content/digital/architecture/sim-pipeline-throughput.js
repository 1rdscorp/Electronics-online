/* Sim: pipeline-throughput (interactive) — split a 1000 ps logic path into k stages.
 * Top: the unpipelined path (logic + one register) and the pipelined one (k stages, each padded to the
 * clock period, each followed by a register): the second bar is the latency of one instruction.
 * Bottom: speedup against the number of stages, ideal (= k) and real (register overhead, unequal stages).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.archKit;
  const L = 1000; // logic delay of one instruction, ps
  const NS = [1, 10, 100, 1000];

  /** The numbers for a given design. */
  A.pipeTiming = function (k, treg, imb, N) {
    const slow = k === 1 ? L : Math.min(L, (L / k) * (1 + imb));
    const other = k === 1 ? 0 : (L - slow) / (k - 1);
    const T1 = L + treg;
    const T = slow + treg;
    const latency = k * T;
    const timeN = (k + N - 1) * T;
    const time1 = N * T1;
    return { k, treg, imb, N, L, slow, other, T1, T, f: 1e12 / T, latency, throughput: 1000 / T, timeN, time1, speedup: time1 / timeN, speedupInf: T1 / T };
  };

  EL.sim('pipeline-throughput', {
    title: 'Pipeline timing: clock period, latency, throughput and speedup',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'computer',
    description: 'Cut 1000 ps of logic into 1 to 12 stages with a register after each. The slowest stage plus the register overhead sets the clock; see the latency grow while the throughput rises — and why the speedup never reaches the number of stages.',
    howto:
      '* The top bar is the design **without pipelining**: all 1000 ps of logic, then one register (its clock-to-Q delay plus setup time is the **register overhead**). Its length is the clock period $T_1$.\n' +
      '* The second bar is **one instruction going through the pipeline**: k stages, each followed by a pipeline register. Every stage gets a whole clock period, so the fast stages wait (hatched) for the slowest. Its length is the **latency** $k \\cdot T_{clk}$.\n' +
      '* **Unequal stages** makes the slowest stage longer than the average $1000/k$ ps by that percentage (the others share what is left).\n' +
      '* The plot shows the speedup for very long programs, $T_1/T_{clk}$, against the number of stages: the dashed line is the ideal speedup $k$. The readout *speedup for N* also counts the $k - 1$ cycles needed to fill the pipeline.',
    defaults: { k: 5, treg: 50, imb: 0.5, N: 100 },
    create(root, params, ctx) {
      let k = Math.max(1, Math.min(12, params.k | 0 || 5));
      let treg = params.treg != null ? Number(params.treg) : 50;
      let imb = params.imb != null ? Number(params.imb) : 0.5;
      let N = NS.includes(Number(params.N)) ? Number(params.N) : 100;
      const narrowFor = (W) => W < 620;
      const c = EL.blocksKit.canvas(ctx, root, (W) => (narrowFor(W) ? 470 : 430));
      const g = c.g;
      let cur = A.pipeTiming(k, treg, imb, N);

      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        const nar = narrowFor(W);
        cur = A.pipeTiming(k, treg, imb, N);
        const pad = nar ? 8 : 16;
        const lab = nar ? 0 : 128;
        const x0 = pad + lab;
        const maxLen = Math.max(cur.latency, cur.T1) * 1.02;
        const sx = (W - x0 - pad) / maxLen;
        // --- bar 1: not pipelined
        let y = nar ? 22 : 30;
        const bh = nar ? 22 : 26;
        const rowTitle = (txt, yy) => (nar ? A.text(g, txt, pad, yy - bh / 2 - 9, { size: 11, bold: true }) : A.text(g, txt, pad, yy, { size: 11.5, bold: true }));
        if (!nar) {
          A.text(g, 'not pipelined', pad, y + bh / 2 - 7, { size: 11.5, bold: true });
          A.text(g, 'T₁ = ' + Math.round(cur.T1) + ' ps', pad, y + bh / 2 + 9, { size: 10.5, color: T.muted, mono: true });
        } else {
          A.text(g, 'Not pipelined: T₁ = ' + Math.round(cur.T1) + ' ps', pad, y - 9, { size: 11, bold: true });
        }
        A.box(g, x0, y, L * sx, bh, T.digital, { r: 3, lw: 1.2 });
        A.text(g, 'logic 1000 ps', x0 + (L * sx) / 2, y + bh / 2, { size: nar ? 10 : 11, bold: true, align: 'center' });
        drawReg(x0 + L * sx, y, treg * sx, bh, T);
        // --- bar 2: pipelined, one instruction from start to finish
        y += bh + (nar ? 40 : 30);
        if (!nar) {
          A.text(g, k + ' stage' + (k > 1 ? 's' : ''), pad, y + bh / 2 - 7, { size: 11.5, bold: true });
          A.text(g, 'latency ' + Math.round(cur.latency) + ' ps', pad, y + bh / 2 + 9, { size: 10.5, color: T.muted, mono: true });
        } else {
          A.text(g, k + ' stages: latency ' + Math.round(cur.latency) + ' ps', pad, y - 9, { size: 11, bold: true });
        }
        void rowTitle;
        const mid = Math.floor(k / 2);
        let x = x0;
        for (let i = 0; i < k; i++) {
          const d = k === 1 ? L : i === mid ? cur.slow : cur.other;
          const w = d * sx;
          const slot = (cur.T - treg) * sx;
          const col = i === mid && k > 1 ? T.analog : T.digital;
          A.box(g, x, y, w, bh, col, { r: 3, lw: 1.2 });
          if (slot - w > 1) {
            A.hatch(g, x + w, y + 2, slot - w, bh - 4, T.muted, { alpha: 0.45 });
          }
          if (w > 30) A.text(g, String(Math.round(d)), x + w / 2, y + bh / 2, { size: nar ? 9.5 : 10.5, bold: true, align: 'center', mono: true });
          drawReg(x + slot, y, treg * sx, bh, T);
          x += slot + treg * sx;
        }
        // clock-period bracket under the slowest stage
        const xs = x0 + mid * (cur.T * sx);
        const yb = y + bh + 8;
        g.strokeStyle = T.accent;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(xs, yb - 3);
        g.lineTo(xs, yb + 3);
        g.moveTo(xs, yb);
        g.lineTo(xs + cur.T * sx, yb);
        g.moveTo(xs + cur.T * sx, yb - 3);
        g.lineTo(xs + cur.T * sx, yb + 3);
        g.stroke();
        A.text(g, 'Clock period: ' + Math.round(cur.slow) + ' + ' + Math.round(treg) + ' = ' + Math.round(cur.T) + ' ps', Math.min(W - pad - 4, Math.max(x0 + 4, xs + (cur.T * sx) / 2)), yb + 11, { size: nar ? 10 : 11, bold: true, color: T.accent, align: xs + (cur.T * sx) / 2 > W - 120 ? 'right' : xs + (cur.T * sx) / 2 < x0 + 100 ? 'left' : 'center' });
        // legend
        let ly = yb + (nar ? 30 : 32);
        let lx = pad;
        const leg = [[T.digital, 'logic'], [T.analog, 'slowest stage'], ['reg', 'register overhead'], ['hatch', 'waiting for the clock']];
        leg.forEach(([col, txt]) => {
          const w = A.measure(g, txt, nar ? 10 : 10.5);
          if (lx + 20 + w > W - pad) {
            lx = pad;
            ly += 17;
          }
          if (col === 'reg') drawReg(lx + 2, ly - 6, 8, 12, T);
          else if (col === 'hatch') A.hatch(g, lx, ly - 6, 14, 12, T.muted, { alpha: 0.6 });
          else A.box(g, lx, ly - 6, 14, 12, col, { r: 2, lw: 1 });
          A.text(g, txt, lx + 18, ly, { size: nar ? 10 : 10.5, color: T.muted });
          lx += 18 + w + 16;
        });
        // --- plot: speedup vs k
        const py = ly + (nar ? 34 : 34);
        const r = { x: pad + 34, y: py, w: W - pad * 2 - 44, h: H - py - 34 };
        const map = D.axes(g, r, { x: [0, 12], y: [0, 12], ticksX: 6, ticksY: 6, xLabel: 'number of stages k', yLabel: 'speedup', fmtX: (v) => String(Math.round(v)), fmtY: (v) => String(Math.round(v)) });
        D.plot(g, map, [[1, 1], [12, 12]], { color: T.muted, dash: [5, 4], width: 1.5 });
        const pts = [];
        for (let kk = 1; kk <= 12; kk++) pts.push([kk, A.pipeTiming(kk, treg, imb, N).speedupInf]);
        D.plot(g, map, pts, { color: T.accent, width: 2.2 });
        pts.forEach(([kk, v]) => D.dot(g, map.X(kk), map.Y(v), kk === k ? 5.5 : 2.6, kk === k ? T.bad : T.accent));
        A.text(g, 'ideal: speedup = k', map.X(9.2), map.Y(10.4), { size: 10.5, color: T.muted, align: 'right' });
        A.text(g, '×' + cur.speedupInf.toFixed(2), map.X(k) + 8, map.Y(cur.speedupInf) - 10, { size: 11, bold: true, color: T.bad, bg: A.rgba(T.simBg, 0.85) });
      }
      function drawReg(x, y, w, h, T) {
        g.save();
        g.fillStyle = A.rgba(T.ink, T.dark ? 0.5 : 0.35);
        g.fillRect(x, y - 3, Math.max(2, w), h + 6);
        g.restore();
      }

      const roT = ctx.readout('Clock period', { color: 'var(--accent)' });
      const roF = ctx.readout('Clock frequency');
      const roL = ctx.readout('Latency');
      const roX = ctx.readout('Throughput');
      const roS = ctx.readout('Speedup for N');
      const loop = ctx.loop(() => {
        draw();
        const s = state();
        roT.set(Math.round(s.T) + ' ps');
        roF.set((s.f / 1e9).toFixed(2) + ' GHz');
        roL.set(Math.round(s.latency) + ' ps');
        roX.set(s.throughput.toFixed(2) + ' instr/ns');
        roS.set('×' + s.speedup.toFixed(2));
        ctx.emit(s);
      }, { autoplay: false });
      const gS = ctx.group('Pipeline');
      const slK = ctx.slider({ label: 'Number of stages k', min: 1, max: 12, step: 1, value: k, fmt: (v) => String(v), group: gS, onInput: (v) => { k = v; loop.redraw(); } });
      const slI = ctx.slider({ label: 'Unequal stages', min: 0, max: 1, step: 0.05, value: imb, fmt: (v) => '+' + Math.round(v * 100) + ' %', group: gS, onInput: (v) => { imb = v; loop.redraw(); } });
      const slR = ctx.slider({ label: 'Register overhead', min: 0, max: 150, step: 5, value: treg, fmt: (v) => v + ' ps', group: gS, onInput: (v) => { treg = v; loop.redraw(); } });
      const segN = ctx.segmented({ label: 'Instructions N', options: NS.map((n) => [n, String(n)]), value: N, onChange: (v) => { N = Number(v); loop.redraw(); } });
      ctx.onSettings(() => loop.redraw());
      ctx.note('Every stage must fit in one clock period, so the clock is set by the **slowest stage plus the register overhead**. Pipelining makes one instruction slower (latency) but lets $k$ of them be in flight at once (throughput).');
      function state() {
        const s = A.pipeTiming(k, treg, imb, N);
        return Object.assign({}, s, { imbalance: imb });
      }
      return {
        state,
        set(p) {
          if (p.k != null) { k = Math.max(1, Math.min(12, p.k | 0)); slK.set(k); }
          if (p.treg != null) { treg = Number(p.treg); slR.set(treg); }
          if (p.imb != null) { imb = Number(p.imb); slI.set(imb); }
          if (p.N != null && NS.includes(Number(p.N))) { N = Number(p.N); segN.set(N); }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
