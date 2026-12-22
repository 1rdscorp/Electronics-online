/* Sim: cdc-synchronizer (animation; bench for the cdc-lab) — three ways a signal crosses into another clock domain.
 *   bit   — one asynchronous bit through 1, 2 or 3 flip-flops. A Monte Carlo run draws the moment each data
 *           change lands relative to clock B: inside the window T_w the first flip-flop goes metastable and
 *           needs t_res = τ·ln((T_w/2)/|δ|) to decide. A failure is a decision that takes longer than the
 *           resolution time t_r the circuit leaves. Measured MTBF is compared with e^(t_r/τ)/(T_w·f_clk·f_data).
 *           The flip-flops are deliberately slow "toy" ones (τ = T_w = 1 ns) so that failures are countable.
 *   bus   — a 3-bit counter crosses bit by bit; each wire has a different delay. Binary counts give samples the
 *           counter never held; Gray counts change one bit at a time and every sample is the old or the new value.
 *   pulse — one-clock pulses from a fast domain into a slow one: straight into a 2-FF synchronizer most of
 *           them are never sampled (and two sampled by B edges in a row merge into one); a toggle synchronizer
 *           turns each pulse into a level change and loses none,
 *           as long as pulses are spaced by more than one destination period.
 * Times in the bus and pulse modes are in clock-A periods.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const F = EL.fpgaKit;

  /* ---------------------------------------------------------------- the models */
  const BIT = { T: 10, tw: 1, tau: 1, tcq: 0.5, tsu: 0.5, tlogic: 6 }; // ns — toy flip-flops, 100 MHz clock B
  const RATE = 2e5; // clock-B cycles simulated per second of animation
  const trFor = (n) => F.trSync(n, BIT.T, BIT.tcq, BIT.tsu, BIT.tlogic);
  const mtbfFor = (n, fdata) => F.mtbf({ tr: trFor(n) * 1e-9, tau: BIT.tau * 1e-9, tw: BIT.tw * 1e-9, fclk: 1e9 / BIT.T, fdata: fdata * 1e6 });

  const BUS = { Td: 0.79, phase: 0.43, tcq: 0.1, skew: [0.05, 0.3, 0.18] }; // skew[i] = extra delay of bit i
  const BUS_LO = Math.min(...BUS.skew), BUS_HI = Math.max(...BUS.skew);
  const PUL = { Td: 2.6, phase: 0.37, tcq: 0.1 };
  const SPEED = { bus: 1.6, pulse: 2.2 }; // clock-A periods per second
  const MODES = [['bit', 'One bit (MTBF)'], ['bus', 'Multi-bit bus'], ['pulse', 'Pulses']];

  EL.sim('cdc-synchronizer', {
    title: 'Crossing clock domains: synchronizers at work',
    kind: 'bench',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Watch a flip-flop go metastable and count synchronizer failures against the MTBF formula with 1, 2 or 3 stages; see why a binary bus must not be synchronized bit by bit while a Gray-coded one can; and see a toggle synchronizer carry short pulses that a plain synchronizer misses.',
    howto:
      '* **One bit:** the waveform replays the latest metastable event in slow motion, while the counters run a fast Monte Carlo — 200,000 clock-B cycles a second (**Run 1,000,000 cycles** jumps ahead). Compare **measured** MTBF with the **formula**, then add a stage.\n' +
      '* These flip-flops are deliberately slow ($\\tau = T_w$ = 1 ns) so failures are frequent enough to count; the lesson puts in real numbers.\n' +
      '* **Multi-bit bus:** a 3-bit counter crosses on three wires with different delays. Switch between **binary** and **Gray** and watch for red samples — values the counter never held.\n' +
      '* **Pulses:** short pulses from fast clock A into slow clock B. Compare a **plain** synchronizer with the **toggle** synchronizer, then squeeze the **spacing** below one clock-B period.',
    defaults: { mode: 'bit' },
    create(root, params, ctx) {
      let mode = MODES.some((m) => m[0] === params.mode) ? params.mode : 'bit';
      const say = K.narrator(ctx);
      let rng = F.rng(2024);

      /* ------------------------------------------------------------ one bit: Monte Carlo */
      let stages = 2, fdata = 5;
      let mc, shown, showT, freshFail;
      const canned = () => ({ d: -0.05, tres: BIT.tau * Math.log(BIT.tw / 2 / 0.05), rise: true, final: 1, canned: true });
      function clearBit() {
        rng = F.rng(2024);
        mc = { cycles: 0, trans: 0, meta: 0, fail: 0, last: null, lastFail: null };
        shown = canned();
        showT = 0;
        freshFail = null;
      }
      function runBit(cycles) {
        const tr = trFor(stages);
        mc.cycles += cycles;
        const lam = (cycles * fdata * 1e6 * BIT.T) / 1e9;
        let n = Math.floor(lam);
        if (rng() < lam - n) n++;
        mc.trans += n;
        const half = BIT.tw / 2;
        for (let i = 0; i < n; i++) {
          const d = (rng() - 0.5) * BIT.T;
          if (Math.abs(d) >= half) continue;
          mc.meta++;
          const tres = BIT.tau * Math.log(half / Math.max(1e-12, Math.abs(d)));
          const ev = { d, tres, rise: rng() < 0.5, final: rng() < 0.5 ? 1 : 0, fail: tres > tr };
          mc.last = ev;
          if (ev.fail) {
            mc.fail++;
            mc.lastFail = ev;
            freshFail = ev;
          }
        }
      }
      const simTime = () => (mc.cycles * BIT.T) / 1e9; // s
      const measured = () => (mc.fail ? simTime() / mc.fail : null);

      /* ------------------------------------------------------------ bus: a counter crossing bit by bit */
      let enc = 'binary', bus;
      const encode = (v) => (enc === 'gray' ? F.gray(v) : v);
      const decode = (v) => (enc === 'gray' ? F.grayToBin(v) : v);
      const cntAt = (t) => (t < BUS.tcq ? 0 : Math.floor(t - BUS.tcq) % 8);
      const wireAt = (i, t) => (encode(cntAt(t - BUS.skew[i])) >> i) & 1;
      const tB = (m) => m * BUS.Td + BUS.phase;
      function clearBus() {
        bus = { t: 0, m: -1, samples: 0, bad: 0, recent: [] };
      }
      function sampleBus(m) {
        const t = tB(m);
        let raw = 0;
        for (let i = 0; i < 3; i++) raw |= wireAt(i, t) << i;
        const val = decode(raw);
        const a = cntAt(t - BUS_HI), b = cntAt(t - BUS_LO);
        return { m, t, raw, val, ok: val === a || val === b, from: a, to: b };
      }
      function advanceBus(t) {
        bus.t = t;
        while (tB(bus.m + 1) <= t) {
          bus.m++;
          const s = sampleBus(bus.m);
          bus.samples++;
          if (!s.ok) bus.bad++;
          bus.recent.push(s);
          if (bus.recent.length > 6) bus.recent.shift();
        }
      }

      /* ------------------------------------------------------------ pulses: fast A into slow B */
      let method = 'toggle', gap = 4, pul;
      const tPB = (m) => m * PUL.Td + PUL.phase;
      // is there a clock-B edge in [a, b)?
      const edgeIn = (a, b) => {
        const m = Math.max(0, Math.ceil((a - PUL.phase) / PUL.Td - 1e-12));
        return tPB(m) < b;
      };
      function clearPulse() {
        rng = F.rng(77);
        pul = { t: 0, n: 0, next: 3, list: [], base: 0, sent: 0, missed: 0, recv: 0, m: -1, s1: 0, s2: 0, s3: 0, edges: [] };
      }
      const pulseA = (t) => pul.list.some((p) => t >= p.n + PUL.tcq && t < p.n + 1 + PUL.tcq);
      function toggleA(t) {
        let c = pul.base;
        for (let i = 0; i < pul.list.length; i++) if (pul.list[i].n + PUL.tcq <= t) c++;
        return c & 1;
      }
      function edgeA() {
        pul.n++;
        if (pul.n !== pul.next) return;
        const p = { n: pul.n, missed: false };
        pul.list.push(p);
        pul.sent++;
        if (method === 'direct' && !edgeIn(p.n + PUL.tcq, p.n + 1 + PUL.tcq)) {
          // the pulse starts and ends between two B edges: nothing ever samples it
          p.missed = true;
          pul.missed++;
        }
        pul.next = pul.n + gap + Math.floor(rng() * (gap + 1));
        if (pul.list.length > 120) {
          pul.list.shift();
          pul.base++;
        }
      }
      function edgeB() {
        pul.m++;
        const te = tPB(pul.m);
        const inp = method === 'direct' ? (pulseA(te) ? 1 : 0) : toggleA(te);
        if (method === 'direct' && inp && pul.s1) {
          // the previous B edge sampled a pulse too (a pulse is shorter than a B period, so it was another one):
          // the two run together into one received pulse, and this one is lost as well
          const p = pul.list.find((q) => te >= q.n + PUL.tcq && te < q.n + 1 + PUL.tcq);
          if (p && !p.missed) {
            p.missed = true;
            pul.missed++;
          }
        }
        if (method === 'toggle') {
          // toggles since the previous B edge: an even number cancels out, so all of them are lost;
          // an odd number shows as one change, so all but one are lost
          const prevT = pul.m ? tPB(pul.m - 1) : -1e9;
          const ks = pul.list.filter((p) => p.n + PUL.tcq > prevT && p.n + PUL.tcq <= te);
          const lost = ks.length - (ks.length & 1);
          for (let i = 0; i < lost; i++) ks[i].missed = true;
          pul.missed += lost;
        }
        // two-flip-flop synchronizer, then a third flop for the edge detector
        pul.s3 = pul.s2;
        pul.s2 = pul.s1;
        pul.s1 = inp;
        const out = method === 'direct' ? (pul.s2 && !pul.s3 ? 1 : 0) : pul.s2 ^ pul.s3;
        pul.recv += out;
        pul.edges.push({ t: te, s1: pul.s1, s2: pul.s2, out });
        if (pul.edges.length > 60) pul.edges.shift();
      }
      /** Run both clocks up to time t, edges in time order. */
      function advancePulse(t) {
        for (;;) {
          const ta = pul.n + 1, tb = tPB(pul.m + 1);
          if (ta > t && tb > t) break;
          if (ta <= tb) edgeA();
          else edgeB();
        }
        pul.t = t;
      }

      clearBit();
      clearBus();
      clearPulse();

      /* ------------------------------------------------------------ canvas */
      const narrow = (w) => w < 680;
      const heightFor = (w) => {
        const n = narrow(w);
        if (mode === 'bit') return n ? 520 : 420;
        if (mode === 'bus') return n ? 470 : 380;
        return n ? 500 : 400;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      /** A chain of boxes joined by arrows: items [{title, sub, color, dim}]. Wraps into rows on narrow canvases. */
      function chain(items, x, y, w, perRow) {
        const t = ctx.theme();
        const rows = Math.ceil(items.length / perRow);
        const gapX = 22, bh = 44, gapY = 22;
        const bw = (w - gapX * (perRow - 1)) / perRow;
        items.forEach((it, i) => {
          const r = Math.floor(i / perRow), k = i % perRow;
          const bx = x + k * (bw + gapX), by = y + r * (bh + gapY);
          const col = it.color || t.ink;
          K.panel(g, bx, by, bw, bh, { r: 8, fill: it.fill || t.panel, stroke: col, lw: it.bold ? 2 : 1.3 });
          D.label(g, it.title, bx + bw / 2, by + 15, { align: 'center', size: bw < 110 ? 10.5 : 11.5, bold: true, color: col });
          if (it.sub) D.label(g, it.sub, bx + bw / 2, by + 31, { align: 'center', size: bw < 110 ? 9.5 : 10, color: t.muted });
          if (i < items.length - 1) {
            if (k < perRow - 1) D.arrow(g, bx + bw + 2, by + bh / 2, bx + bw + gapX - 2, by + bh / 2, { color: t.muted, width: 1.5, head: 7 });
            else {
              const nx = x + bw / 2, ny = by + bh + gapY;
              D.wire(g, [[bx + bw / 2, by + bh], [bx + bw / 2, by + bh + gapY / 2], [nx, by + bh + gapY / 2]], { color: t.muted, width: 1.5 });
              D.arrow(g, nx, by + bh + gapY / 2, nx, ny - 1, { color: t.muted, width: 1.5, head: 7 });
            }
          }
        });
        return rows * bh + (rows - 1) * gapY;
      }

      /* ------------------------------------------------------------ bit mode drawing */
      // segments [{a, b, v}] with v = 0 | 1 | 'm' (undecided) | 'x' (still undecided when captured: a failure)
      // The data changes once (old → new) near clock edge 0. FF1 may hang for t_res; a later stage inherits the
      // indecision only if the stage before is still undecided at its setup time ("rem" = what is left).
      function stageSegs(ev, n) {
        const T = BIT.T, tcq = BIT.tcq, tsu = BIT.tsu, room = T - tcq - tsu;
        const old = ev.rise ? 0 : 1, nw = 1 - old;
        const edgeAfter = (tt) => Math.ceil((tt - 1e-9) / T) * T;
        const build = (band, a0, a1, v, tNew) => {
          if (!band) return [{ a: -1e9, b: tNew, v: old }, { a: tNew, b: 1e9, v: nw }];
          const s = [{ a: -1e9, b: a0, v: old }, { a: a0, b: a1, v }];
          if (ev.final === nw || tNew <= a1) s.push({ a: a1, b: 1e9, v: nw });
          else s.push({ a: a1, b: tNew, v: old }, { a: tNew, b: 1e9, v: nw });
          return s;
        };
        const rows = [];
        // FF1: undecided from t_cq for t_res (cut short if the next edge samples the new data first)
        const e1 = Math.min(tcq + ev.tres, T + tcq);
        let tNew = ev.final === nw ? e1 : T + tcq;
        rows.push(build(true, tcq, e1, 'm', tNew));
        if (n === 1) {
          const L = BIT.tlogic, fail = ev.tres > trFor(1);
          rows.push(rows[0].map((q) => ({ a: q.a === -1e9 ? q.a : q.a + L, b: q.b === 1e9 ? q.b : q.b + L, v: q.v === 'm' && fail ? 'x' : q.v })));
          return rows;
        }
        let rem = ev.tres;
        for (let j = 2; j <= n; j++) {
          const at = (j - 1) * T + tcq;
          if (rem > room) {
            rem -= room;
            const end = Math.min(at + rem, j * T + tcq);
            const nx = ev.final === nw ? end : edgeAfter(tNew + tsu) + tcq;
            rows.push(build(true, at, end, j === n ? 'x' : 'm', nx));
            tNew = nx;
          } else {
            rem = 0;
            tNew = edgeAfter(tNew + tsu) + tcq;
            rows.push(build(false, 0, 0, 0, tNew));
          }
        }
        return rows;
      }

      function drawLevel(r, X, segs, col, t1) {
        const t = ctx.theme();
        const top = r.y + r.h * 0.2, bot = r.y + r.h * 0.8, mid = (top + bot) / 2;
        const xL = r.x, xR = Math.min(r.x + r.w, X(t1));
        let prevY = null;
        segs.forEach((s) => {
          const xa = Math.max(xL, X(s.a)), xb = Math.min(xR, X(s.b));
          if (xb <= xa) return;
          if (s.v === 'm' || s.v === 'x') {
            const cc = s.v === 'x' ? t.bad : t.warn;
            g.save();
            g.fillStyle = K.rgba(cc, t.dark ? 0.24 : 0.16);
            g.fillRect(xa, top, xb - xa, bot - top);
            g.strokeStyle = cc;
            g.lineWidth = 2;
            g.beginPath();
            if (prevY != null) g.moveTo(xa, prevY);
            else g.moveTo(xa, mid);
            const len = xb - xa;
            for (let x = 0; x <= len; x += 2) {
              const amp = (bot - top) * 0.18 * Math.exp(-x / Math.max(30, len));
              g.lineTo(xa + x, mid + amp * Math.sin(x / 3.2));
            }
            g.stroke();
            g.restore();
            prevY = mid;
          } else {
            const yy = s.v ? top : bot;
            g.save();
            if (s.v) {
              g.fillStyle = K.rgba(col, t.dark ? 0.16 : 0.1);
              g.fillRect(xa, top, xb - xa, bot - top);
            }
            g.strokeStyle = col;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(xa, prevY == null ? yy : prevY);
            g.lineTo(xa, yy);
            g.lineTo(xb, yy);
            g.stroke();
            g.restore();
            prevY = yy;
          }
        });
      }

      function drawBit(t, W, H, f) {
        const nar = narrow(W);
        const n = stages;
        const ev = shown;
        // schematic
        const sy = nar ? 44 : 30;
        D.label(g, 'Clock domain B — 100 MHz (T = 10 ns)', 12, 14, { size: 11, bold: true, color: t.field });
        const names = ['FF1', 'FF2', 'FF3'].slice(0, n);
        const boxes = n === 1 ? names.length + 2 : names.length + 1;
        const x0 = nar ? 74 : 150, x1 = W - (nar ? 12 : 40);
        const slot = (x1 - x0) / boxes;
        const bw = Math.min(nar ? 58 : 76, slot - 26), bh = nar ? 52 : 58;
        const rowsS = ev ? stageSegs(ev, n) : null;
        const tNow = -3.5 + f * ((Math.max(1, n - 1) * BIT.T + 3.5) + 3.5);
        const valAt = (segs, tt) => {
          const s = segs.find((q) => tt >= q.a && tt < q.b);
          return s ? s.v : 0;
        };
        // async input
        const dIn = ev ? (tNow >= ev.d ? (ev.rise ? 1 : 0) : ev.rise ? 0 : 1) : 0;
        K.pad(g, x0 - 34, sy + bh * 0.3, '', dIn, { size: 24 });
        if (nar) D.label(g, 'from A', x0 - 34, sy - 9, { align: 'center', size: 10.5, bold: true, color: t.analog });
        else D.label(g, 'data from domain A', x0 - 50, sy + bh * 0.3, { align: 'right', size: 10.5, bold: true, color: t.analog });
        let prevQ = [x0 - 22, sy + bh * 0.3];
        const clkY = sy + bh + 16;
        for (let j = 0; j < n; j++) {
          const bx = x0 + j * slot + (slot - bw) / 2;
          const v = rowsS ? valAt(rowsS[j], tNow) : 0;
          const pins = R.ffBox(g, bx, sy, bw, bh, { name: names[j], bit: v === 'm' || v === 'x' ? 0 : v, meta: v === 'm' || v === 'x' ? 1 : 0, small: true });
          D.wire(g, [prevQ, [pins.d[0], prevQ[1]]], { color: t.ink, width: 1.6 });
          D.wire(g, [[pins.clk[0] - 10, pins.clk[1]], pins.clk, ], { color: t.field, width: 1.4 });
          D.wire(g, [[pins.clk[0] - 10, clkY], [pins.clk[0] - 10, pins.clk[1]]], { color: t.field, width: 1.4 });
          if (v === 'x') K.tag(g, 'undecided!', bx + bw / 2, sy + bh + 30, t.bad, { align: 'center', size: 10 });
          prevQ = pins.q;
        }
        const ex = x0 + n * slot;
        if (n === 1) {
          const bx = ex + (slot - bw) / 2;
          K.panel(g, bx, sy + 6, bw, bh - 12, { r: 8, stroke: t.muted });
          D.label(g, 'logic', bx + bw / 2, sy + bh / 2 - 6, { align: 'center', size: 11, bold: true, color: t.ink });
          D.label(g, BIT.tlogic + ' ns', bx + bw / 2, sy + bh / 2 + 9, { align: 'center', size: 10, color: t.muted });
          D.wire(g, [prevQ, [bx, prevQ[1]]], { color: t.ink, width: 1.6 });
          const rx = ex + slot + (slot - bw) / 2;
          const v = rowsS ? valAt(rowsS[1], tNow) : 0;
          const pins = R.ffBox(g, rx, sy, bw, bh, { name: 'next reg', bit: 0, meta: v === 'x' && tNow > BIT.T ? 1 : 0, small: true, dim: !(v === 'x' && tNow > BIT.T) });
          D.wire(g, [[bx + bw, prevQ[1]], pins.d], { color: t.ink, width: 1.6 });
          D.wire(g, [[pins.clk[0] - 10, pins.clk[1]], pins.clk], { color: t.field, width: 1.4 });
          D.wire(g, [[pins.clk[0] - 10, clkY], [pins.clk[0] - 10, pins.clk[1]]], { color: t.field, width: 1.4 });
          D.wire(g, [[x0, clkY], [pins.clk[0] - 10, clkY]], { color: t.field, width: 1.4 });
        } else {
          D.arrow(g, prevQ[0], prevQ[1], Math.min(W - 8, prevQ[0] + (nar ? 26 : 40)), prevQ[1], { color: t.ink, width: 1.6, head: 7 });
          if (!nar) D.label(g, 'safe to use', prevQ[0] + 46, prevQ[1], { size: 10.5, bold: true, color: t.good });
          D.wire(g, [[x0, clkY], [x0 + (n - 1) * slot + (slot - bw) / 2 - 10, clkY]], { color: t.field, width: 1.4 });
        }
        D.label(g, 'clk B', x0 - 6, clkY, { align: 'right', size: 10.5, bold: true, color: t.field });

        // waveform of the event in slow motion
        const wy = sy + bh + 40;
        const wr = { x: 8, y: wy, w: W - 16, h: H - wy - 8 };
        K.panel(g, wr.x, wr.y, wr.w, wr.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const labelW = nar ? 52 : 70;
        const ta = -3.5, tb = Math.max(1, n - 1) * BIT.T + 3.5;
        const px0 = wr.x + labelW, pw = wr.w - labelW - 10;
        const X = (tt) => px0 + ((tt - ta) / (tb - ta)) * pw;
        const names2 = ['clk B', 'data in', 'FF1 Q'].concat(n === 1 ? ['logic out'] : names.slice(1).map((s) => s + ' Q'));
        const head = 18;
        const rh = (wr.h - head - 6) / names2.length;
        const rowR = (k) => ({ x: px0, y: wr.y + head + k * rh, w: pw, h: rh });
        // edges and setup windows
        for (let k = 0; k * BIT.T <= tb; k++) {
          const xe = X(k * BIT.T);
          g.save();
          g.fillStyle = K.rgba(t.field, 0.08);
          g.fillRect(X(k * BIT.T - BIT.tsu), wr.y + head, xe - X(k * BIT.T - BIT.tsu), wr.h - head - 6);
          g.strokeStyle = K.rgba(t.field, 0.6);
          g.setLineDash([3, 3]);
          g.beginPath();
          g.moveTo(xe, wr.y + head - 2);
          g.lineTo(xe, wr.y + wr.h - 6);
          g.stroke();
          g.restore();
          D.label(g, 'edge ' + k, xe, wr.y + 10, { align: 'center', size: 10, color: t.field, bold: true });
        }
        names2.forEach((nm, k) => D.label(g, nm, wr.x + 8, wr.y + head + (k + 0.5) * rh, { size: 11, bold: true, mono: true, color: k === 0 ? t.field : k === 1 ? t.analog : t.ink }));
        const tEnd = f >= 1 ? tb : tNow;
        // clock
        const clk = [];
        for (let k = -1; k * BIT.T <= tb; k++) clk.push({ a: k * BIT.T, b: k * BIT.T + BIT.T / 2, v: 1 }, { a: k * BIT.T + BIT.T / 2, b: (k + 1) * BIT.T, v: 0 });
        drawLevel(rowR(0), X, clk, t.field, tEnd);
        if (ev) {
          const old = ev.rise ? 0 : 1;
          drawLevel(rowR(1), X, [{ a: -1e9, b: ev.d, v: old }, { a: ev.d, b: 1e9, v: 1 - old }], t.analog, tEnd);
          rowsS.forEach((segs, j) => drawLevel(rowR(2 + j), X, segs, j === 0 ? t.accent : t.digital || t.accent, tEnd));
          // the time the circuit leaves for a decision: on FF1's output (or, with one flop, after the logic)
          const tr = trFor(n);
          const fail = ev.tres > tr;
          const r1 = rowR(2);
          const rb = rowR(n === 1 ? 3 : 2), off = n === 1 ? BIT.tlogic : 0;
          R.bracket(g, X(BIT.tcq + off), X(BIT.tcq + off + tr), rb.y + rb.h - 2, 't_r = ' + tr + ' ns to decide', { color: fail ? t.bad : t.good, size: 10, above: false });
          const tDec = BIT.tcq + Math.min(ev.tres, BIT.T);
          if (tEnd >= tDec) {
            const lab = 't_{res} = ' + F.r2(ev.tres) + ' ns';
            D.label(g, lab, Math.min(X(tDec) + 6, px0 + pw - 84), r1.y + r1.h * 0.32, { size: 10.5, bold: true, color: fail ? t.bad : t.warn });
          }
        }
        // cursor
        if (f < 1) {
          const xc = X(tNow);
          g.save();
          g.strokeStyle = t.accent;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(xc, wr.y + head - 2);
          g.lineTo(xc, wr.y + wr.h - 6);
          g.stroke();
          g.restore();
        }
      }

      /* ------------------------------------------------------------ bus drawing */
      function drawBus(t, W, H) {
        const nar = narrow(W);
        const gr = enc === 'gray';
        const items = [
          { title: '3-bit counter', sub: 'clock A', color: t.analog },
          { title: gr ? 'Gray encode' : 'binary', sub: gr ? 'one bit per step' : 'up to 3 bits per step', color: gr ? t.good : t.warn },
          { title: '3 wires', sub: nar ? 'unequal delays' : 'delays 0.05 · 0.30 · 0.18', color: t.ink },
          { title: '3 × 2-FF sync', sub: 'clock B', color: t.field },
          { title: gr ? 'Gray → binary' : 'use as is', sub: 'value in B', color: t.field },
        ];
        const ch = chain(items, 10, 10, W - 20, nar ? 3 : 5);
        const wy = 10 + ch + 14;
        const span = nar ? 9 : 15;
        const t1 = bus.t, t0 = t1 - span;
        // histories over the window, rebuilt from the closed-form signals
        const hClkA = K.hist(0), hClkB = K.hist(0), hCnt = K.hist(cntAt(t0)), hSee = K.hist(0);
        for (let k = Math.floor(t0) - 1; k <= t1 + 1; k++) {
          K.push(hClkA, k, 1);
          K.push(hClkA, k + 0.5, 0);
          K.push(hCnt, k + BUS.tcq, cntAt(k + BUS.tcq));
        }
        const hb = [0, 1, 2].map((i) => {
          const H0 = K.hist(wireAt(i, t0));
          for (let k = Math.floor(t0) - 1; k <= t1 + 1; k++) K.push(H0, k + BUS.tcq + BUS.skew[i], wireAt(i, k + BUS.tcq + BUS.skew[i]));
          return H0;
        });
        const m0 = Math.max(0, Math.floor((t0 - BUS.phase) / BUS.Td) - 1);
        const smp = [];
        for (let m = m0; tB(m) <= t1; m++) {
          K.push(hClkB, tB(m), 1);
          K.push(hClkB, tB(m) + BUS.Td / 2, 0);
          const s = sampleBus(m);
          smp.push(s);
          K.push(hSee, tB(m) + 0.04, s.ok ? s.val : 100 + s.val);
        }
        const code = (v) => (gr ? F.bin(F.gray(v), 3) : F.bin(v, 3));
        const rows = [
          { name: 'clk A', H: hClkA, color: t.analog },
          { name: 'count', H: hCnt, bus: true, color: t.analog, fmt: (v) => (nar ? String(v) : v + ' ' + code(v)) },
          { name: 'bit 2→B', H: hb[2], color: t.ink },
          { name: 'bit 1→B', H: hb[1], color: t.ink },
          { name: 'bit 0→B', H: hb[0], color: t.ink },
          { name: 'clk B', H: hClkB, color: t.field },
          { name: 'B sees', H: hSee, bus: true, color: t.good, fmt: (v) => (v >= 100 ? (v - 100) + '✗' : String(v)) },
        ];
        const wr = { x: 6, y: wy, w: W - 12, h: H - wy - 8 };
        const res = K.wave(g, wr, rows, { t0, t1, now: t1, labelW: nar ? 62 : 70, cursor: false });
        // red tint for samples the counter never held
        const rowY = wr.y + 6 * res.rowH;
        g.save();
        g.beginPath();
        g.rect(res.x0, wr.y, res.w, wr.h);
        g.clip();
        smp.forEach((s, i) => {
          if (s.ok) return;
          const xa = res.X(s.t + 0.04), xb = res.X(i + 1 < smp.length ? smp[i + 1].t + 0.04 : t1);
          g.fillStyle = K.rgba(t.bad, t.dark ? 0.3 : 0.2);
          g.fillRect(xa, rowY + 3, xb - xa, res.rowH - 6);
        });
        g.restore();
      }

      /* ------------------------------------------------------------ pulse drawing */
      function drawPulse(t, W, H) {
        const nar = narrow(W);
        const tg = method === 'toggle';
        const items = tg
          ? [
              { title: 'pulse A', sub: '1 clock-A period', color: t.analog },
              { title: 'toggle flip-flop', sub: 'flips on each pulse', color: t.analog, bold: true },
              { title: '2-FF sync', sub: 'clock B', color: t.field },
              { title: 'XOR of 2 flops', sub: 'edge → 1-cycle pulse', color: t.field, bold: true },
              { title: 'pulse B', sub: 'one per toggle', color: t.good },
            ]
          : [
              { title: 'pulse A', sub: '1 clock-A period', color: t.analog },
              { title: '2-FF sync', sub: 'clock B', color: t.field },
              { title: nar ? 'edge detect' : 'rising-edge detect', sub: 'clock B', color: t.field },
              { title: 'pulse B', sub: 'only if sampled', color: t.warn },
            ];
        const ch = chain(items, 10, 10, W - 20, nar ? 3 : items.length);
        const wy = 10 + ch + 14;
        const span = nar ? 12 : 22;
        const t1 = pul.t, t0 = t1 - span;
        const hClkA = K.hist(0), hP = K.hist(0), hT = K.hist(toggleA(t0)), hClkB = K.hist(0), hS2 = K.hist(0), hOut = K.hist(0);
        for (let k = Math.floor(t0) - 1; k <= Math.min(t1, pul.n) + 1; k++) {
          K.push(hClkA, k, 1);
          K.push(hClkA, k + 0.5, 0);
        }
        pul.list.forEach((p) => {
          if (p.n + 1 + PUL.tcq < t0 - 1) return;
          K.push(hP, p.n + PUL.tcq, 1);
          K.push(hP, p.n + 1 + PUL.tcq, 0);
          K.push(hT, p.n + PUL.tcq, toggleA(p.n + PUL.tcq));
        });
        pul.edges.forEach((e) => {
          if (e.t < t0 - PUL.Td) return;
          K.push(hClkB, e.t, 1);
          K.push(hClkB, e.t + PUL.Td / 2, 0);
          K.push(hS2, e.t + 0.04, e.s2);
          K.push(hOut, e.t + 0.06, e.out);
        });
        const rows = [{ name: 'clk A', H: hClkA, color: t.analog }, { name: 'pulse A', H: hP, color: t.analog }];
        if (tg) rows.push({ name: 'toggle', H: hT, color: t.analog });
        rows.push({ name: 'clk B', H: hClkB, color: t.field }, { name: 'sync out', H: hS2, color: t.field }, { name: 'pulse B', H: hOut, color: t.good });
        const wr = { x: 6, y: wy, w: W - 12, h: H - wy - 8 };
        const res = K.wave(g, wr, rows, { t0, t1, now: t1, labelW: nar ? 62 : 70, cursor: false });
        // mark lost pulses
        g.save();
        g.beginPath();
        g.rect(res.x0, wr.y, res.w, wr.h);
        g.clip();
        pul.list.forEach((p) => {
          if (!p.missed || p.n < t0 - 2) return;
          const xm = res.X(p.n + 0.6);
          K.tag(g, 'lost', xm, wr.y + 1.5 * res.rowH, t.bad, { align: 'center', size: 9.5 });
        });
        g.restore();
      }

      /* ------------------------------------------------------------ loop */
      const SHOW = 3.2; // seconds per replayed event
      const loop = ctx.loop((dt) => {
        if (mode === 'bit') {
          runBit(Math.round(dt * RATE));
          showT += dt;
          if (showT >= SHOW) {
            showT = 0;
            shown = freshFail || mc.last || canned();
            freshFail = null;
          }
        } else if (mode === 'bus') advanceBus(bus.t + dt * SPEED.bus);
        else advancePulse(pul.t + dt * SPEED.pulse);
        draw();
      });
      ctx.playbar(loop, { reset: () => reset() });

      function reset() {
        if (mode === 'bit') clearBit();
        else if (mode === 'bus') clearBus();
        else clearPulse();
        if (mode === 'bus') advanceBus(14);
        if (mode === 'pulse') advancePulse(20);
      }

      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        if (mode === 'bit') drawBit(t, W, H, loop.running ? Math.min(1, showT / (SHOW * 0.8)) : 1);
        else if (mode === 'bus') drawBus(t, W, H);
        else drawPulse(t, W, H);
        readouts();
        ctx.emit(api.state());
      }

      /* ------------------------------------------------------------ controls and readouts */
      const segMode = ctx.segmented({ label: 'Show', options: MODES, value: mode, onChange: (v) => setMode(v) });
      const gBit = ctx.group('One bit');
      const segSt = ctx.segmented({ label: 'Flip-flops in the synchronizer', options: [[1, '1'], [2, '2'], [3, '3']], value: stages, group: gBit, onChange: (v) => { stages = Number(v); clearBit(); loop.redraw(); } });
      const slF = ctx.slider({ label: 'Data changes per second $f_{data}$', min: 1, max: 20, step: 1, value: fdata, group: gBit, fmt: (v) => v + ' MHz', onInput: (v) => { fdata = v; clearBit(); loop.redraw(); } });
      ctx.button('Run 1,000,000 cycles', () => { runBit(1e6); loop.redraw(); }, 'small', null, gBit);
      const gBus = ctx.group('Bus');
      const segEnc = ctx.segmented({ label: 'Counter code', options: [['binary', 'Binary'], ['gray', 'Gray']], value: enc, group: gBus, onChange: (v) => { enc = v; clearBus(); advanceBus(14); loop.redraw(); } });
      ctx.button('Run 10,000 samples', () => { advanceBus(bus.t + 10000 * BUS.Td); loop.redraw(); }, 'small', null, gBus);
      const gPul = ctx.group('Pulses');
      const segMeth = ctx.segmented({ label: 'Synchronizer', options: [['direct', 'Plain 2-FF'], ['toggle', 'Toggle']], value: method, group: gPul, onChange: (v) => { method = v; clearPulse(); advancePulse(20); loop.redraw(); } });
      const slGap = ctx.slider({ label: 'Pulses at least … clock-A periods apart', min: 2, max: 10, step: 1, value: gap, group: gPul, fmt: (v) => String(v), onInput: (v) => { gap = v; clearPulse(); advancePulse(20); loop.redraw(); } });
      ctx.button('Run 10,000 clock-B cycles', () => { advancePulse(pul.t + 10000 * PUL.Td); loop.redraw(); }, 'small', null, gPul);
      const ro = [ctx.readout('—'), ctx.readout('—'), ctx.readout('—'), ctx.readout('—')];

      function readouts() {
        if (mode === 'bit') {
          ro[0].label('Time to decide $t_r$');
          ro[0].set(trFor(stages) + ' ns');
          ro[1].label('MTBF (formula)');
          ro[1].set(R.human(mtbfFor(stages, fdata)));
          ro[2].label('MTBF (measured)');
          const m = measured();
          ro[2].set(m ? R.human(m) : mc.cycles ? '> ' + R.human(simTime()) : '—');
          ro[3].label('Failures / metastable');
          ro[3].set(mc.fail + ' / ' + mc.meta);
          const ev = shown;
          let md = '';
          if (ev) {
            const before = ev.d < 0;
            md += (ev.canned ? 'Example: the' : 'Latest metastable event: the') + ' data changed **' + Math.abs(ev.d).toFixed(3) + ' ns** ' + (before ? 'before' : 'after') + ' a clock-B edge — inside FF1’s window of ' + BIT.tw + ' ns — so FF1 hung between 0 and 1 for **' + F.r2(ev.tres) + ' ns**. ';
            md += ev.tres > trFor(stages)
              ? '⚠ That is longer than the **' + trFor(stages) + ' ns** the circuit leaves, so the ' + (stages === 1 ? 'next register' : 'last flip-flop') + ' captured an undecided level: a **failure**. '
              : 'The circuit leaves **' + trFor(stages) + ' ns**, so it had decided in time. ';
          }
          md += 'Counted so far: **' + mc.fail + '** failures in ' + R.human(simTime()) + ' of simulated time; the formula predicts one every **' + R.human(mtbfFor(stages, fdata)) + '**.';
          if (stages === 1) md += ' (With one flip-flop the ' + BIT.tlogic + ' ns of logic eats most of the period.)';
          say(md);
        } else if (mode === 'bus') {
          ro[0].label('Samples taken');
          ro[0].set(String(bus.samples));
          ro[1].label('Values never held');
          ro[1].set(String(bus.bad));
          ro[2].label('Fraction bad');
          ro[2].set(bus.samples ? (100 * bus.bad / bus.samples).toFixed(1) + ' %' : '—');
          ro[3].label('Counter code');
          ro[3].set(enc === 'gray' ? 'Gray' : 'binary');
          const lastBad = bus.recent.slice().reverse().find((s) => !s.ok);
          let md = enc === 'gray'
            ? 'In **Gray** code one bit changes per count, so whichever side of a change each wire is sampled on, B sees either the old or the new value — never a third one.'
            : 'In **binary**, counting 3 → 4 (011 → 100) changes all three bits. The wires have different delays, so a clock-B edge in between catches some bits already new and some still old.';
          if (lastBad) md += ' Latest bad sample: the counter went **' + lastBad.from + ' → ' + lastBad.to + '** but B read **' + lastBad.val + '** (' + F.bin(lastBad.raw, 3) + ').';
          say(md);
        } else {
          ro[0].label('Pulses sent');
          ro[0].set(String(pul.sent));
          ro[1].label('Pulses received');
          ro[1].set(String(pul.recv));
          ro[2].label('Lost');
          ro[2].set(String(pul.missed));
          ro[3].label('Clock B period');
          ro[3].set(PUL.Td + ' × clock A');
          let md = method === 'direct'
            ? 'A pulse lasts **one clock-A period** but clock B ticks only every **' + PUL.Td + '** of them, so most pulses fall between two B edges and are never seen — lost, not delayed.' + (gap < 4 ? ' At this spacing two pulses can also be caught by B edges in a row and run together into one.' : '')
            : 'The **toggle flip-flop** turns each pulse into a lasting level change; B synchronizes that level and an XOR of two flops turns each change back into a one-cycle pulse.';
          if (method === 'toggle') md += gap < PUL.Td ? ' ⚠ Pulses only **' + gap + '** A-periods apart: two toggles can cancel between B edges and both pulses vanish. Keep pulses more than one B period (plus margin) apart — or use a handshake.' : ' Every level lasts longer than one B period, so no pulse can be lost.';
          say(md);
        }
      }

      function setMode(v) {
        mode = v;
        segMode.set(v);
        K.show(gBit, v === 'bit');
        K.show(gBus, v === 'bus');
        K.show(gPul, v === 'pulse');
        if (v === 'bus' && bus.t < 14) advanceBus(14);
        if (v === 'pulse' && pul.t < 20) advancePulse(20);
        c.fit();
        loop.redraw();
      }
      const api = {
        state: () => ({
          mode, stages, fdata, tr: trFor(stages), cycles: mc.cycles, simTime: simTime(), transitions: mc.trans, metastable: mc.meta, failures: mc.fail,
          mtbfFormula: mtbfFor(stages, fdata), mtbfMeasured: measured(),
          encoding: enc, samples: bus.samples, badSamples: bus.bad, badFraction: bus.samples ? bus.bad / bus.samples : 0,
          method, gap, sent: pul.sent, received: pul.recv, lost: pul.missed,
        }),
        set: (p) => {
          if (p.mode && p.mode !== mode && MODES.some((m) => m[0] === p.mode)) setMode(p.mode);
          if (p.stages != null) { stages = Math.max(1, Math.min(3, Math.round(p.stages))); segSt.set(stages); clearBit(); }
          if (p.fdata != null) { fdata = Math.max(1, Math.min(20, Math.round(p.fdata))); slF.set(fdata); clearBit(); }
          if (p.encoding === 'binary' || p.encoding === 'gray') { enc = p.encoding; segEnc.set(enc); clearBus(); advanceBus(14); }
          if (p.method === 'direct' || p.method === 'toggle') { method = p.method; segMeth.set(method); clearPulse(); advancePulse(20); }
          if (p.gap != null) { gap = Math.max(2, Math.min(10, Math.round(p.gap))); slGap.set(gap); clearPulse(); advancePulse(20); }
          if (p.reset) reset();
          if (p.run) {
            const n = Math.min(2e7, Math.max(0, Math.round(p.run)));
            if (mode === 'bit') runBit(n);
            else if (mode === 'bus') advanceBus(bus.t + n * BUS.Td);
            else advancePulse(pul.t + n * PUL.Td);
          }
          loop.redraw();
        },
        destroy: () => {},
      };
      setMode(mode);
      return api;
    },
  });
})();
