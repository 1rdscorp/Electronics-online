/* Sim: async-race (animation) — an asynchronous "quiz buzzer" with two feedback loops.
 * Two push buttons a and b; whoever presses first lights a lamp, which stays on until both
 * buttons are released. The state variables y1, y2 follow the excitations Y1, Y2 through two
 * feedback paths with their own delays Δ1, Δ2. With the racy state assignment (A = 11) a press
 * of a from rest asks both variables to change; whichever path is faster decides the final state.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const O = EL.optKit;

  const RATE = 1.3; // simulated ns per second of animation
  const KEEP = 80;
  const GAP = 4; // ns of rest between automatic input changes
  const SCRIPT = ['10', '11', '01', '00', '01', '11', '10', '00'];
  const ROWS = ['00', '01', '11', '10'];
  const COLS = ['00', '01', '11', '10'];
  const EQ = {
    // canvas versions of the equations: [text, overbar?] pieces
    good: [
      [['Y_{1} = ', 0], ['y_{2}', 1], [' b + y_{1}a', 0]],
      [['Y_{2} = ', 0], ['y_{1}', 1], [' a + y_{2}b', 0]],
    ],
    bad: [
      [['Y_{1} = a + b', 0]],
      [['Y_{2} = ', 0], ['y_{1}', 1], [' a + y_{2}a + y_{2}b', 0]],
    ],
  };
  const LAMPEQ = {
    good: [[['z_{a} = y_{2}', 0]], [['z_{b} = y_{1}', 0]]],
    bad: [[['z_{a} = y_{1}y_{2}', 0]], [['z_{b} = y_{1}', 0], ['y_{2}', 1]]],
  };
  const SUB = { 1: '₁', 2: '₂' };

  EL.sim('async-race', {
    title: 'Races in an asynchronous circuit',
    kind: 'animation',
    category: 'digital',
    subcategory: 'state-machines',
    description: 'A two-button quiz buzzer built without a clock: two feedback loops with their own delays. With a careless state assignment both state variables must change at once, and the faster loop decides which lamp lights — a critical race.',
    howto:
      '* The circuit has three stable states: **R** (rest), **A** (a pressed first) and **B** (b pressed first). The buttons change automatically; switch that off to press them yourself.\n' +
      '* In the excitation table a **circled** entry is stable (next state = present state). An input change moves you along the row to a new column; if that entry is not circled, the state variables start to change.\n' +
      '* With the **racy** assignment (A = 11), pressing a from rest needs both $y_1$ and $y_2$ to change. Make $\\Delta_1 < \\Delta_2$ and lamp **B** lights although **a** was first.\n' +
      '* The **race-free** assignment (A = 01, B = 10) never asks two variables to change together, so the delays do not matter.\n' +
      '* Fundamental mode: inputs may only change while the circuit is stable, so the buttons wait until it has settled.',
    defaults: { assign: 'bad', d1: 1.5, d2: 3, auto: true },
    create(root, params, ctx) {
      let assign = params.assign === 'good' ? 'good' : 'bad';
      let d = [clampD(params.d1, 1.5), clampD(params.d2, 3)];
      let auto = params.auto !== false;
      let a = 0;
      let b = 0;
      let y = [0, 0];
      let pend = [null, null];
      let t = 0;
      let H = null;
      let stableSince = 0;
      let scriptIx = 0;
      let queued = null; // inputs requested while unstable
      let track = null; // the transition in progress {from, ab, expected, race, trail}
      let last = null; // the last finished transition
      let counts = { races: 0, wrong: 0, critical: 0 };
      let refusedAt = -1;

      function clampD(v, def) {
        v = Number(v);
        if (!isFinite(v)) v = def;
        return Math.max(0.5, Math.min(5, v));
      }
      const B = () => O.BUZZER[assign];
      const name = (y1, y2) => O.buzzerName(assign, y1, y2);
      const lamps = () => B().lamps(y[0], y[1]);
      const stable = () => !pend[0] && !pend[1];

      function resetAll() {
        a = b = 0;
        y = [0, 0];
        pend = [null, null];
        t = 0;
        stableSince = 0;
        scriptIx = 0;
        queued = null;
        track = null;
        last = null;
        counts = { races: 0, wrong: 0, critical: 0 };
        stableSince = 1 - GAP; // the first automatic press comes at t = 1 ns
        H = { a: K.hist(0), b: K.hist(0), y1: K.hist(0), y2: K.hist(0), za: K.hist(0), zb: K.hist(0) };
      }
      resetAll();

      /* --------------------------------------------------------------- event model */
      function schedule() {
        const Y = B().Y(y[0], y[1], a, b);
        for (let i = 0; i < 2; i++) {
          if (Y[i] !== y[i]) {
            if (!pend[i]) pend[i] = { at: t + d[i], from: t, v: Y[i] };
          } else pend[i] = null; // inertial: the change is withdrawn
        }
        return Y;
      }
      function recordOut() {
        const z = lamps();
        K.push(H.za, t, z.za, KEEP);
        K.push(H.zb, t, z.zb, KEEP);
      }
      function setInputs(na, nb) {
        if (na === a && nb === b) return;
        const from = name(y[0], y[1]);
        a = na;
        b = nb;
        K.push(H.a, t, a, KEEP);
        K.push(H.b, t, b, KEEP);
        const ab = String(a) + String(b);
        const row = O.BUZZER.flow[from];
        const Y = schedule();
        const race = Y[0] !== y[0] && Y[1] !== y[1];
        if (race) counts.races++;
        track = { from, ab, expected: row ? row[ab] : null, race, trail: [ROWS.indexOf(String(y[0]) + String(y[1]))], t0: t };
        if (stable()) finish();
      }
      function finish() {
        if (!track) return;
        const got = name(y[0], y[1]);
        const ok = track.expected == null || got === track.expected;
        if (!ok) {
          counts.wrong++;
          if (track.race) counts.critical++;
        }
        last = Object.assign({}, track, { got, ok, t1: t });
        track = null;
        stableSince = t;
      }
      /** Advance the model to time tEnd, processing every feedback change on the way. */
      function run(tEnd) {
        for (let guard = 0; guard < 200; guard++) {
          schedule();
          if (stable()) {
            if (track) finish();
            if (queued) {
              const q = queued;
              queued = null;
              setInputs(q.a, q.b);
              continue;
            }
            if (auto) {
              const tNext = stableSince + GAP + (last && last.ok === false ? 4 : 0);
              if (tNext <= tEnd) {
                t = Math.max(t, tNext);
                const ab = SCRIPT[scriptIx % SCRIPT.length];
                scriptIx++;
                setInputs(+ab[0], +ab[1]);
                continue;
              }
            }
            t = Math.max(t, tEnd);
            break;
          }
          const te = Math.min(pend[0] ? pend[0].at : Infinity, pend[1] ? pend[1].at : Infinity);
          if (te > tEnd) {
            t = tEnd;
            break;
          }
          t = te;
          for (let i = 0; i < 2; i++) {
            if (pend[i] && Math.abs(pend[i].at - te) < 1e-9) {
              y[i] = pend[i].v;
              pend[i] = null;
              K.push(i ? H.y2 : H.y1, t, y[i], KEEP);
            }
          }
          recordOut();
          if (track) track.trail.push(ROWS.indexOf(String(y[0]) + String(y[1])));
        }
      }
      /** Jump to the end of the current transition (reduced motion, set()). */
      function settle() {
        for (let k = 0; k < 40; k++) {
          if (stable() && !queued) break;
          const te = Math.min(pend[0] ? pend[0].at : Infinity, pend[1] ? pend[1].at : Infinity);
          run(isFinite(te) ? te : t);
        }
        if (stable() && track) finish();
      }

      /* --------------------------------------------------------------- geometry */
      // circuit geometry (design units): wide and a tighter one for phones
      const GEO = {
        wide: { DW: 470, pad: 22, bx: 78, bw: 196, dx: 300, dw: 60, jx: 386, zx: 398, zw: 28, lx: 452 },
        narrow: { DW: 386, pad: 14, bx: 42, bw: 178, dx: 244, dw: 50, jx: 320, zx: 330, zw: 22, lx: 372, nar: true },
      };
      const DW = GEO.wide.DW;
      const DH = 236;
      const TW = 330; // design width of the table block
      const TH = 214;
      const WAVE = 150;
      const narrow = (w) => w < 720;
      const heightFor = (w) => {
        if (narrow(w)) {
          const s = Math.min(1.1, (w - 6) / GEO.narrow.DW);
          const st = Math.min(1.1, (w - 12) / TW);
          return DH * s + TH * st + WAVE + 24;
        }
        const s = Math.min(1.15, (w * 0.58 - 10) / DW);
        return Math.max(DH * s, TH) + WAVE + 22;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      function layout() {
        const W = c.W;
        if (narrow(W)) {
          const s = Math.min(1.1, (W - 6) / GEO.narrow.DW);
          const st = Math.min(1.1, (W - 12) / TW);
          return {
            cir: { s, ox: (W - GEO.narrow.DW * s) / 2, oy: 4, G: GEO.narrow },
            tab: { s: st, ox: (W - TW * st) / 2, oy: DH * s + 10 },
            wave: { x: 6, y: DH * s + TH * st + 16, w: W - 12, h: WAVE },
          };
        }
        const s = Math.min(1.15, (W * 0.58 - 10) / DW);
        const top = Math.max(DH * s, TH);
        const tx = DW * s + 18;
        const st = Math.min(1.15, (W - tx - 8) / TW, top / TH);
        return {
          cir: { s, ox: 6, oy: (top - DH * s) / 2 + 2, G: GEO.wide },
          tab: { s: st, ox: tx + Math.max(0, (W - tx - 8 - TW * st) / 2), oy: (top - TH * st) / 2 + 2 },
          wave: { x: 6, y: top + 12, w: W - 12, h: WAVE },
        };
      }

      /** Equation with overbars, drawn piece by piece. */
      function eqn(pieces, x, y, size, color) {
        const tt = ctx.theme();
        let xx = x;
        pieces.forEach(([txt, bar]) => {
          const w = D.label(g, txt, xx, y, { size, color: color || tt.ink, mono: false });
          if (bar) {
            g.save();
            g.strokeStyle = color || tt.ink;
            g.lineWidth = Math.max(1, size / 12);
            g.beginPath();
            g.moveTo(xx + 1, y - size * 0.62);
            g.lineTo(xx + w * 0.62, y - size * 0.62);
            g.stroke();
            g.restore();
          }
          xx += w;
        });
        return xx - x;
      }

      /* --------------------------------------------------------------- drawing */
      function drawCircuit(L, tt) {
        const { s, ox, oy } = L.cir;
        const P = (x, yy) => [ox + x * s, oy + yy * s];
        const S = (v) => v * s;
        const Yv = B().Y(y[0], y[1], a, b);
        const z = lamps();
        // logic box
        const G = L.cir.G;
        const bx = G.bx, by = 40, bw = G.bw, bh = 150;
        const [lx, ly] = P(bx, by);
        K.panel(g, lx, ly, S(bw), S(bh), { r: 10 });
        D.label(g, 'next-state logic', lx + S(bw / 2), ly + S(14), { align: 'center', size: S(11.5), color: tt.muted, bold: true });
        EQ[assign].forEach((pc, i) => eqn(pc, lx + S(12), ly + S(44 + i * 30), S(14)));
        D.label(g, assign === 'good' ? 'R = 00   A = 01   B = 10' : 'R = 00   A = 11   B = 10', lx + S(bw / 2), ly + S(118), { align: 'center', size: S(11.5), mono: true, color: assign === 'good' ? tt.good : tt.bad, bold: true });
        D.label(g, assign === 'good' ? 'race-free assignment' : 'racy assignment', lx + S(bw / 2), ly + S(136), { align: 'center', size: S(10.5), color: tt.muted });
        // inputs
        [['a', a, 92], ['b', b, 140]].forEach(([nm, v, yy]) => {
          K.wire(g, [P(G.pad + 12, yy), P(bx, yy)], v);
          K.pad(g, ...P(G.pad, yy), nm, v, { size: S(22), fs: S(13), labelSize: S(13), side: 'above' });
        });
        // the two feedback loops
        const rowsY = [78, 150];
        for (let i = 0; i < 2; i++) {
          const yy = rowsY[i];
          const dx = G.dx, dw = G.dw;
          const Yi = Yv[i];
          K.wire(g, [P(bx + bw, yy), P(dx, yy)], Yi);
          D.label(g, 'Y_{' + (i + 1) + '}', ...P(bx + bw + 6, yy - 10), { size: S(12), bold: true, color: tt.ink });
          // delay box with progress bar of a pending change
          const [qx, qy] = P(dx, yy - 15);
          K.panel(g, qx, qy, S(dw), S(30), { r: 6, stroke: pend[i] ? tt.warn : tt.line, lw: pend[i] ? 2 : 1 });
          D.label(g, 'Δ' + SUB[i + 1] + ' ' + d[i].toFixed(1), qx + S(dw / 2), qy + S(12), { align: 'center', size: S(11.5), bold: true, mono: true, color: tt.ink });
          if (pend[i]) {
            const f = Math.max(0, Math.min(1, (t - pend[i].from) / (pend[i].at - pend[i].from)));
            g.save();
            g.fillStyle = tt.warn;
            g.fillRect(qx + S(5), qy + S(22), S(dw - 10) * f, S(4));
            g.restore();
          }
          // y output, junction, lamp-logic input
          K.wire(g, [P(dx + dw, yy), P(G.zx, yy)], y[i]);
          D.label(g, 'y_{' + (i + 1) + '}', ...P(dx + dw + 4, yy - 10), { size: S(12), bold: true, color: tt.ink });
          const jx = G.jx;
          D.dot(g, ...P(jx, yy), S(3.2), K.lc(y[i]));
          // feedback route: y1 over the top into the box top, y2 under the bottom
          const ry = i === 0 ? 14 : 222;
          const ex = bx + bw / 2;
          K.wire(g, [P(jx, yy), P(jx, ry), P(ex, ry), P(ex, i === 0 ? by : by + bh)], y[i]);
          D.label(g, 'y_{' + (i + 1) + '}', ...P(ex + 8, i === 0 ? by - 10 : by + bh + 10), { size: S(11), color: tt.muted });
        }
        // lamp logic + lamps
        const zx = G.zx, zw = G.zw;
        const [zbx, zby] = P(zx, 58);
        K.panel(g, zbx, zby, S(zw), S(112), { r: 6 });
        D.label(g, 'z', zbx + S(zw / 2), zby + S(56), { align: 'center', size: S(13), bold: true, color: tt.muted });
        [['A', z.za, 92, 'z_{a}'], ['B', z.zb, 140, 'z_{b}']].forEach(([nm, on, yy, zl]) => {
          K.wire(g, [P(zx + zw, yy), P(G.lx - 10, yy)], on);
          // for the multimeter: the lamp's input is the logic level (5 V for a 1), its other side the 0 V return
          D.meterWire(g, [P(G.lx + 10, yy), P(G.lx + 14, yy)], { v: 0 });
          D.lamp(g, ...P(G.lx, yy), S(10), on ? 1 : 0, { color: on ? tt.warn : tt.ink, v: on ? 5 : 0 });
          D.label(g, nm, ...P(G.lx, yy + 22), { align: 'center', size: S(12), bold: true, color: on ? tt.warn : tt.ink });
          if (!G.nar) D.label(g, zl, ...P(zx + zw + 4, yy - 9), { size: S(10), color: tt.muted });
        });
        // lamp equations under the lamp logic
        LAMPEQ[assign].forEach((pc, i) => eqn(pc, ...P(G.dx, 192 + i * 16), S(11), tt.muted));
      }

      function drawTable(L, tt) {
        const { s, ox, oy } = L.tab;
        const P = (x, yy) => [ox + x * s, oy + yy * s];
        const S = (v) => v * s;
        const c0 = 96, cw = 56, r0 = 54, rh = 36;
        D.label(g, 'Excitation table  Y_{1}Y_{2}', ...P(0, 10), { size: S(12.5), bold: true, color: tt.ink });
        D.label(g, 'ab', ...P(c0 - 14, r0 - 16), { align: 'right', size: S(11.5), color: tt.muted, mono: true });
        D.label(g, 'y_{1}y_{2}', ...P(c0 - 46, r0 - 16), { align: 'right', size: S(11.5), color: tt.muted });
        const col = COLS.indexOf(String(a) + String(b));
        const row = ROWS.indexOf(String(y[0]) + String(y[1]));
        // column highlight
        g.save();
        g.fillStyle = K.rgba(tt.accent, tt.dark ? 0.14 : 0.08);
        g.fillRect(...P(c0 + col * cw, r0 - 4), S(cw), S(rh * 4 + 4));
        g.restore();
        COLS.forEach((cc, j) => D.label(g, cc, ...P(c0 + j * cw + cw / 2, r0 - 16), { align: 'center', size: S(12), mono: true, bold: j === col, color: j === col ? tt.accent : tt.ink }));
        const cellC = (i, j) => P(c0 + j * cw + cw / 2, r0 + i * rh + rh / 2);
        ROWS.forEach((rc, i) => {
          const nm = name(+rc[0], +rc[1]);
          const spare = nm === rc;
          D.label(g, rc, ...P(c0 - 46, r0 + i * rh + rh / 2), { align: 'right', size: S(12), mono: true, bold: i === row, color: i === row ? tt.accent : tt.ink });
          D.label(g, spare ? '(spare)' : nm, ...P(c0 - 40, r0 + i * rh + rh / 2), { size: S(11.5), bold: !spare, color: spare ? tt.muted : tt.digital });
          g.save();
          g.strokeStyle = K.rgba(tt.line, 0.7);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(...P(c0, r0 + i * rh));
          g.lineTo(...P(c0 + 4 * cw, r0 + i * rh));
          g.stroke();
          g.restore();
          COLS.forEach((cc, j) => {
            const Yc = B().Y(+rc[0], +rc[1], +cc[0], +cc[1]);
            const txt = String(Yc[0]) + String(Yc[1]);
            const st = txt === rc;
            const both = Yc[0] !== +rc[0] && Yc[1] !== +rc[1];
            const [cx, cy] = cellC(i, j);
            const on = i === row && j === col;
            if (on) {
              g.save();
              D.roundRect(g, cx - S(cw / 2 - 3), cy - S(rh / 2 - 3), S(cw - 6), S(rh - 6), S(6));
              g.fillStyle = K.rgba(stable() ? tt.good : tt.warn, tt.dark ? 0.3 : 0.2);
              g.fill();
              g.restore();
            }
            if (st) {
              g.save();
              g.strokeStyle = tt.ink;
              g.lineWidth = 1.3;
              g.beginPath();
              g.arc(cx, cy, S(13), 0, Math.PI * 2);
              g.stroke();
              g.restore();
            }
            D.label(g, txt, cx, cy + 0.5, { align: 'center', size: S(12.5), mono: true, bold: st || on, color: !st && both ? tt.bad : tt.ink });
          });
        });
        // trail of the transition in progress (or the last one)
        const tr = track || last;
        if (tr && tr.trail.length > 1) {
          const j = COLS.indexOf(tr.ab);
          g.save();
          for (let k = 1; k < tr.trail.length; k++) {
            const [x1, y1] = cellC(tr.trail[k - 1], j);
            const [x2, y2] = cellC(tr.trail[k], j);
            const off = S(cw / 2 - 8 - (k - 1) * 6);
            D.arrow(g, x1 + off, y1, x2 + off, y2, { color: tr.ok === false ? tt.bad : tt.warn, width: 2, head: S(7) });
          }
          g.restore();
        }
        D.label(g, 'circled = stable   red = both variables must change', ...P(0, r0 + 4 * rh + 14), { size: S(10.5), color: tt.muted });
      }

      function drawWave(L, tt) {
        // a scrolling window: the quiet past (before t = 0) shows as flat lines from the first frame
        const t1 = t + 1;
        const t0 = t1 - 26;
        K.wave(g, L.wave, [
          { name: 'a', H: H.a, color: tt.digital },
          { name: 'b', H: H.b, color: tt.digital },
          { name: 'y_{1}', H: H.y1, color: tt.accent },
          { name: 'y_{2}', H: H.y2, color: tt.accent },
          { name: 'z_{a}', H: H.za, color: tt.warn },
          { name: 'z_{b}', H: H.zb, color: tt.warn },
        ], { t0, t1, now: t, grid: 1, labelW: 40 });
      }

      const say = K.narrator(ctx);
      function narrate() {
        const ab = String(a) + String(b);
        const here = name(y[0], y[1]);
        if (track) {
          const Yv = B().Y(y[0], y[1], a, b);
          const want = String(Yv[0]) + String(Yv[1]);
          if (track.race && !stable() && pend[0] && pend[1]) {
            const fast = d[0] < d[1] ? 'y₁' : d[1] < d[0] ? 'y₂' : null;
            say('Inputs ab = **' + ab + '**: the excitation is Y₁Y₂ = **' + want + '** but y₁y₂ = **' + String(y[0]) + String(y[1]) + '** — both variables must change. **A race:** ' + (fast ? fast + ' has the shorter loop and will change first.' : 'the delays are equal, so both change together.'));
          } else say('Inputs ab = **' + ab + '**: unstable, y₁y₂ = ' + String(y[0]) + String(y[1]) + ' is moving towards Y₁Y₂ = ' + want + '. Buttons wait until the circuit is stable (fundamental mode).');
          return;
        }
        if (last && last.ok === false) {
          say('**Critical race.** Button **' + (last.ab === '10' ? 'a' : 'b') + '** was first, but the circuit settled in **' + last.got + '** instead of **' + last.expected + '**. The outcome depends on which feedback loop is faster: try Δ₁ > Δ₂, or the race-free assignment.');
          return;
        }
        if (last && last.race) {
          say('That change asked both variables to switch, but every path ends in **' + last.got + '**: a **non-critical** race. ' + (assign === 'bad' && last.expected === 'R' && d[1] < d[0] ? 'Watch z_b on the way: the circuit passed through B and flashed the wrong lamp.' : ''));
          return;
        }
        say('Stable in **' + here + '** (y₁y₂ = ' + String(y[0]) + String(y[1]) + ', inputs ab = ' + ab + '). ' + (assign === 'good' ? 'Every transition changes only one variable, so the delays cannot change the outcome.' : 'Pressing a from R needs 00 → 11: two variables at once.'));
      }

      let L = null;
      let lastKey = '';
      const loop = ctx.loop((dt) => {
        run(t + dt * RATE);
        frame();
      });
      // without animation, show one finished press straight away
      if (EL.settings.get('motion') === 'reduced' && auto) run(1 + 2 * Math.max(d[0], d[1]) + 0.5);
      function frame() {
        const tt = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H;
        if (key !== lastKey || !L) {
          L = layout();
          lastKey = key;
        }
        drawCircuit(L, tt);
        drawTable(L, tt);
        drawWave(L, tt);
        narrate();
        roState.set(name(y[0], y[1]) + (stable() ? '  (stable)' : '  (changing)'));
        const z = lamps();
        roLamp.set(z.za && z.zb ? 'A and B' : z.za ? 'A' : z.zb ? 'B' : 'none');
        roRace.set(counts.races + ' / ' + counts.critical);
        aTog.input.checked = !!a;
        bTog.input.checked = !!b;
        ctx.emit(api.state());
      }

      /* --------------------------------------------------------------- controls */
      ctx.playbar(loop, {
        reset: () => {
          resetAll();
          lastKey = '';
        },
      });
      const roState = ctx.readout('State');
      const roLamp = ctx.readout('Lamp lit', { color: 'var(--warn)' });
      const roRace = ctx.readout('Races / critical');
      ctx.segmented({
        label: 'State assignment',
        options: [['bad', 'Racy: A = 11'], ['good', 'Race-free: A = 01']],
        value: assign,
        onChange: (v) => {
          assign = v;
          resetAll();
          K.kick(loop);
          loop.redraw();
        },
      });
      const s1 = ctx.slider({ label: 'Δ₁ (y₁ loop delay)', min: 0.5, max: 5, step: 0.5, value: d[0], unit: ' ns', onChange: (v) => { d[0] = v; loop.redraw(); } });
      const s2 = ctx.slider({ label: 'Δ₂ (y₂ loop delay)', min: 0.5, max: 5, step: 0.5, value: d[1], unit: ' ns', onChange: (v) => { d[1] = v; loop.redraw(); } });
      const grp = ctx.group('Buttons');
      const autoTog = K.toggle(grp, { label: 'Automatic presses', value: auto, onChange: (v) => { auto = !!v; stableSince = t; } });
      function press(which, v) {
        auto = false;
        autoTog.set(false);
        const na = which === 'a' ? (v ? 1 : 0) : a;
        const nb = which === 'b' ? (v ? 1 : 0) : b;
        if (!stable()) {
          queued = { a: na, b: nb };
          refusedAt = t;
        } else setInputs(na, nb);
        K.kick(loop, { settle });
        loop.redraw();
      }
      const aTog = K.toggle(grp, { label: 'a pressed', value: false, onChange: (v) => press('a', v) });
      const bTog = K.toggle(grp, { label: 'b pressed', value: false, onChange: (v) => press('b', v) });

      const api = {
        state() {
          const z = lamps();
          return {
            assign,
            d1: d[0],
            d2: d[1],
            a,
            b,
            y1: y[0],
            y2: y[1],
            state: name(y[0], y[1]),
            stable: stable(),
            za: z.za,
            zb: z.zb,
            races: counts.races,
            critical: counts.critical,
            wrong: counts.wrong,
            lastOutcome: last ? (last.ok ? 'correct' : 'wrong') : 'none',
            lastGot: last ? last.got : null,
            lastExpected: last ? last.expected : null,
            auto,
            refusedAt,
          };
        },
        set(p) {
          if (p.reset) resetAll();
          if (p.assign && p.assign !== assign) {
            assign = p.assign === 'good' ? 'good' : 'bad';
            resetAll();
          }
          if (p.d1 != null) {
            d[0] = clampD(p.d1, d[0]);
            s1.set && s1.set(d[0]);
          }
          if (p.d2 != null) {
            d[1] = clampD(p.d2, d[1]);
            s2.set && s2.set(d[1]);
          }
          if (p.auto != null) {
            auto = !!p.auto;
            autoTog.set(auto);
            stableSince = t;
          }
          if (p.a != null || p.b != null) {
            auto = false;
            autoTog.set(false);
            const na = p.a != null ? (p.a ? 1 : 0) : a;
            const nb = p.b != null ? (p.b ? 1 : 0) : b;
            if (!stable()) queued = { a: na, b: nb };
            else setInputs(na, nb);
            if (p.settle !== false) settle();
          }
          loop.redraw();
        },
        destroy() {},
      };
      return api;
    },
  });
})();
