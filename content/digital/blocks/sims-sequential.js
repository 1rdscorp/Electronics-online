/* Digital → Sequential logic: SR latch, D flip-flop (master–slave) and a 4-bit counter.
 * Uses the gate-level kit in sim-kit.js (EL.blocksKit).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((d) => SUBS[d]).join('');

  /* =====================================================================
   * sr-latch — cross-coupled NOR (or NAND) gates
   * ===================================================================== */
  const SR = { DW: 560, DH: 286, g1: { x: 250, y: 56, w: 84, h: 60 }, g2: { x: 250, y: 176, w: 84, h: 60 }, inX: 60, outX: 486, fbX: 384, fbX2: 214 };

  EL.sim('sr-latch', {
    title: 'The SR latch: memory from feedback',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Two cross-coupled NOR (or NAND) gates. Pulse S and R and watch each change travel around the feedback loop until the latch settles — including the forbidden input and the race that follows.',
    howto:
      '* **S** (set) makes Q = 1, **R** (reset) makes Q = 0. With both inactive the latch *holds* — the loop keeps feeding each gate the other’s output.\n' +
      '* Each gate takes one delay unit τ; glowing dots show changes traveling around the loop, orange rings show busy gates.\n' +
      '* **S = R = 1** (NOR) is not allowed: Q and Q̄ both become 0. Release both at the same instant and the two gates race — a real latch ends up in an unpredictable state.\n' +
      '* The NAND version uses active-low inputs: **S̄** and **R̄** do their job when they are 0.',
    defaults: { mode: 'nor' },
    create(root, params, ctx) {
      const RATE = 1.7;
      let mode = params.mode === 'nand' ? 'nand' : 'nor';
      let S = 0, R = 0; // logical (active) meaning
      let race = null;
      let lastKey = '';
      const say = K.narrator(ctx);
      const act = (v) => (mode === 'nor' ? v : v ? 0 : 1); // pin level for an active/inactive input

      function make() {
        const N = K.net({ wireDelay: 0.5, keep: 60 });
        const nor = mode === 'nor';
        // top gate: Q = NOR(R, ~Q) / NAND(~S, ~Q); bottom gate: ~Q = NOR(S, Q) / NAND(~R, Q)
        N.signal('top', nor ? R : act(S));
        N.signal('bot', nor ? S : act(R));
        N.signal('q', 0);
        N.signal('qn', 1);
        const f = nor ? (x) => !(x[0] || x[1]) : (x) => !(x[0] && x[1]);
        N.gate('g1', f, 'q', 1);
        N.gate('g2', f, 'qn', 1);
        const W = {
          top: N.wire('top', [['g1', 0]]),
          bot: N.wire('bot', [['g2', 1]]),
          qfb: N.wire('q', [['g2', 0]]),
          qp: N.wire('q'),
          nfb: N.wire('qn', [['g1', 1]]),
          np: N.wire('qn'),
        };
        N.init();
        N.onChange = (name) => {
          if (race && (name === 'q' || name === 'qn')) race.n++;
        };
        return { N, W };
      }
      let cur = make();

      const narrow = (w) => w < 620;
      const heightFor = (w) => (narrow(w) ? SR.DH * Math.min(1, (w - 12) / SR.DW) + 128 + 150 : SR.DH * Math.min(1.15, (w - 250) / SR.DW) + 150);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null;
      function layout() {
        const nar = narrow(c.W);
        const waveH = 132;
        let s, ox, oy, panel;
        if (nar) {
          s = Math.min(1, (c.W - 12) / SR.DW, (c.H - waveH - 140) / SR.DH);
          ox = (c.W - SR.DW * s) / 2;
          oy = 4;
          panel = { x: 8, y: oy + SR.DH * s + 4, w: c.W - 16, h: 124 };
        } else {
          s = Math.min(1.15, (c.W - 250) / SR.DW, (c.H - waveH - 18) / SR.DH);
          const pw = Math.max(230, Math.min(280, c.W - SR.DW * s - 24));
          ox = Math.max(6, (c.W - SR.DW * s - pw - 14) / 2);
          oy = 6;
          panel = { x: ox + SR.DW * s + 14, y: 10, w: pw, h: SR.DH * s - 10 };
        }
        const P = (x, y) => [ox + x * s, oy + y * s];
        const M = (pts) => pts.map((p) => P(p[0], p[1]));
        L = { nar, s, P, panel, wave: { x: 8, y: c.H - waveH - 6, w: c.W - 16, h: waveH } };
        const { N, W } = cur;
        const type = mode === 'nor' ? 'NOR' : 'NAND';
        const p1 = K.pins(type, SR.g1.x, SR.g1.y, SR.g1.w, SR.g1.h, 2);
        const p2 = K.pins(type, SR.g2.x, SR.g2.y, SR.g2.w, SR.g2.h, 2);
        L.p1 = p1;
        L.p2 = p2;
        N.path(W.top, M([[SR.inX + 11, p1.ins[0][1]], p1.ins[0]]));
        N.path(W.bot, M([[SR.inX + 11, p2.ins[1][1]], p2.ins[1]]));
        const mid = (p1.out[1] + p2.out[1]) / 2;
        N.path(W.qfb, M([p1.out, [SR.fbX, p1.out[1]], [SR.fbX, mid - 20], [SR.fbX2, mid + 20], [SR.fbX2, p2.ins[0][1]], p2.ins[0]]));
        N.path(W.nfb, M([p2.out, [SR.fbX, p2.out[1]], [SR.fbX, mid + 20], [SR.fbX2, mid - 20], [SR.fbX2, p1.ins[1][1]], p1.ins[1]]));
        N.path(W.qp, M([p1.out, [SR.outX - 11, p1.out[1]]]));
        N.path(W.np, M([p2.out, [SR.outX - 11, p2.out[1]]]));
      }

      function status() {
        if (S && R) return 'forbidden';
        if (S) return 'set';
        if (R) return 'reset';
        return 'hold';
      }

      const loop = ctx.loop((dt) => {
        const { N, W } = cur;
        N.run(N.t + dt * RATE);
        // the race after releasing S = R = 1 together: break the tie after a few rounds
        if (race) {
          if (race.n >= 8 && !race.broken) {
            race.broken = true;
            // the slower gate must lag by more than the travel time of the feedback wire (0.5 τ): only then does it
            // learn that the other gate has switched before its own output changes, and the race ends
            N.gates[Math.random() < 0.5 ? 'g1' : 'g2'].delay = 1.8;
          }
          if (race.broken && race.done == null && N.idle()) {
            N.gates.g1.delay = N.gates.g2.delay = 1;
            race.done = N.t;
            race.winner = N.v('q');
          }
          if (race.done != null && N.t - race.done > 14) race = null;
        }
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H + mode;
        if (key !== lastKey || !L) {
          lastKey = key;
          layout();
        }
        const { P, s, nar } = L;
        const nor = mode === 'nor';
        const pz = s < 0.8 ? { size: 16, fs: 11, labelSize: 12 } : {};
        // wires
        N.draw(g, W.top);
        N.draw(g, W.bot);
        N.draw(g, W.qp);
        N.draw(g, W.np);
        N.draw(g, W.qfb, { dots: [1], width: 3.4 });
        N.draw(g, W.nfb, { dots: [1], width: 3.4 });
        // loop label
        const [lx, ly] = P(SR.fbX + 8, (SR.g1.y + SR.g2.y + SR.g2.h) / 2);
        if (!nar) D.label(g, 'feedback', lx, ly, { size: 11, color: t.muted, bold: true });
        const type = nor ? 'NOR' : 'NAND';
        const [g1x, g1y] = P(SR.g1.x, SR.g1.y);
        const [g2x, g2y] = P(SR.g2.x, SR.g2.y);
        K.gate(g, type, g1x, g1y, SR.g1.w * s, SR.g1.h * s, { busy: N.busy('g1') });
        K.gate(g, type, g2x, g2y, SR.g2.w * s, SR.g2.h * s, { busy: N.busy('g2') });
        // pads
        const topName = nor ? 'R' : '~S', botName = nor ? 'S' : '~R';
        K.pad(g, ...P(SR.inX, L.p1.ins[0][1]), topName, N.v('top'), Object.assign({ ring: nor ? R : S }, pz));
        K.pad(g, ...P(SR.inX, L.p2.ins[1][1]), botName, N.v('bot'), Object.assign({ ring: nor ? S : R }, pz));
        const qv = W.qp.seen, nv = W.np.seen;
        const [qx, qy] = P(SR.outX, L.p1.out[1]);
        const [nx, ny] = P(SR.outX, L.p2.out[1]);
        K.pad(g, qx, qy, '', qv, pz);
        K.pad(g, nx, ny, '', nv, pz);
        D.led(g, qx + (pz.size ? 20 : 26), qy, pz.size ? 7 : 9, !!qv);
        D.led(g, nx + (pz.size ? 20 : 26), ny, pz.size ? 7 : 9, !!nv);
        K.lbl(g, 'Q', qx, qy - 22, { align: 'center', size: 14, bold: true });
        K.lbl(g, '~Q', nx, ny - 22, { align: 'center', size: 14, bold: true });
        if (!nar) {
          D.label(g, nor ? 'reset' : 'set (active-low)', ...P(SR.inX - 30, L.p1.ins[0][1] + 24), { size: 10.5, color: t.muted });
          D.label(g, nor ? 'set' : 'reset (active-low)', ...P(SR.inX - 30, L.p2.ins[1][1] + 24), { size: 10.5, color: t.muted });
        }
        // panel: state banner + characteristic table
        const st = status();
        const pn = L.panel;
        const racing = race && race.done == null;
        const banner = racing ? ['RACING', t.bad] : { hold: ['HOLD (memory)', t.accent], set: ['SET  →  Q = 1', t.good], reset: ['RESET  →  Q = 0', t.analog], forbidden: ['NOT ALLOWED', t.bad] }[st];
        const head = nor ? ['S', 'R', 'Q⁺', 'action'] : ['~S', '~R', 'Q⁺', 'action'];
        const rows = nor
          ? [['0', '0', 'Q', 'hold'], ['0', '1', '0', 'reset'], ['1', '0', '1', 'set'], ['1', '1', '—', 'not allowed']]
          : [['1', '1', 'Q', 'hold'], ['1', '0', '0', 'reset'], ['0', '1', '1', 'set'], ['0', '0', '—', 'not allowed']];
        const hi = { hold: 0, reset: 1, set: 2, forbidden: 3 }[st];
        const colW = [34, 34, 38, Math.min(98, pn.w - 116)];
        const tw = colW.reduce((a, b) => a + b, 0);
        if (nar) {
          K.tag(g, banner[0], pn.x + pn.w / 2, pn.y + 12, banner[1], { align: 'center', size: 12 });
          K.grid(g, pn.x + (pn.w - tw) / 2, pn.y + 28, [head].concat(rows), { colW, rowH: 18, size: 11.5, headRow: true, hiRow: hi + 1, sepCols: [1], monoHead: true, hiColor: banner[1] });
        } else {
          K.tag(g, banner[0], pn.x + pn.w / 2, pn.y + 16, banner[1], { align: 'center', size: 14 });
          const ty = pn.y + 48;
          D.label(g, (nor ? 'NOR' : 'NAND') + ' latch characteristic table', pn.x + pn.w / 2, ty - 10, { align: 'center', size: 11.5, bold: true, color: t.muted });
          K.grid(g, pn.x + (pn.w - tw) / 2, ty + 4, [head].concat(rows), { colW, rowH: 22, headRow: true, hiRow: hi + 1, sepCols: [1], monoHead: true, hiColor: banner[1] });
          const qy2 = ty + 4 + 22 * 5 + 24;
          const equal = qv === nv && (st === 'forbidden' || racing); // not the brief overlap while an ordinary set or reset travels around the loop
          D.label(g, 'Q = ' + qv + '    Q̄ = ' + nv, pn.x + pn.w / 2, qy2, { align: 'center', size: 14, bold: true, mono: true, color: equal ? t.bad : t.ink });
          if (equal) D.label(g, 'Q and Q̄ are equal — not complements!', pn.x + pn.w / 2, qy2 + 20, { align: 'center', size: 11.5, bold: true, color: t.bad });
        }
        // timing
        const Sname = nor ? 'S' : '~S', Rname = nor ? 'R' : '~R';
        const span = nar ? 20 : 30;
        K.wave(g, L.wave, [
          { name: Sname, H: nor ? N.sig.bot : N.sig.top, color: t.good },
          { name: Rname, H: nor ? N.sig.top : N.sig.bot, color: t.analog },
          { name: 'Q', H: N.sig.q, color: t.digital },
          { name: '~Q', H: N.sig.qn, color: t.field },
        ], { t0: N.t - span, t1: N.t + 0.5, now: N.t, grid: 1, labelW: 40 });
        // narration
        const busy = !N.idle();
        let md;
        if (racing) {
          md = '**The race.** Both inputs were released at the same instant, so both gates see only ' + (nor ? '0s' : '1s') + ' and switch *together* — then both see a ' + (nor ? '1' : '0') + ' and switch back. In this perfectly symmetric circuit they would oscillate forever. A real latch has tiny differences in gate delay, so one side wins **at random** (here: a random delay change breaks the tie). That is why this input is forbidden.';
        } else if (race && race.done != null) {
          md = 'The race is over: one gate happened to be slightly slower, and the latch fell into **Q = ' + race.winner + '**. Run it again — you cannot predict the winner. Avoid driving both inputs active.';
        } else if (st === 'forbidden') {
          md = (nor ? '$S = R = 1$' : '$\\overline{S} = \\overline{R} = 0$') + ' is **not allowed**: both gates are forced to ' + (nor ? '0' : '1') + ', so $Q = \\overline{Q}$ — the outputs are no longer complements. Use *Both active, then release together* to see what happens when both inputs go inactive at the same instant.';
        } else if (st === 'set') {
          md = nor
            ? 'Set: $S = 1$ forces the bottom gate’s output $\\overline{Q}$ to 0. That 0 travels around the loop to the top gate, whose inputs are now both 0, so **Q becomes 1**. Release S and the loop keeps Q = 1.'
            : 'Set: $\\overline{S} = 0$ forces the top gate’s output to 1 (a NAND with any input at 0 gives 1), so **Q becomes 1**. That 1 travels around the loop to the bottom gate, whose inputs are now both 1, so $\\overline{Q}$ falls to 0. Let $\\overline{S}$ go back to 1 and the loop keeps Q = 1.';
        } else if (st === 'reset') {
          md = nor
            ? 'Reset: $R = 1$ forces the top gate’s output Q to 0. The 0 travels down the loop and makes $\\overline{Q} = 1$. **Q is now 0** and stays 0 after R is released.'
            : 'Reset: $\\overline{R} = 0$ forces the bottom gate’s output $\\overline{Q}$ to 1. That 1 travels up the loop to the top gate, whose inputs are now both 1, so **Q falls to 0** and stays 0 after $\\overline{R}$ goes back to 1.';
        } else {
          md = 'Both inputs inactive: each gate’s output depends only on the other gate’s output, so the loop simply keeps what it has — **Q = ' + qv + '**. This feedback is the whole secret of memory. Pulse S or R to change it.';
        }
        if (busy && !racing) md += ' *Watch the change travel around the loop…*';
        say(md);
        ro1.set(racing ? 'racing' : st);
        ro2.set(qv + ' / ' + nv);
        ctx.emit({ mode, S, R, Q: qv, Qn: nv, status: racing ? 'race' : st });
      });

      function apply() {
        const N = cur.N;
        if (mode === 'nor') {
          N.set('top', R);
          N.set('bot', S);
        } else {
          N.set('top', act(S));
          N.set('bot', act(R));
        }
        sTog.set(mode === 'nor' ? S : act(S));
        rTog.set(mode === 'nor' ? R : act(R));
        K.kick(loop, N);
      }
      function pulse(which) {
        if (race && race.done == null) return;
        if (which === 'S') S = 1;
        else R = 1;
        apply();
        cur.N.schedule(cur.N.t + 5, () => {
          if (which === 'S') S = 0;
          else R = 0;
          apply();
        });
      }

      /* ---- controls ---- */
      const ro1 = ctx.readout('State');
      const ro2 = ctx.readout('Q / Q̄', { color: 'var(--good)' });
      ctx.playbar(loop, {
        reset: () => {
          S = R = 0;
          race = null;
          cur = make();
          lastKey = '';
          sTog.set(act(0));
          rTog.set(act(0));
        },
      });
      ctx.segmented({
        label: 'Gates',
        options: [['nor', 'NOR latch'], ['nand', 'NAND latch']],
        value: mode,
        onChange: (v) => {
          mode = v;
          S = R = 0;
          race = null;
          cur = make();
          lastKey = '';
          sTog.querySelector('.ctl-label').textContent = mode === 'nor' ? 'S (set)' : 'S̄ (set, active-low)';
          rTog.querySelector('.ctl-label').textContent = mode === 'nor' ? 'R (reset)' : 'R̄ (reset, active-low)';
          sTog.set(act(0));
          rTog.set(act(0));
          loop.redraw();
        },
      });
      const grp = ctx.group('Inputs');
      const sTog = K.toggle(grp, {
        label: mode === 'nor' ? 'S (set)' : 'S̄ (set, active-low)',
        value: act(S),
        onChange: (v) => {
          if (race && race.done == null) return sTog.set(act(S));
          S = mode === 'nor' ? (v ? 1 : 0) : v ? 0 : 1;
          apply();
        },
      });
      const rTog = K.toggle(grp, {
        label: mode === 'nor' ? 'R (reset)' : 'R̄ (reset, active-low)',
        value: act(R),
        onChange: (v) => {
          if (race && race.done == null) return rTog.set(act(R));
          R = mode === 'nor' ? (v ? 1 : 0) : v ? 0 : 1;
          apply();
        },
      });
      const grp2 = ctx.group('Try');
      K.button(grp2, 'Pulse S', () => pulse('S'));
      K.button(grp2, 'Pulse R', () => pulse('R'));
      K.button(grp2, 'Both active, then release together', () => {
        if (race && race.done == null) return;
        S = R = 1;
        apply();
        const N = cur.N;
        N.schedule(N.t + 5, () => {
          S = R = 0;
          race = { n: 0, broken: false, done: null };
          apply();
        });
        if (!loop.running) loop.play(); // the race only makes sense animated
      });

      return {
        state: () => ({ mode, S, R, Q: cur.W.qp.seen, Qn: cur.W.np.seen, status: race && race.done == null ? 'race' : status() }),
        set(p) {
          if (p.S != null) S = p.S ? 1 : 0;
          if (p.R != null) R = p.R ? 1 : 0;
          apply();
        },
      };
    },
  });

  /* =====================================================================
   * d-flip-flop — master–slave D flip-flop vs a gated D latch
   * ===================================================================== */
  function dfGeo(nar) {
    return nar
      ? { DW: 436, DH: 246, dIn: [22, 92], clk: [22, 226], qOut: [400, 92], y: 92, br: 46, box: [40, 16, 384, 238],
          m: { x: 64, y: 46, w: 132, h: 122 }, sl: { x: 234, y: 46, w: 132, h: 122 }, one: { x: 150, y: 46, w: 132, h: 122 },
          inv: { x: 70, y: 186, w: 34, h: 20 } }
      : { DW: 640, DH: 252, dIn: [40, 92], clk: [40, 226], qOut: [604, 92], y: 92, br: 100, box: [96, 16, 580, 244],
          m: { x: 136, y: 46, w: 156, h: 124 }, sl: { x: 352, y: 46, w: 156, h: 124 }, one: { x: 244, y: 46, w: 156, h: 124 },
          inv: { x: 128, y: 186, w: 38, h: 22 } };
  }

  EL.sim('d-flip-flop', {
    title: 'Inside an edge-triggered D flip-flop',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'A D flip-flop built from a master and a slave latch. See which latch is transparent in each clock phase and why Q changes only at the rising edge — compared with a plain gated D latch.',
    howto:
      '* **Flip-flop mode:** while CLK = 0 the *master* latch is transparent and the *slave* holds; while CLK = 1 it is the other way around. The value of D just before the rising edge is trapped in the master and passed to Q.\n' +
      '* **Latch mode:** a single gated D latch. While EN (= CLK) is 1, Q follows D — every wiggle.\n' +
      '* Turn off *auto clock* to clock by hand, and toggle D whenever you like. The shaded bands around each rising edge are the setup and hold window: D should not change there.',
    defaults: { mode: 'ff' },
    create(root, params, ctx) {
      const RATE = 3.2, HP = 4, SETUP = 0.8, HOLD = 0.4;
      let mode = params.mode === 'latch' ? 'latch' : 'ff';
      let auto = true, autoD = true;
      let Dv = 1;
      let nextEdge = HP, nextD = 6.3, fallAt = Infinity;
      let edges = 0;
      let lastKey = '';
      const say = K.narrator(ctx);

      function make() {
        const N = K.net({ wireDelay: 0.25, keep: 60 });
        N.signal('d', Dv);
        N.signal('clk', 0);
        N.signal('nclk', 1);
        N.signal('qm', 0);
        N.signal('q', 0);
        const latch = (x, prev) => (x[1] ? x[0] : prev);
        const W = {};
        if (mode === 'ff') {
          N.gate('inv', (x) => !x[0], 'nclk', 0.25);
          N.gate('m', latch, 'qm', 0.35);
          N.gate('s', latch, 'q', 0.35);
          W.d = N.wire('d', [['m', 0]]);
          W.ninv = N.wire('clk', [['inv', 0]]);
          W.sen = N.wire('clk', [['s', 1]]);
          W.men = N.wire('nclk', [['m', 1]]);
          W.qm = N.wire('qm', [['s', 0]]);
          W.q = N.wire('q');
        } else {
          N.gate('s', latch, 'q', 0.35);
          W.d = N.wire('d', [['s', 0]]);
          W.sen = N.wire('clk', [['s', 1]]);
          W.q = N.wire('q');
        }
        N.init();
        return { N, W };
      }
      let cur = make();

      const narrow = (w) => w < 620;
      const heightFor = (w) => {
        const G = dfGeo(narrow(w));
        return G.DH * Math.min(1.3, (w - 12) / G.DW) + (mode === 'ff' ? 140 : 116) + 8;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null;
      function layout() {
        const nar = narrow(c.W);
        const waveH = mode === 'ff' ? 136 : 110;
        const DF = dfGeo(nar);
        const s = Math.min(1.3, (c.W - 12) / DF.DW, (c.H - waveH - 14) / DF.DH);
        const ox = (c.W - DF.DW * s) / 2, oy = 4;
        const P = (x, y) => [ox + x * s, oy + y * s];
        const M = (pts) => pts.map((p) => P(p[0], p[1]));
        L = { nar, s, P, DF, wave: { x: 8, y: c.H - waveH - 6, w: c.W - 16, h: waveH } };
        const { N, W } = cur;
        const y = DF.y;
        if (mode === 'ff') {
          const m = DF.m, sl = DF.sl, inv = DF.inv;
          const mEn = m.x + m.w / 2, sEn = sl.x + sl.w / 2;
          N.path(W.d, M([[DF.dIn[0] + 11, y], [m.x, y]]));
          N.path(W.qm, M([[m.x + m.w, y], [sl.x, y]]));
          N.path(W.q, M([[sl.x + sl.w, y], [DF.qOut[0] - 11, y]]));
          N.path(W.sen, M([[DF.clk[0] + 11, DF.clk[1]], [sEn, DF.clk[1]], [sEn, sl.y + sl.h]]));
          N.path(W.ninv, M([[DF.clk[0] + 11, DF.clk[1]], [DF.br, DF.clk[1]], [DF.br, inv.y + inv.h / 2], [inv.x, inv.y + inv.h / 2]]));
          N.path(W.men, M([[inv.x + inv.w, inv.y + inv.h / 2], [mEn, inv.y + inv.h / 2], [mEn, m.y + m.h]]));
        } else {
          const o = DF.one;
          N.path(W.d, M([[DF.dIn[0] + 11, y], [o.x, y]]));
          N.path(W.q, M([[o.x + o.w, y], [DF.qOut[0] - 11, y]]));
          N.path(W.sen, M([[DF.clk[0] + 11, DF.clk[1]], [o.x + o.w / 2, DF.clk[1]], [o.x + o.w / 2, o.y + o.h]]));
        }
      }

      /** One latch drawn as a switch feeding a storage loop. */
      function drawLatch(t, box, name, enText, inV, enV, outV, busy, phase) {
        const { P, s, nar, DF } = L;
        const [x, y] = P(box.x, box.y);
        const w = box.w * s, h = box.h * s;
        const open = !!enV;
        g.save();
        if (open) {
          g.shadowColor = t.accent;
          g.shadowBlur = 14;
        }
        K.panel(g, x, y, w, h, { fill: open ? K.rgba(t.accent, t.dark ? 0.16 : 0.08) : t.panel, stroke: open ? t.accent : t.ink, lw: 2.2, r: 10 });
        g.restore();
        D.label(g, name, x + w / 2, y + 13 * Math.max(0.8, s), { align: 'center', size: nar ? 10.5 : 12, bold: true, color: t.muted });
        const yy = P(0, DF.y)[1];
        const sw0 = x + w * 0.2, sw1 = x + w * 0.42;
        const cellX = x + w * 0.52, cellW = w * 0.3, cellH = Math.max(22, 34 * s);
        // input lead and switch
        K.wire(g, [[x, yy], [sw0, yy]], inV);
        D.dot(g, sw0, yy, 3.5, K.lc(inV));
        D.dot(g, sw1, yy, 3.5, K.lc(open ? inV : outV));
        g.save();
        g.strokeStyle = open ? K.lc(inV) : t.muted;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(sw0, yy);
        if (open) g.lineTo(sw1, yy);
        else g.lineTo(sw0 + (sw1 - sw0) * 0.86, yy - (sw1 - sw0) * 0.55);
        g.stroke();
        g.restore();
        K.wire(g, [[sw1, yy], [cellX, yy]], open ? inV : outV);
        // storage cell with its keep-alive loop
        const cy = yy;
        g.save();
        D.roundRect(g, cellX, cy - cellH / 2, cellW, cellH, 7);
        g.fillStyle = outV ? K.rgba(t.high, t.dark ? 0.24 : 0.15) : t.bg;
        g.fill();
        g.strokeStyle = outV ? t.high : t.line;
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
        D.label(g, String(outV), cellX + cellW / 2, cy + 0.5, { align: 'center', size: nar ? 13 : 15, bold: true, mono: true, color: outV ? t.high : t.muted });
        if (!open) {
          // circulating arrow: the bit keeps itself alive through feedback
          const rx = cellW * 0.62, ry = cellH * 0.85;
          g.save();
          g.strokeStyle = t.warn;
          g.lineWidth = 1.8;
          g.setLineDash([5, 4]);
          g.lineDashOffset = -phase * 14;
          g.beginPath();
          g.ellipse(cellX + cellW / 2, cy, rx, ry, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        K.wire(g, [[cellX + cellW, yy], [x + w, yy]], outV);
        if (open) {
          K.march(g, [[x, yy], [cellX, yy]], phase * 30, { spacing: 22, r: 2.4 });
          K.march(g, [[cellX + cellW, yy], [x + w, yy]], phase * 30, { spacing: 22, r: 2.4 });
        }
        // state tag + enable label
        K.tag(g, open ? 'TRANSPARENT' : 'HOLDING', x + w / 2, y + h - 30 * Math.max(0.75, s), open ? t.accent : t.warn, { align: 'center', size: nar ? 9.5 : 11 });
        // "EN = CLK"; K.lbl draws the overbar only for a name that starts with ~, so the name is drawn on its own
        const eo = { size: 11, bold: true, color: t.muted };
        K.lbl(g, enText, x + w / 2 + 8 + D.label(g, 'EN = ', x + w / 2 + 8, y + h + 12, eo), y + h + 12, eo);
        if (busy >= 0) K.ring(g, x + w - 12, y + 12, 5, busy);
      }

      let phase = 0;
      let lastEdgeT = -100;
      const loop = ctx.loop((dt) => {
        phase += dt;
        advance(cur.N.t + dt * RATE);
        draw();
      });
      /** Run the clock / data generators and the circuit up to time `target`. */
      function advance(target) {
        const N = cur.N;
        for (;;) {
          let tn = Infinity, what = null;
          if (auto && nextEdge <= target) { tn = nextEdge; what = 'edge'; }
          if (!auto && fallAt <= target && fallAt < tn) { tn = fallAt; what = 'fall'; }
          if (autoD && nextD <= target && nextD < tn) { tn = nextD; what = 'd'; }
          if (!what) break;
          N.run(tn);
          if (what === 'edge') {
            const v = N.v('clk') ^ 1;
            setClk(v);
            nextEdge += HP;
          } else if (what === 'fall') {
            fallAt = Infinity;
            setClk(0);
          } else {
            setD(Dv ^ 1, true);
            scheduleD();
          }
        }
        N.run(target);
      }
      /** After a manual input: animate, or (reduced motion, paused) jump straight to the result. */
      function nudge() {
        if (loop.running) return;
        if (EL.settings.get('motion') === 'reduced') {
          for (let k = 0; k < 400 && (fallAt !== Infinity || !cur.N.idle()); k++) advance(cur.N.t + 0.25);
          loop.redraw();
        } else loop.play();
      }

      function scheduleD() {
        const N = cur.N;
        let tn = N.t + 3 + Math.random() * 5;
        if (auto) {
          // keep clear of the setup/hold window around rising edges (most of the time)
          for (let k = 0; k < 3; k++) {
            const r = nextRise();
            for (let e = r; e < tn + 2 * HP; e += 2 * HP) if (tn > e - SETUP - 0.3 && tn < e + HOLD + 0.3) tn = e + HOLD + 0.6;
          }
        }
        nextD = tn;
      }
      const nextRise = () => (cur.N.v('clk') ? nextEdge + HP : nextEdge);
      function setClk(v) {
        cur.N.set('clk', v);
        if (v) {
          edges++;
          lastEdgeT = cur.N.t;
        }
        clkTog.set(v);
      }
      function setD(v, fromAuto) {
        Dv = v ? 1 : 0;
        cur.N.set('d', Dv);
        dTog.set(Dv);
        if (!fromAuto) nudge();
      }

      function violations(N, t0, t1) {
        const out = [];
        N.sig.clk.h.forEach(([te, v]) => {
          if (v !== 1 || te < t0 - 2 || te > t1 + 2 || !isFinite(te)) return;
          const bad = N.sig.d.h.some(([td]) => td > te - SETUP && td < te + HOLD);
          out.push({ te, bad });
        });
        return out;
      }

      function draw() {
        const { N, W } = cur;
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H + mode;
        if (key !== lastKey || !L) {
          lastKey = key;
          layout();
        }
        const { P, s, nar, DF } = L;
        const pz = s < 0.8 || nar ? { size: 18, fs: 11.5, labelSize: 12, side: 'above' } : {};
        // outline of the flip-flop
        if (mode === 'ff') {
          const b = DF.box;
          const [ox1, oy1] = P(b[0], b[1]);
          K.panel(g, ox1, oy1, (b[2] - b[0]) * s, (b[3] - b[1]) * s, { fill: 'rgba(0,0,0,0)', stroke: t.muted, dash: [6, 5], r: 12 });
          D.label(g, nar ? 'D flip-flop' : 'positive-edge-triggered D flip-flop', ...P(b[0] + 10, b[1] + 12), { size: nar ? 10 : 11, bold: true, color: t.muted });
        }
        // wires
        Object.values(W).forEach((w) => N.draw(g, w, { dots: w === W.ninv ? [1] : [] }));
        if (mode === 'ff') {
          const [ix, iy] = P(DF.inv.x, DF.inv.y);
          K.gate(g, 'NOT', ix, iy, DF.inv.w * s, DF.inv.h * s, { busy: N.busy('inv') });
          drawLatch(t, DF.m, nar ? 'MASTER' : 'MASTER LATCH', '~CLK', W.d.seen, W.men.seen, N.v('qm'), N.busy('m'), phase);
          drawLatch(t, DF.sl, nar ? 'SLAVE' : 'SLAVE LATCH', 'CLK', W.qm.seen, W.sen.seen, N.v('q'), N.busy('s'), phase);
          const [lx, ly] = P((DF.m.x + DF.m.w + DF.sl.x) / 2, DF.y - 12);
          K.lbl(g, 'Qm', lx, ly, { align: 'center', size: 11, bold: true, color: t.muted });
        } else {
          drawLatch(t, DF.one, 'GATED D LATCH', 'CLK', W.d.seen, W.sen.seen, N.v('q'), N.busy('s'), phase);
        }
        K.pad(g, ...P(...DF.dIn), 'D', N.v('d'), Object.assign({ ring: true }, pz));
        K.pad(g, ...P(...DF.clk), mode === 'ff' ? 'CLK' : 'EN', N.v('clk'), Object.assign({ ring: true }, pz));
        const [qx, qy] = P(...DF.qOut);
        K.pad(g, qx, qy, '', W.q.seen, pz);
        D.led(g, qx + (pz.size ? 19 : 24), qy, pz.size ? 7 : 9, !!W.q.seen);
        D.label(g, 'Q', qx, qy - (pz.size ? 19 : 22), { align: 'center', size: 14, bold: true });
        // timing
        const span = nar ? 20 : 34;
        const t0 = N.t - span, t1 = N.t + 0.6;
        const rows = [{ name: mode === 'ff' ? 'CLK' : 'EN', H: N.sig.clk, color: t.muted }, { name: 'D', H: N.sig.d, color: t.digital }];
        if (mode === 'ff') rows.push({ name: 'Qm', H: N.sig.qm, color: t.field });
        rows.push({ name: 'Q', H: N.sig.q, color: t.good });
        const vio = mode === 'ff' ? violations(N, t0, t1) : [];
        const shade = vio.map((e) => ({ a: e.te - SETUP, b: e.te + HOLD, color: e.bad ? K.rgba(t.bad, 0.28) : K.rgba(t.warn, 0.14) }));
        if (mode === 'latch') {
          N.sig.clk.h.forEach(([ta, v], i) => {
            if (!v) return;
            const tb = i + 1 < N.sig.clk.h.length ? N.sig.clk.h[i + 1][0] : N.t;
            shade.push({ a: ta, b: tb, color: K.rgba(t.accent, 0.1) });
          });
        }
        const map = K.wave(g, L.wave, rows, { t0, t1, now: N.t, grid: HP, labelW: 42, shade });
        // rising-edge arrows on the clock row
        if (mode === 'ff') {
          g.save();
          g.beginPath();
          g.rect(map.x0, L.wave.y, map.w, L.wave.h);
          g.clip();
          vio.forEach((e) => {
            const xx = map.X(e.te);
            const yTop = L.wave.y + map.rowH * 0.24;
            g.fillStyle = e.bad ? t.bad : t.ink;
            g.beginPath();
            g.moveTo(xx, yTop + 2);
            g.lineTo(xx - 4.5, yTop + 10);
            g.lineTo(xx + 4.5, yTop + 10);
            g.closePath();
            g.fill();
          });
          g.restore();
        }
        // narration
        const clk = N.v('clk');
        const recent = mode === 'ff' && N.t - lastEdgeT < 2.2 && clk;
        const lastBad = vio.length && vio[vio.length - 1].bad && N.t - vio[vio.length - 1].te < HP * 2;
        let md;
        if (mode === 'ff') {
          if (lastBad) md = '**Timing violation!** D changed inside the setup/hold window of the last rising edge (red band). Which value got trapped now depends on tiny gate delays — a real flip-flop could even go *metastable*. That is why datasheets give setup and hold times.';
          else if (recent) md = '**Rising edge!** The master has just closed, trapping the value D had a moment before the edge (**' + N.v('qm') + '**), and the slave opened to pass it to Q. Until the next rising edge, Q cannot change.';
          else if (clk) md = 'CLK = 1: the master **holds** what it captured at the edge; the slave is **transparent** and simply copies it to Q. Change D now — nothing happens to Q.';
          else md = 'CLK = 0: the master is **transparent** and follows D; the slave **holds**, so Q keeps its value. Whatever D is just before the next rising edge is what will be captured.';
        } else {
          md = clk
            ? 'EN = 1: the latch is **transparent** — Q follows every change of D (blue bands on the trace). That is level-sensitive behavior.'
            : 'EN = 0: the latch **holds** the last value D had while EN was high. Compare with the flip-flop: a latch listens during the whole high phase, not just at an edge.';
        }
        say(md);
        ro1.set(String(N.v('clk')));
        ro2.set(String(W.q.seen));
        ro3.set(String(edges));
        ctx.emit({ mode, D: Dv, CLK: clk, Q: W.q.seen, Qm: N.v('qm'), edges });
      }

      /* ---- controls ---- */
      const ro1 = ctx.readout('CLK');
      const ro2 = ctx.readout('Q', { color: 'var(--good)' });
      const ro3 = ctx.readout('Rising edges');
      // in latch mode the clock pad is the latch's enable: name the readouts as the drawing does
      const roLabels = () => {
        ro1.label(mode === 'ff' ? 'CLK' : 'EN');
        ro3.label(mode === 'ff' ? 'Rising edges' : 'EN pulses');
      };
      roLabels();
      ctx.playbar(loop, {
        reset: () => {
          cur = make();
          nextEdge = HP;
          fallAt = Infinity;
          edges = 0;
          lastEdgeT = -100;
          scheduleD();
          lastKey = '';
          clkTog.set(0);
        },
      });
      ctx.segmented({
        label: 'Circuit',
        options: [['ff', 'D flip-flop'], ['latch', 'Gated D latch']],
        value: mode,
        onChange: (v) => {
          mode = v;
          roLabels();
          cur = make();
          nextEdge = HP;
          fallAt = Infinity;
          edges = 0;
          lastEdgeT = -100;
          scheduleD();
          lastKey = '';
          clkTog.set(0);
          c.fit();
          loop.redraw();
        },
      });
      const grp = ctx.group('Data');
      const dTog = K.toggle(grp, { label: 'D', value: Dv, onChange: (v) => { autoD = false; autoDTog.set(false); setD(v ? 1 : 0); } });
      const autoDTog = K.toggle(grp, { label: 'Change D at random', value: autoD, onChange: (v) => { autoD = v; if (v) scheduleD(); } });
      const cg = ctx.group('Clock');
      const autoTog = K.toggle(cg, {
        label: 'Auto clock',
        value: auto,
        onChange: (v) => {
          auto = v;
          if (v) nextEdge = cur.N.t + 1;
          else if (cur.N.v('clk')) fallAt = nextEdge;
          nudge();
        },
      });
      const clkTog = K.toggle(cg, {
        label: 'CLK level',
        value: 0,
        onChange: (v) => {
          if (auto) {
            auto = false;
            autoTog.set(false);
          }
          fallAt = Infinity;
          setClk(v ? 1 : 0);
          nudge();
        },
      });
      K.button(cg, 'Clock pulse', () => {
        if (auto) {
          auto = false;
          autoTog.set(false);
        }
        if (cur.N.v('clk')) return;
        setClk(1);
        fallAt = cur.N.t + HP * 0.6;
        nudge();
      });
      scheduleD();

      return {
        state: () => ({ mode, D: Dv, CLK: cur.N.v('clk'), Q: cur.W.q.seen, Qm: cur.N.v('qm'), edges, auto }),
        set(p) {
          if (p.auto != null) {
            auto = !!p.auto;
            autoTog.set(auto);
          }
          if (p.D != null) {
            autoD = false;
            autoDTog.set(false);
            setD(p.D);
          }
        },
      };
    },
  });

  /* =====================================================================
   * counter-sim — 4-bit counter: ripple vs synchronous, up/down, modulo-N
   * ===================================================================== */
  function counterGeo(nar, rip) {
    const G = nar
      ? { DW: 470, bx0: 50, pitch: 100, bw: 60, bh: 74, boxY: 132, andW: 22, andH: 24, andY: 94, chainY: 82, clrY: 226, busY: 244, detW: 40 }
      : { DW: 790, bx0: 96, pitch: 150, bw: 92, bh: 92, boxY: 136, andW: 34, andH: 32, andY: 90, chainY: 76, clrY: 254, busY: 272, detW: 84 };
    // ripple: no AND gates above the chain, so move everything up; synchronous: a little more headroom
    ['boxY', 'andY', 'chainY', 'clrY', 'busY'].forEach((k) => (G[k] += rip ? -40 : 12));
    G.bx = (i) => G.bx0 + i * G.pitch;
    G.tY = G.boxY + G.bh * 0.24;
    G.cY = G.boxY + G.bh * 0.76;
    G.botY = G.boxY + G.bh;
    G.detX = G.bx(3) + G.bw + (nar ? 14 : 34);
    G.det = { x: G.detX, y: G.boxY + G.bh * 0.18, w: G.detW, h: G.bh * 0.64 };
    G.DH = rip ? G.clrY + 10 : G.busY + 12;
    G.and = (k) => {
      const gap = G.pitch - G.bw;
      const x = G.bx(k - 1) + G.bw + (gap - G.andW) / 2 + (nar ? 2 : 4);
      return { x, y: G.andY, w: G.andW, h: G.andH, p: K.pins('AND', x, G.andY, G.andW, G.andH, 2) };
    };
    return G;
  }

  EL.sim('counter-sim', {
    title: 'A 4-bit counter built from flip-flops',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Four T flip-flops wired as a ripple or synchronous counter. Count up or down, cut the sequence short with a modulo-N reset, and read frequency division and ripple delays off the timing diagram.',
    howto:
      '* **Ripple:** only FF₀ sees the clock; each later flip-flop is clocked by the one before it, so changes ripple down the chain (look at the staggered edges).\n' +
      '* **Synchronous:** all flip-flops share the clock, and AND gates decide which ones toggle. Everything changes together.\n' +
      '* **Modulus:** a detector resets the count early. In ripple mode it uses an asynchronous clear — watch for the brief glitch state. In synchronous mode the reset happens on a clock edge.\n' +
      '* Each stage halves the frequency: Q₀ is f/2, Q₁ f/4, Q₂ f/8, Q₃ f/16.',
    defaults: { mode: 'ripple', dir: 'up', modN: 16 },
    create(root, params, ctx) {
      const RATE = 4, HP = 3, FFD = 0.75;
      let mode = params.mode === 'sync' ? 'sync' : 'ripple';
      let dir = params.dir === 'down' ? 'down' : 'up';
      let modN = Math.max(2, Math.min(16, params.modN || 16));
      let auto = true;
      let nextEdge = HP, fallAt = Infinity, pending = 0, pulseOK = 0;
      let clocks = 0, wraps = 0, maxSeen = 0, lastSettled = 0, startCount = 0;
      let lastKey = '';
      let countH = K.hist(0);
      let flash = [-9, -9, -9, -9];
      const say = K.narrator(ctx);

      const effN = () => (mode === 'ripple' && dir === 'down' ? 16 : modN);

      function make(count) {
        const N = K.net({ wireDelay: 0.25, keep: 50 });
        const n = effN();
        const ldv = (i) => (dir === 'down' && n < 16 ? ((n - 1) >> i) & 1 : 0);
        N.signal('clk', 0);
        N.signal('rst', 0);
        for (let i = 0; i < 4; i++) {
          N.signal('q' + i, (count >> i) & 1);
          N.signal('nq' + i, ((count >> i) & 1) ^ 1);
        }
        const W = { clk: [], t: [], chain: [], src: [], rst: [] };
        for (let i = 0; i < 4; i++) {
          if (mode === 'ripple') {
            N.gate('ff' + i, (x, prev, G) => {
              const clkv = x[0] | 0;
              const rise = G.mem === 0 && clkv === 1;
              G.mem = clkv;
              if (x[2]) return G.ldv;
              return rise ? prev ^ 1 : prev;
            }, 'q' + i, FFD);
          } else {
            N.gate('ff' + i, (x, prev, G) => {
              const clkv = x[0] | 0;
              const rise = G.mem === 0 && clkv === 1;
              G.mem = clkv;
              if (!rise) return prev;
              if (x[2]) return G.ldv;
              return (i === 0 ? 1 : x[1]) ? prev ^ 1 : prev;
            }, 'q' + i, FFD);
          }
          N.gates['ff' + i].ldv = ldv(i); // value loaded by CLR / synchronous reset
          N.gate('nq' + i, (x) => !x[0], 'nq' + i, 0.01);
          N.wire('q' + i, [['nq' + i, 0]], { delay: 0 });
        }
        const src = (i) => (dir === 'up' ? 'q' + i : 'nq' + i);
        // ripple: clk[i] is CLK for FF0, else Q̄(i−1) (up) or Q(i−1) (down)
        // sync:   one clock bus; T1 = src0, T2 = src0·src1, T3 = T2·src2
        if (mode === 'ripple') {
          W.clk[0] = N.wire('clk', [['ff0', 0]]);
          for (let i = 1; i < 4; i++) W.clk[i] = N.wire(dir === 'up' ? 'nq' + (i - 1) : 'q' + (i - 1), [['ff' + i, 0]]);
        } else {
          // a clock tree is designed so that the edge reaches every flip-flop at the same moment
          for (let i = 0; i < 4; i++) W.clk[i] = N.wire('clk', [['ff' + i, 0]], { delay: 0.3 });
          N.signal('t2', 0);
          N.signal('t3', 0);
          N.gate('and2', (x) => x[0] & x[1], 't2', 0.6);
          N.gate('and3', (x) => x[0] & x[1], 't3', 0.6);
          W.t[1] = N.wire(src(0), [['ff1', 1]]);
          W.chain[2] = N.wire(src(0), [['and2', 0]]);
          W.src[2] = N.wire(src(1), [['and2', 1]]);
          W.t[2] = N.wire('t2', [['ff2', 1]]);
          W.chain[3] = N.wire('t2', [['and3', 0]]);
          W.src[3] = N.wire(src(2), [['and3', 1]]);
          W.t[3] = N.wire('t3', [['ff3', 1]]);
        }
        // modulo-N detector
        if (n < 16) {
          N.gate('det', (x) => {
            const v = x[0] | (x[1] << 1) | (x[2] << 2) | (x[3] << 3);
            if (mode === 'ripple') return v === n;
            return dir === 'up' ? v === n - 1 : v === 0;
          }, 'rst', mode === 'ripple' ? 0.3 : 0.5);
          // ripple: the clear pulse must be over before the next clock edge reaches FF0, or that edge is lost
          // (mod 8 is the tight case: the count 8 only appears after all four stages have rippled)
          for (let i = 0; i < 4; i++) N.wire('q' + i, [['det', i]], { delay: mode === 'ripple' ? 0.1 : 0.2 });
          for (let i = 0; i < 4; i++) W.rst[i] = N.wire('rst', [['ff' + i, 2]]);
        }
        N.init();
        N.onChange = (name, v) => {
          if (/^q\d$/.test(name)) {
            const i = Number(name[1]);
            flash[i] = N.t;
            // several bits changing at the same instant form one step on the count trace
            const h = countH.h, last = h[h.length - 1], val = value(N);
            if (last[0] === N.t && h.length > 1) {
              last[1] = val;
              countH.v = val;
              if (h[h.length - 2][1] === val) h.pop();
            } else K.push(countH, N.t, val, 50);
          }
        };
        return { N, W };
      }
      const value = (N) => N.v('q0') | (N.v('q1') << 1) | (N.v('q2') << 2) | (N.v('q3') << 3);
      let cur = make(0);

      const narrow = (w) => w < 640;
      const heightFor = (w) => {
        const G = counterGeo(narrow(w), mode === 'ripple');
        return G.DH * Math.min(1.05, (w - 12) / G.DW) + 168;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null;
      function layout() {
        const nar = narrow(c.W);
        const G = counterGeo(nar, mode === 'ripple');
        const waveH = 152;
        const s = Math.min(1.05, (c.W - 12) / G.DW, (c.H - waveH - 14) / G.DH);
        const ox = (c.W - G.DW * s) / 2, oy = 4;
        const P = (x, y) => [ox + x * s, oy + y * s];
        const M = (pts) => pts.map((p) => P(p[0], p[1]));
        L = { nar, s, P, G, wave: { x: 8, y: c.H - waveH - 6, w: c.W - 16, h: waveH } };
        const { N, W } = cur;
        const clkPad = [nar ? 18 : 34, mode === 'ripple' ? G.cY : G.busY];
        L.clkPad = clkPad;
        const pinOut = (i, up) => [G.bx(i) + G.bw, up ? G.tY : G.cY];
        if (mode === 'ripple') {
          N.path(W.clk[0], M([[clkPad[0] + 11, G.cY], [G.bx(0), G.cY]]));
          for (let i = 1; i < 4; i++) {
            const rx = G.bx(i - 1) + G.bw + (G.pitch - G.bw) * 0.3;
            if (dir === 'up') N.path(W.clk[i], M([pinOut(i - 1, false), [G.bx(i), G.cY]]));
            else N.path(W.clk[i], M([pinOut(i - 1, true), [rx, G.tY], [rx, G.cY], [G.bx(i), G.cY]]));
          }
        } else {
          for (let i = 0; i < 4; i++) {
            const bxl = G.bx(i) - (nar ? 8 : 12);
            N.path(W.clk[i], M([[clkPad[0] + 11, G.busY], [bxl, G.busY], [bxl, G.cY], [G.bx(i), G.cY]]));
          }
          const up = dir === 'up';
          const rise = (i) => G.bx(i) + G.bw + (nar ? 3 : 4);
          // T1 = src0
          N.path(W.t[1], M([pinOut(0, up), [rise(0), pinOut(0, up)[1]], [rise(0), G.tY], [G.bx(1), G.tY]]));
          for (let k = 2; k <= 3; k++) {
            const A = G.and(k);
            const drop = A.x - (nar ? 4 : 7);
            if (k === 2) N.path(W.chain[2], M([pinOut(0, up), [rise(0), pinOut(0, up)[1]], [rise(0), G.chainY], [drop, G.chainY], [drop, A.p.ins[0][1]], A.p.ins[0]]));
            else {
              const A2 = G.and(2);
              const jx = A2.x + A2.w + (nar ? 2 : 3);
              N.path(W.chain[3], M([A2.p.out, [jx, A2.p.out[1]], [jx, G.chainY], [drop, G.chainY], [drop, A.p.ins[0][1]], A.p.ins[0]]));
            }
            N.path(W.src[k], M([pinOut(k - 1, up), [rise(k - 1), pinOut(k - 1, up)[1]], [rise(k - 1), A.p.ins[1][1]], A.p.ins[1]]));
            const tx = G.bx(k) - (nar ? 3 : 5);
            N.path(W.t[k], M([A.p.out, [tx, A.p.out[1]], [tx, G.tY], [G.bx(k), G.tY]]));
          }
        }
        if (W.rst.length) {
          const dx = G.det.x + G.det.w / 2;
          for (let i = 0; i < 4; i++) {
            const px = G.bx(i) + G.bw / 2;
            N.path(W.rst[i], M([[dx, G.det.y + G.det.h], [dx, G.clrY], [px, G.clrY], [px, G.botY]]));
          }
        }
      }

      function tick(target) {
        const N = cur.N;
        for (;;) {
          let tn = Infinity, what = null;
          if (auto && nextEdge <= target) { tn = nextEdge; what = 'auto'; }
          if (!auto && fallAt <= target && fallAt < tn) { tn = fallAt; what = 'fall'; }
          // a queued pulse waits until the counter has settled: fired sooner, it would reach the toggle chain of the
          // synchronous counter (or the clear of the ripple counter) before the last one has finished, and miscount
          if (!auto && pending > 0 && N.v('clk') === 0 && fallAt === Infinity && N.idle() && Math.max(pulseOK, N.t) <= target && Math.max(pulseOK, N.t) < tn) { tn = Math.max(pulseOK, N.t); what = 'pulse'; }
          if (!what) break;
          N.run(tn);
          if (what === 'auto') {
            const v = N.v('clk') ^ 1;
            N.set('clk', v);
            if (v) clocks++;
            nextEdge += HP;
          } else if (what === 'fall') {
            N.set('clk', 0);
            fallAt = Infinity;
            pulseOK = N.t + 0.5;
          } else {
            N.set('clk', 1);
            clocks++;
            pending--;
            fallAt = N.t + HP * 0.5;
          }
        }
        N.run(target);
        // settled bookkeeping
        if (N.idle()) {
          const v = value(N);
          if (v !== lastSettled) {
            if ((dir === 'up' && v < lastSettled) || (dir === 'down' && v > lastSettled)) wraps++;
            lastSettled = v;
            maxSeen = Math.max(maxSeen, v);
          }
        }
      }

      const loop = ctx.loop((dt) => {
        tick(cur.N.t + dt * RATE);
        draw();
      });
      /** After a manual input: animate, or (reduced motion, paused) jump straight to the result. */
      function nudge() {
        if (loop.running) return;
        if (EL.settings.get('motion') === 'reduced') {
          for (let k = 0; k < 2000 && (pending > 0 || fallAt !== Infinity || !cur.N.idle()); k++) tick(cur.N.t + 0.25);
          loop.redraw();
        } else loop.play();
      }

      function drawFF(t, i) {
        const { N } = cur;
        const { P, s, G, nar } = L;
        const [x, y] = P(G.bx(i), G.boxY);
        const w = G.bw * s, h = G.bh * s;
        const q = N.v('q' + i);
        const fl = Math.max(0, 1 - (N.t - flash[i]) / 1.6);
        const busy = N.busy('ff' + i);
        g.save();
        if (busy >= 0 || fl > 0) {
          g.shadowColor = t.glow;
          g.shadowBlur = 16 * Math.max(fl, busy >= 0 ? 1 : 0);
        }
        K.panel(g, x, y, w, h, { fill: busy >= 0 ? K.rgba(t.glow, 0.32) : fl > 0 ? K.rgba(t.glow, 0.25 * fl) : t.panel, stroke: t.ink, lw: 2.2, r: 8 });
        g.restore();
        if (busy >= 0) K.ring(g, x + w - 10, y + 10, 4.5, busy);
        const fs = nar ? 9 : 11;
        D.label(g, 'FF' + sub(i), x + w / 2, y - 10, { align: 'center', size: nar ? 10.5 : 12.5, bold: true, color: t.muted });
        const tY = P(0, G.tY)[1], cY = P(0, G.cY)[1];
        D.label(g, 'T', x + 4, tY, { size: fs, bold: true, color: t.muted });
        // clock triangle
        const tri = nar ? 4.5 : 6;
        g.save();
        g.strokeStyle = t.muted;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, cY - tri);
        g.lineTo(x + tri * 1.3, cY);
        g.lineTo(x, cY + tri);
        g.stroke();
        g.restore();
        D.label(g, 'Q', x + w - 4, tY, { size: fs, bold: true, color: t.muted, align: 'right' });
        K.lbl(g, '~Q', x + w - 4, cY, { size: fs, bold: true, color: t.muted, align: 'right' });
        if (!nar && (effN() < 16 || mode === 'ripple')) D.label(g, mode === 'ripple' ? 'CLR' : 'R', x + w / 2, y + h - 8, { align: 'center', size: 10, color: effN() < 16 ? t.muted : K.rgba(t.muted, 0.5) });
        // the stored bit
        if (nar) D.led(g, x + w / 2, y + h * 0.5, 7, !!q);
        else {
          D.led(g, x + w / 2, y + h * 0.42, 12, !!q);
          D.label(g, 'Q' + sub(i) + '=' + q, x + w / 2, y + h * 0.42 + 22, { align: 'center', size: 11.5, bold: true, mono: true, color: q ? t.high : t.muted });
        }
      }

      function draw() {
        const { N, W } = cur;
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H + mode + dir + effN();
        if (key !== lastKey || !L) {
          lastKey = key;
          layout();
        }
        const { P, s, G, nar } = L;
        const pz = s < 0.8 ? { size: 16, fs: 11, labelSize: 12 } : {};
        // "1" ties for T inputs
        const ties = mode === 'ripple' ? [0, 1, 2, 3] : [0];
        ties.forEach((i) => {
          const [x0, y0] = P(G.bx(i) - (nar ? 10 : 20), G.tY);
          const [x1] = P(G.bx(i), G.tY);
          K.wire(g, [[x0, y0], [x1, y0]], 1, { width: nar ? 2 : 2.4 });
          D.label(g, '1', x0 - (nar ? 2 : 4), y0, { align: 'right', size: nar ? 9.5 : 11, bold: true, mono: true, color: t.high });
        });
        // wires
        W.clk.forEach((w, i) => w && N.draw(g, w, { width: mode === 'ripple' && i ? 3.2 : undefined, dots: mode === 'sync' && i < 3 ? [1] : [] }));
        if (mode === 'sync') {
          [1, 2, 3].forEach((k) => W.t[k] && N.draw(g, W.t[k]));
          [2, 3].forEach((k) => {
            N.draw(g, W.chain[k], { dots: [1] });
            N.draw(g, W.src[k]);
          });
          [2, 3].forEach((k) => {
            const A = G.and(k);
            const [ax, ay] = P(A.x, A.y);
            K.gate(g, 'AND', ax, ay, A.w * s, A.h * s, { busy: N.busy('and' + k) });
          });
          if (!nar) D.label(g, 'toggle enables:  T₁ = Q₀,  T₂ = Q₀·Q₁,  T₃ = Q₀·Q₁·Q₂' + (dir === 'down' ? '  (with Q̄ instead of Q when counting down)' : ''), ...P(G.bx(0), G.chainY - 14), { size: 11, color: t.muted });
        }
        W.rst.forEach((w, i) => w && N.draw(g, w, { dots: i > 0 && i < 3 ? [2] : [] }));
        for (let i = 0; i < 4; i++) drawFF(t, i);
        // detector
        if (effN() < 16) {
          const d = G.det;
          const [dx, dy] = P(d.x, d.y);
          const on = N.v('rst');
          g.save();
          if (on) {
            g.shadowColor = t.bad;
            g.shadowBlur = 14;
          }
          K.panel(g, dx, dy, d.w * s, d.h * s, { fill: on ? K.rgba(t.bad, 0.22) : t.panel, stroke: on ? t.bad : t.ink, lw: 2, r: 7 });
          g.restore();
          const cn = mode === 'ripple' ? effN() : dir === 'up' ? effN() - 1 : 0;
          if (nar) D.label(g, '=' + cn + '?', dx + (d.w * s) / 2, dy + (d.h * s) / 2, { align: 'center', size: 10, bold: true });
          else {
            D.label(g, 'Q = ' + cn + '?', dx + (d.w * s) / 2, dy + (d.h * s) / 2 - 8, { align: 'center', size: 12, bold: true });
            D.label(g, mode === 'ripple' ? 'async CLR' : dir === 'up' ? 'sync reset' : 'sync load ' + (effN() - 1), dx + (d.w * s) / 2, dy + (d.h * s) / 2 + 9, { align: 'center', size: 10, color: t.muted });
          }
          // the detector reads all four outputs (drawn as a dashed bus)
          const [bx1, by1] = P(G.bx(3) + G.bw, G.boxY + G.bh / 2);
          g.save();
          g.strokeStyle = t.muted;
          g.lineWidth = 1.5;
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(bx1 + 3, by1);
          g.lineTo(dx - 5, by1);
          g.stroke();
          g.setLineDash([]);
          g.fillStyle = t.muted;
          g.beginPath();
          g.moveTo(dx - 1, by1);
          g.lineTo(dx - 7, by1 - 4);
          g.lineTo(dx - 7, by1 + 4);
          g.fill();
          g.restore();
          D.label(g, nar ? 'Q' : 'Q₃…Q₀', dx + (d.w * s) / 2, dy - 10, { align: 'center', size: nar ? 9 : 10.5, color: t.muted, mono: true });
          if (busyAny(N, 'det')) K.ring(g, dx + d.w * s - 8, dy + 8, 4, N.busy('det'));
        }
        K.pad(g, ...P(...L.clkPad), 'CLK', N.v('clk'), Object.assign({ side: 'above', ring: true }, pz));
        // count display at the top
        const v = value(N);
        const settled = N.idle();
        const [dx0, dy0] = P(G.bx(0), 6);
        const ledR = nar ? 6 : 8;
        const dispScale = nar ? 0.8 : 1;
        let xx = dx0;
        for (let i = 3; i >= 0; i--) {
          const q = N.v('q' + i);
          D.led(g, xx + ledR, dy0 + ledR + 4, ledR, !!q);
          D.label(g, 'Q' + sub(i), xx + ledR, dy0 + ledR * 2 + 16, { align: 'center', size: nar ? 9.5 : 11, bold: true, color: t.muted });
          xx += ledR * 2 + (nar ? 10 : 14);
        }
        xx += nar ? 6 : 12;
        D.label(g, K.bin(v, 4), xx, dy0 + ledR + 4, { size: nar ? 15 : 20, bold: true, mono: true, color: settled ? t.ink : t.warn });
        xx += nar ? 50 : 66;
        D.label(g, '=', xx, dy0 + ledR + 4, { size: nar ? 15 : 20, bold: true, color: t.muted });
        xx += nar ? 14 : 20;
        const dh = 40 * dispScale;
        K.panel(g, xx - 4, dy0 - 4, dh * 1.45 + 14, dh + 8, { fill: t.dark ? '#05080f' : '#1b2130', stroke: t.line, r: 6 });
        const tens = Math.floor(v / 10), ones = v % 10;
        K.seg7(g, xx + 3, dy0, dh, tens ? K.SEG[tens] : '', { color: '#ff4d3d', off: 'rgba(255,255,255,0.07)', glow: 8 });
        K.seg7(g, xx + 3 + dh * 0.7, dy0, dh, K.SEG[ones], { color: '#ff4d3d', off: 'rgba(255,255,255,0.07)', glow: 8 });
        xx += dh * 1.45 + 24;
        if (!settled && mode === 'ripple') K.tag(g, nar ? 'rippling…' : 'rippling — transient value', xx, dy0 + dh / 2, t.warn, { size: nar ? 9.5 : 11 });
        else if (!settled) K.tag(g, 'updating…', xx, dy0 + dh / 2, t.warn, { size: nar ? 9.5 : 11 });
        else if (!nar) K.tag(g, (mode === 'ripple' ? 'ripple' : 'synchronous') + ' · ' + dir + ' · mod ' + effN(), xx, dy0 + dh / 2, t.accent, { size: 11 });

        // timing
        const span = nar ? 24 : 36;
        const fmt = (x) => String(x);
        const map = K.wave(g, L.wave, [
          { name: 'CLK', H: N.sig.clk, color: t.muted },
          { name: 'Q₀', H: N.sig.q0, color: t.digital },
          { name: 'Q₁', H: N.sig.q1, color: t.digital },
          { name: 'Q₂', H: N.sig.q2, color: t.digital },
          { name: 'Q₃', H: N.sig.q3, color: t.digital },
          { name: 'count', H: countH, color: t.good, bus: true, fmt },
        ], { t0: N.t - span, t1: N.t + 0.6, now: N.t, grid: HP, labelW: 48 });
        if (effN() === 16 && !nar) {
          ['f/2', 'f/4', 'f/8', 'f/16'].forEach((f, k) => D.label(g, f, L.wave.x + 30, L.wave.y + map.rowH * (k + 1.5) + 0.5, { size: 10, color: t.muted, mono: true }));
        }
        // narration
        let md;
        if (mode === 'ripple') {
          md = '**Ripple counter:** only FF₀ sees the clock. Each later flip-flop is clocked by the output before it (' + (dir === 'up' ? '$\\overline{Q}$, so it toggles when the previous bit falls from 1 to 0 — counting **up**' : '$Q$, so it toggles when the previous bit rises — counting **down**') + '). A change ripples down the chain: look at the staggered edges in the trace.';
          if (!settled) md += ' Right now the count shows an in-between value while the ripple finishes.';
          if (effN() < 16) md += ' **Mod ' + effN() + ':** when the count reaches ' + effN() + ' (' + K.bin(effN(), 4) + ') the detector clears all flip-flops at once, so ' + effN() + ' appears only as a brief glitch.';
          if (dir === 'down' && modN < 16) md += ' *(Modulus applies to up-counting in ripple mode — use synchronous mode for a mod-N down counter.)*';
        } else {
          md = '**Synchronous counter:** every flip-flop gets the same clock edge. The AND gates decide which ones toggle: a bit toggles only when all lower bits are ' + (dir === 'up' ? '1 (counting up)' : '0 (counting down)') + '. All outputs change together, one flip-flop delay after the edge.';
          if (effN() < 16) md += ' **Mod ' + effN() + ':** when the count is ' + (dir === 'up' ? effN() - 1 : 0) + ' the detector asks for a synchronous ' + (dir === 'up' ? 'reset to 0' : 'load of ' + (effN() - 1)) + ' on the next edge, so every state lasts a full clock period — no glitch.';
        }
        if (effN() === 16) md += ' Each stage halves the frequency: Q₀ = f/2 … Q₃ = f/16.';
        say(md);
        ro1.set(String(v) + (settled ? '' : ' …'));
        ro2.set(String(clocks));
        ro3.set(effN() + ' states');
        ctx.emit(state());
      }
      const busyAny = (N, id) => N.gates[id] && N.busy(id) >= 0;

      function state() {
        return { mode, dir, count: value(cur.N), modN: effN(), modSetting: modN, clocks, auto, wraps, maxSeen, settled: cur.N.idle() };
      }
      function rebuild(keepCount) {
        let v = keepCount ? value(cur.N) : 0;
        if (v >= effN()) v = 0;
        cur = make(v);
        countH = K.hist(v);
        flash = [-9, -9, -9, -9];
        nextEdge = HP;
        fallAt = Infinity;
        pulseOK = 0;
        lastSettled = v;
        wraps = 0; // a new circuit: start the bookkeeping afresh
        maxSeen = v;
        lastKey = '';
      }
      function reset() {
        rebuild(false);
        clocks = 0;
        wraps = 0;
        maxSeen = 0;
        pending = 0;
      }

      /* ---- controls ---- */
      const ro1 = ctx.readout('Count');
      const ro2 = ctx.readout('Clock pulses');
      const ro3 = ctx.readout('Sequence length', { color: 'var(--good)' });
      ctx.playbar(loop, { reset });
      const modeSeg = ctx.segmented({ label: 'Type', options: [['ripple', 'Ripple'], ['sync', 'Synchronous']], value: mode, onChange: (v) => { mode = v; rebuild(true); c.fit(); loop.redraw(); } });
      const dirSeg = ctx.segmented({ label: 'Direction', options: [['up', 'Up'], ['down', 'Down']], value: dir, onChange: (v) => { dir = v; rebuild(true); loop.redraw(); } });
      const modSel = ctx.select({
        label: 'Modulus',
        options: [16, 15, 12, 10, 8, 6, 5, 3].map((n) => [n, n === 16 ? '16 (free-running)' : n === 10 ? '10 (decade / BCD)' : String(n)]),
        value: modN,
        onChange: (v) => { modN = Number(v); rebuild(true); loop.redraw(); },
      });
      const cg = ctx.group('Clock');
      const autoTog = K.toggle(cg, {
        label: 'Auto clock',
        value: auto,
        onChange: (v) => {
          auto = v;
          const N = cur.N;
          if (v) nextEdge = N.t + 0.5;
          else if (N.v('clk')) fallAt = nextEdge;
          nudge();
        },
      });
      K.button(cg, 'Clock pulse', () => {
        if (auto) {
          auto = false;
          autoTog.set(false);
          if (cur.N.v('clk')) fallAt = nextEdge;
        }
        pending++;
        nudge();
      });
      K.button(cg, 'Reset to 0', () => {
        reset();
        loop.redraw();
      });

      return {
        state,
        set(p) {
          if (p.mode && p.mode !== mode) {
            mode = p.mode;
            modeSeg.set(mode);
            rebuild(true);
            c.fit();
          }
          if (p.dir && p.dir !== dir) {
            dir = p.dir;
            dirSeg.set(dir);
            rebuild(true);
          }
          if (p.modN != null && p.modN !== modN) {
            modN = p.modN;
            modSel.input.value = String(modN);
            rebuild(true);
          }
          if (p.auto != null) {
            auto = !!p.auto;
            autoTog.set(auto);
            if (!auto && cur.N.v('clk')) fallAt = nextEdge;
            if (auto) nextEdge = cur.N.t + 0.5;
          }
          if (p.reset) reset();
          if (p.goto != null) {
            // clock pulses needed to reach a given count (used by the labs' "Do it for me")
            const n = effN(), v = value(cur.N);
            const k = dir === 'up' ? (((p.goto - v - pending) % n) + n) % n : (((v - pending - p.goto) % n) + n) % n;
            if (k) p = Object.assign({}, p, { pulses: k });
          }
          if (p.pulses) {
            if (auto) {
              auto = false;
              autoTog.set(false);
              if (cur.N.v('clk')) fallAt = nextEdge;
            }
            pending += p.pulses;
          }
          nudge();
          loop.redraw();
        },
      };
    },
  });
})();
