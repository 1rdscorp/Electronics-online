/* Sim: async-fifo (animation) — an 8-word asynchronous FIFO between two unrelated clocks.
 *   Write domain (clock W, period 1) owns the write pointer; read domain (clock R, period 1.43) owns the read
 *   pointer. Pointers are 4 bits: 3 address bits plus a wrap bit, so "full" and "empty" can be told apart.
 *   Each pointer crosses to the other domain in Gray code through two flip-flops:
 *     empty (in R) = read pointer == write pointer as seen in R
 *     full  (in W) = write pointer == read pointer as seen in W with its top two Gray bits inverted
 *   A synchronized pointer is always a little old, so the flags can only be late in the safe direction.
 *   "Binary pointers (unsafe)" sends the binary pointers instead: a sample taken while several bits are
 *   changing (inside the window WIN after a change) can mix old and new bits — a value that never existed —
 *   and the FIFO can read an empty slot or overwrite an unread one. Data words are numbered 1, 2, 3 … so
 *   the reader can check that it receives them in order.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const F = EL.fpgaKit;

  const TW = 1, TR = 1.43, PHASE_R = 0.31; // clock periods (units of clock W)
  const WIN = 0.35; // a sample this soon after a pointer change may catch it half-way
  const SPEED = 1.25; // clock-W periods per second of animation
  const AN = 0.75; // seconds a token takes to fly

  EL.sim('async-fifo', {
    title: 'An asynchronous FIFO: Gray pointers across two clocks',
    kind: 'animation',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Data words flow through an 8-word FIFO from a writer on clock W to a reader on clock R. Watch the write and read pointers cross between the domains in Gray code through two-flip-flop synchronizers, and see how the full and empty flags are formed — then send the pointers in binary and watch the FIFO break.',
    howto:
      '* The writer (clock W) writes numbered words while **full** is low. The reader (clock R) works in bursts like a DMA engine: it takes the word count it can see, reads that many words, and checks that the numbers arrive in order.\n' +
      '* Each pointer crosses to the other side in **Gray code** through two flip-flops (the boxes in the middle). The pointer a domain sees is a couple of its cycles old.\n' +
      '* Change the **write** and **read rates** to drive the FIFO toward full or toward empty.\n' +
      '* Switch on **Binary pointers (unsafe)** and press **Run 10,000 cycles**: sooner or later a pointer is sampled while several bits change, and the data checks fail.',
    defaults: {},
    create(root, params, ctx) {
      let wRate = 0.6, rRate = 0.95, unsafe = false;
      let S, rng, anims;
      const say = K.narrator(ctx);

      function clear() {
        rng = F.rng(31);
        S = {
          t: 0, kW: 0, kR: 0, // next edge indices
          wbin: 0, rbin: 0,
          wx: { v: 0, prev: 0, tc: -9 }, // write pointer as sent across (Gray or binary), with its last change time
          rx: { v: 0, prev: 0, tc: -9 },
          wq1: 0, wq2: 0, rq1: 0, rq2: 0, // synchronizer flops: wq* in R, rq* in W
          mem: new Array(8).fill(null),
          seq: 1, expect: 1,
          written: 0, read: 0, errors: 0, odd: 0, lastOdd: null, lastErr: null,
          blockedW: 0, blockedR: 0, wantW: false, fullNow: false, emptyNow: true, burst: 0,
        };
        anims = [];
      }
      clear();

      const code = (b) => (unsafe ? b & 15 : F.gray(b & 15));
      const uncode = (c) => (unsafe ? c : F.grayToBin(c));
      const isFull = () => (unsafe ? S.wbin === (S.rq2 ^ 8) : F.gray(S.wbin) === (S.rq2 ^ 12));
      const availR = () => (uncode(S.wq2) - S.rbin) & 15; // word count as the reader sees it
      const isEmpty = () => availR() === 0;
      const fill = () => (S.wbin - S.rbin) & 15;

      /** Sample a crossing pointer at time t: inside the window each changing bit may be old or new. */
      function sample(x, t) {
        if (t - x.tc >= WIN) return x.v;
        let out = x.v;
        const diff = x.v ^ x.prev;
        for (let b = 0; b < 4; b++) if ((diff >> b) & 1 && rng() < 0.5) out ^= 1 << b;
        if (out !== x.v && out !== x.prev) {
          S.odd++;
          S.lastOdd = { from: x.prev, to: x.v, got: out, side: x === S.wx ? 'R' : 'W' };
        }
        return out;
      }

      function edgeW(t, show) {
        S.fullNow = isFull();
        S.wantW = rng() < wRate;
        if (S.wantW && !S.fullNow) {
          const slot = S.wbin & 7;
          S.mem[slot] = S.seq;
          if (show) anims.push({ k: 'write', slot, v: S.seq, age: 0 });
          S.seq++;
          S.written++;
          S.wbin = (S.wbin + 1) & 15;
          S.wx = { v: code(S.wbin), prev: S.wx.v, tc: t };
        } else if (S.wantW) S.blockedW++;
        const s = sample(S.rx, t);
        if (show && s !== S.rq1) anims.push({ k: 'sync', ff: 'rq1', age: 0 });
        if (show && S.rq1 !== S.rq2) anims.push({ k: 'sync', ff: 'rq2', age: 0 });
        S.rq2 = S.rq1;
        S.rq1 = s;
      }
      function edgeR(t, show) {
        // The reader works in bursts, like a DMA engine: it takes the word count (write pointer seen in R minus
        // its own read pointer), then reads that many words, one per clock, without looking again.
        const avail = availR();
        S.emptyNow = avail === 0;
        if (S.burst === 0 && avail > 0 && rng() < rRate) S.burst = avail;
        else if (S.burst === 0 && avail === 0 && rng() < rRate) S.blockedR++;
        if (S.burst > 0) {
          S.burst--;
          const slot = S.rbin & 7;
          const v = S.mem[slot];
          const ok = v === S.expect;
          if (!ok) {
            S.errors++;
            S.lastErr = { slot, got: v, want: S.expect };
          }
          S.expect = (v == null ? S.expect : v) + 1;
          S.mem[slot] = null; // shown as taken
          S.read++;
          if (show) anims.push({ k: 'read', slot, v, ok, age: 0 });
          S.rbin = (S.rbin + 1) & 15;
          S.rx = { v: code(S.rbin), prev: S.rx.v, tc: t };
        }
        const s = sample(S.wx, t);
        if (show && s !== S.wq1) anims.push({ k: 'sync', ff: 'wq1', age: 0 });
        if (show && S.wq1 !== S.wq2) anims.push({ k: 'sync', ff: 'wq2', age: 0 });
        S.wq2 = S.wq1;
        S.wq1 = s;
      }
      function advance(t, show) {
        for (;;) {
          const tw = S.kW * TW, tr = S.kR * TR + PHASE_R;
          if (tw > t && tr > t) break;
          if (tw <= tr) {
            edgeW(tw, show);
            S.kW++;
            S.lastW = tw;
          } else {
            edgeR(tr, show);
            S.kR++;
            S.lastR = tr;
          }
        }
        S.t = t;
        S.fullNow = isFull();
        S.emptyNow = isEmpty();
      }

      /* ------------------------------------------------------------ layout (design coordinates) */
      const narrow = (w) => w < 700;
      const c = K.canvas(ctx, root, (w) => (narrow(w) ? Math.min(660, w * 1.68) : Math.min(480, w * 0.41 + 6)));
      const g = c.g;

      // ff: flip-flop boxes {x, y}; ffM: mirrored (D on the right, Q on the left) for the read pointer's trip leftwards
      const WIDE = {
        W: 900, H: 366,
        wHead: [20, 14, 'left'], rHead: [880, 14, 'right'],
        wPtr: { x: 20, y: 40, w: 180, h: 74 }, rSeen: { x: 700, y: 40, w: 180, h: 74 },
        wSeen: { x: 20, y: 252, w: 180, h: 74 }, rPtr: { x: 700, y: 252, w: 180, h: 74 },
        ff: [{ x: 300, y: 60 }, { x: 500, y: 60 }], ffM: [{ x: 500, y: 272 }, { x: 300, y: 272 }],
        ffH: 56, ffW: 84,
        clkW: { y: 132, label: '2-flip-flop synchronizer, clock R' }, clkR: { y: 344, label: '2-flip-flop synchronizer, clock W' },
        full: [40, 197], empty: [722, 197],
        slots: (i) => ({ x: 236 + i * 54, y: 170, w: 48, h: 54 }),
      };
      const NARROW = {
        W: 360, H: 606,
        wHead: [12, 14, 'left'], rHead: [12, 594, 'left'],
        wPtr: { x: 12, y: 30, w: 168, h: 72 }, rSeen: { x: 204, y: 130, w: 146, h: 72 },
        wSeen: { x: 12, y: 404, w: 146, h: 72 }, rPtr: { x: 182, y: 496, w: 168, h: 72 },
        ff: [{ x: 20, y: 144 }, { x: 112, y: 144 }], ffM: [{ x: 268, y: 418 }, { x: 176, y: 418 }],
        ffH: 54, ffW: 72,
        clkW: { y: 210, label: 'clock R' }, clkR: { y: 484, label: 'clock W' },
        full: [208, 66], empty: [30, 540],
        slots: (i) => ({ x: 26 + (i % 4) * 80, y: 236 + Math.floor(i / 4) * 84, w: 68, h: 52 }),
      };

      /** Flip-flop box; mirror puts D on the right and Q on the left. Returns pins {d, q, clk}. */
      function ffBox(x, y, w, h, o) {
        const t = ctx.theme();
        const fl = o.flash || 0;
        g.save();
        if (fl > 0) {
          g.shadowColor = t.accent;
          g.shadowBlur = 14 * fl;
        }
        K.panel(g, x, y, w, h, { r: 7, fill: fl > 0 ? K.rgba(t.accent, 0.08 + 0.22 * fl) : t.panel, stroke: fl > 0 ? t.accent : t.ink, lw: 1.8 });
        g.restore();
        const yD = y + h * 0.3, yC = y + h * 0.78;
        const xl = x + 5, xr = x + w - 5;
        D.label(g, o.mirror ? 'Q' : 'D', xl, yD, { size: 10, bold: true, color: t.muted });
        D.label(g, o.mirror ? 'D' : 'Q', xr, yD, { size: 10, bold: true, color: t.muted, align: 'right' });
        const cx = o.mirror ? x + w : x, dir = o.mirror ? -1 : 1;
        g.save();
        g.strokeStyle = t.muted;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(cx, yC - 6);
        g.lineTo(cx + 8 * dir, yC);
        g.lineTo(cx, yC + 6);
        g.stroke();
        g.restore();
        D.label(g, o.name, x + w / 2, y - 9, { align: 'center', size: 10.5, bold: true, color: t.muted });
        D.label(g, o.val, x + w / 2, y + h * 0.62, { align: 'center', size: 13, bold: true, mono: true, color: t.ink });
        return o.mirror ? { d: [x + w, yD], q: [x, yD], clk: [x + w, yC] } : { d: [x, yD], q: [x + w, yD], clk: [x, yC] };
      }

      function ptrBox(L, b, title, codeV, binV, col, sub) {
        const t = ctx.theme();
        K.panel(g, b.x, b.y, b.w, b.h, { r: 8, fill: K.rgba(col, t.dark ? 0.1 : 0.06), stroke: col, lw: 1.5 });
        D.label(g, title, b.x + 10, b.y + 14, { size: 11, bold: true, color: col });
        D.label(g, F.bin(codeV, 4), b.x + 10, b.y + 38, { size: 18, bold: true, mono: true, color: t.ink });
        D.label(g, unsafe ? 'binary' : 'Gray', b.x + 64, b.y + 40, { size: 10, color: t.muted });
        D.label(g, sub || '= ' + binV + ' (binary ' + F.bin(binV, 4) + ')', b.x + 10, b.y + 60, { size: 10.5, color: t.muted, mono: true });
      }

      function draw() {
        const t = ctx.theme();
        c.clear();
        const nar = narrow(c.W);
        const L = nar ? NARROW : WIDE;
        const fit = K.fit(c.W, c.H, L.W, L.H, { max: 1.3 });
        g.save();
        g.translate(fit.ox, fit.oy);
        g.scale(fit.s, fit.s);
        const cw = t.analog, cr = t.field;
        // headers with clock blinkers
        const blink = (last) => last != null && S.t - last < 0.25;
        const hd = (p, txt, col, on) => {
          const wdt = D.label(g, txt, p[2] === 'right' ? p[0] - 18 : p[0] + 18, p[1], { size: 12, bold: true, color: col, align: p[2] });
          D.led(g, p[2] === 'right' ? p[0] - 6 : p[0] + 6, p[1], 5.5, on, col);
          return wdt;
        };
        hd(L.wHead, 'Write domain — clock W', cw, blink(S.lastW));
        hd(L.rHead, 'Read domain — clock R (1.43 × slower)', cr, blink(S.lastR));

        // pointer boxes
        ptrBox(L, L.wPtr, 'write pointer', code(S.wbin), S.wbin, cw);
        ptrBox(L, L.rPtr, 'read pointer', code(S.rbin), S.rbin, cr);
        ptrBox(L, L.rSeen, 'write ptr, seen in R', S.wq2, uncode(S.wq2), cr);
        ptrBox(L, L.wSeen, 'read ptr, seen in W', S.rq2, uncode(S.rq2), cw);

        // synchronizer flops: the write pointer travels right (clock R), the read pointer left (clock W)
        const ffAge = (name) => {
          const a = anims.find((q) => q.k === 'sync' && q.ff === name);
          return a ? Math.max(0, 1 - a.age / 0.5) : 0;
        };
        const pw = L.ff.map((p, i) => ffBox(p.x, p.y, L.ffW, L.ffH, { name: ['wq1', 'wq2'][i], val: F.bin([S.wq1, S.wq2][i], 4), flash: ffAge(['wq1', 'wq2'][i]) }));
        const pr = L.ffM.map((p, i) => ffBox(p.x, p.y, L.ffW, L.ffH, { name: ['rq1', 'rq2'][i], val: F.bin([S.rq1, S.rq2][i], 4), flash: ffAge(['rq1', 'rq2'][i]), mirror: true }));
        const clocks = (pins, cl, col, mirror) => {
          const xs = pins.map((p) => p.clk[0] + (mirror ? 10 : -10));
          pins.forEach((p, i) => D.wire(g, [[xs[i], cl.y], [xs[i], p.clk[1]], p.clk], { color: col, width: 1.3 }));
          const x0 = Math.min(...xs), x1 = Math.max(...xs);
          D.wire(g, [[x0, cl.y], [x1, cl.y]], { color: col, width: 1.3 });
          if (nar) D.label(g, cl.label, mirror ? x0 - 6 : x1 + 6, cl.y, { align: mirror ? 'right' : 'left', size: 10, bold: true, color: col });
          else D.label(g, cl.label, (x0 + x1) / 2, cl.y + 11, { align: 'center', size: 10, bold: true, color: col });
        };
        clocks(pw, L.clkW, cr, false);
        clocks(pr, L.clkR, cw, true);
        const wcol = t.muted, lw = 1.6;
        const yMid = (b) => b.y + b.h / 2;
        if (!nar) {
          D.wire(g, [[L.wPtr.x + L.wPtr.w, yMid(L.wPtr)], [pw[0].d[0], pw[0].d[1]]], { color: wcol, width: lw });
          D.wire(g, [pw[0].q, pw[1].d], { color: wcol, width: lw });
          D.wire(g, [pw[1].q, [L.rSeen.x, pw[1].q[1]]], { color: wcol, width: lw });
          D.wire(g, [[L.rPtr.x, yMid(L.rPtr)], pr[0].d], { color: wcol, width: lw });
          D.wire(g, [pr[0].q, pr[1].d], { color: wcol, width: lw });
          D.wire(g, [pr[1].q, [L.wSeen.x + L.wSeen.w, pr[1].q[1]]], { color: wcol, width: lw });
        } else {
          const x0 = L.wPtr.x + 40;
          D.wire(g, [[x0, L.wPtr.y + L.wPtr.h], [x0, pw[0].d[1] - 26], [pw[0].d[0] - 10, pw[0].d[1] - 26], [pw[0].d[0] - 10, pw[0].d[1]], pw[0].d], { color: wcol, width: lw });
          D.wire(g, [pw[0].q, pw[1].d], { color: wcol, width: lw });
          D.wire(g, [pw[1].q, [L.rSeen.x, pw[1].q[1]]], { color: wcol, width: lw });
          const x1 = L.rPtr.x + L.rPtr.w - 20;
          D.wire(g, [[x1, L.rPtr.y], [x1, L.rPtr.y - 14], [pr[0].d[0] + 8, L.rPtr.y - 14], [pr[0].d[0] + 8, pr[0].d[1]], pr[0].d], { color: wcol, width: lw });
          D.wire(g, [pr[0].q, pr[1].d], { color: wcol, width: lw });
          D.wire(g, [pr[1].q, [L.wSeen.x + L.wSeen.w, pr[1].q[1]]], { color: wcol, width: lw });
        }

        // flags
        const flag = (p, name, on, col, why) => {
          D.led(g, p[0], p[1], 9, on, on ? t.bad : col);
          D.label(g, name, p[0] + 16, p[1] - 6, { size: 13, bold: true, color: on ? t.bad : t.ink });
          D.label(g, why, p[0] + 16, p[1] + 10, { size: 10, color: t.muted });
        };
        flag(L.full, 'full', S.fullNow, cw, S.fullNow ? 'writer must wait' : 'writer may write');
        flag(L.empty, 'empty', S.emptyNow, cr, S.emptyNow ? 'reader must wait' : 'reader may read');

        // memory slots
        const ws = S.wbin & 7, rs = S.rbin & 7;
        for (let i = 0; i < 8; i++) {
          const b = L.slots(i);
          const v = S.mem[i];
          K.panel(g, b.x, b.y, b.w, b.h, { r: 6, fill: v != null ? K.rgba(t.good, t.dark ? 0.2 : 0.12) : t.bg, stroke: v != null ? t.good : t.line, lw: 1.3 });
          D.label(g, String(i), b.x + 5, b.y + 9, { size: 9, mono: true, color: t.muted });
          D.label(g, v == null ? '·' : String(v), b.x + b.w / 2, b.y + b.h / 2 + 3, { align: 'center', size: 15, bold: true, mono: true, color: v != null ? t.ink : t.muted });
          if (i === ws) {
            D.label(g, '▼ wr', b.x + b.w / 2, b.y - 9, { align: 'center', size: 10.5, bold: true, color: cw });
          }
          if (i === rs) {
            D.label(g, '▲ rd', b.x + b.w / 2, b.y + b.h + 10, { align: 'center', size: 10.5, bold: true, color: cr });
          }
        }

        // tokens in flight
        anims.forEach((a) => {
          if (a.k === 'sync') return;
          const u = R.ease(Math.min(1, a.age / AN));
          const b = L.slots(a.slot);
          const sc = [b.x + b.w / 2, b.y + b.h / 2];
          let p0, p1, col;
          if (a.k === 'write') {
            p0 = [L.wPtr.x + L.wPtr.w * 0.75, L.wPtr.y + L.wPtr.h];
            p1 = sc;
            col = cw;
          } else {
            p0 = sc;
            p1 = [L.rPtr.x + L.rPtr.w * 0.5, L.rPtr.y];
            col = a.ok ? t.good : t.bad;
          }
          const x = p0[0] + (p1[0] - p0[0]) * u, y = p0[1] + (p1[1] - p0[1]) * u;
          K.tag(g, a.v == null ? '??' : String(a.v), x, y, col, { align: 'center', size: 11 });
        });
        g.restore();

        ro[0].set(String(S.written));
        ro[1].set(String(S.read));
        ro[2].set(String(fill()));
        ro[3].set(String(S.errors));
        let md;
        if (unsafe) {
          md = '**Binary pointers (unsafe).** ';
          if (S.lastOdd) md += 'Last bad sample: clock ' + S.lastOdd.side + ' caught a pointer changing ' + F.bin(S.lastOdd.from, 4) + ' → ' + F.bin(S.lastOdd.to, 4) + ' and read **' + F.bin(S.lastOdd.got, 4) + '** — a value it never had. ';
          md += S.errors ? '⚠ The reader has received **' + S.errors + '** wrong word' + (S.errors > 1 ? 's' : '') + (S.lastErr ? ' (wanted ' + S.lastErr.want + ', got ' + (S.lastErr.got == null ? 'an empty slot' : S.lastErr.got) + ')' : '') + ': it trusted a word count worked out from a pointer value that never existed and read past the write pointer. From then on the pointers are out of step and the FIFO stays broken.' : 'So far no bad sample has given the reader a word count that is too large — press **Run 10,000 cycles**.';
        } else {
          md = S.emptyNow
            ? '**empty** is high: in domain R the read pointer equals the write pointer as it arrived through two flip-flops. That copy is a couple of R cycles old — the FIFO may already hold a new word, so empty is *pessimistic*, never wrong in the dangerous direction.'
            : S.fullNow
              ? '**full** is high: the write pointer equals the read pointer seen in W with its **top two Gray bits inverted** — the writer is exactly 8 words (one lap) ahead. The read copy is old, so a slot may already be free: full is pessimistic, never optimistic.'
              : 'Each pointer counts in **Gray code**, so only one bit changes per step and a synchronizer sample is always the old or the new value. ' + fill() + ' word' + (fill() === 1 ? '' : 's') + ' inside; ' + (S.read === 1 ? 'the one word read so far arrived in order.' : 'all ' + S.read + ' words read so far arrived in order.');
        }
        say(md);
        ctx.emit(api.state());
      }

      const loop = ctx.loop((dt) => {
        advance(S.t + dt * SPEED, true);
        anims.forEach((a) => (a.age += dt));
        anims = anims.filter((a) => a.age < (a.k === 'sync' ? 0.5 : AN));
        draw();
      });
      ctx.playbar(loop, { reset: () => { clear(); } });

      const sW = ctx.slider({ label: 'Write rate (clock W cycles with a word)', min: 0, max: 100, step: 5, value: wRate * 100, fmt: (v) => v + ' %', onInput: (v) => { wRate = v / 100; loop.redraw(); } });
      const sR = ctx.slider({ label: 'Read rate (clock R cycles that read)', min: 0, max: 100, step: 5, value: rRate * 100, fmt: (v) => v + ' %', onInput: (v) => { rRate = v / 100; loop.redraw(); } });
      const tU = ctx.toggle({ label: 'Binary pointers (unsafe)', value: unsafe, onChange: (v) => { unsafe = v; clear(); loop.redraw(); } });
      ctx.button('Run 10,000 cycles', () => { advance(S.t + 10000 * TW, false); anims = []; loop.redraw(); });
      const ro = [ctx.readout('Words written'), ctx.readout('Words read'), ctx.readout('Words inside'), ctx.readout('Data errors')];

      const api = {
        state: () => ({
          unsafe, wRate, rRate, t: S.t, written: S.written, read: S.read, fill: fill(), errors: S.errors, oddSamples: S.odd,
          full: S.fullNow, empty: S.emptyNow, wptr: S.wbin, rptr: S.rbin, wptrGray: F.gray(S.wbin), rptrGray: F.gray(S.rbin), wq2: S.wq2, rq2: S.rq2,
          blockedWrites: S.blockedW, blockedReads: S.blockedR, burst: S.burst, availR: availR(),
        }),
        set: (p) => {
          if (p.reset) clear();
          if (p.unsafe != null) { unsafe = !!p.unsafe; tU.input.checked = unsafe; clear(); }
          if (p.wRate != null) { wRate = Math.max(0, Math.min(1, p.wRate)); sW.set(Math.round(wRate * 100)); }
          if (p.rRate != null) { rRate = Math.max(0, Math.min(1, p.rRate)); sR.set(Math.round(rRate * 100)); }
          if (p.run) advance(S.t + Math.min(1e6, p.run) * TW, false);
          anims = [];
          loop.redraw();
        },
        destroy: () => {},
      };
      return api;
    },
  });
})();
