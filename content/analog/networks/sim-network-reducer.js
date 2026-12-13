/* Network analysis — sim: network-reducer (animation)
 * A ladder-type series-parallel network is reduced one merge at a time to a single equivalent
 * resistance R_T, then expanded back out while every current and voltage is filled in.
 * On narrow screens the ladder is drawn standing up (source at the top) so that labels fit.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = EL.netKit;

  const PRESETS = {
    two: { N: 2, R: [1000, 3000, 1000, 2000], Vs: 12 },
    ladder: { N: 3, R: [1000, 2000, 1000, 2000, 1000, 1000], Vs: 12 },
  };
  const NODE = ['A', 'B', 'C'];
  const HOLD = 2.6;
  const TRANS = 1.2;
  const END = 4.5;

  EL.sim('network-reducer', {
    title: 'Reduce it, then work back out',
    kind: 'animation',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'A series-parallel network collapses one merge at a time into a single equivalent resistance, then expands back out while every current and voltage is filled in.',
    howto:
      '* The animation runs by itself: first it **reduces** the network from the far end (series pairs add, parallel pairs combine), then it **works back out** from $I_T = V_S/R_T$.\n' +
      '* The highlighted pair is the one about to be combined. The strip under the circuit shows the arithmetic of each step.\n' +
      '* **Back** and **Next** step through it by hand. **New values** picks fresh E12 resistors; the supply slider changes $V_S$.\n' +
      '* The moving marks show the current. Notice that the source current is the same at every stage of the reduction — that is what *equivalent* means.',
    defaults: { preset: 'two' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 660 : Math.round(Math.min(480, Math.max(410, w * 0.56)))) });
      const g = c.g;
      let preset = PRESETS[params.preset] ? params.preset : 'two';
      let N = PRESETS[preset].N;
      let R = (params.R && params.R.length === 2 * N ? params.R : PRESETS[preset].R).slice();
      let Vs = params.Vs != null ? Number(params.Vs) : PRESETS[preset].Vs;
      let tc = 0; // timeline clock (s)
      let ph = 0; // flow phase
      let sol = null;
      let lastRest = -1;
      let lastNoteKey = '';

      const M = () => 2 * N - 1; // number of merges
      const RESTS = () => 2 * M() + 2; // rest positions 0 .. 2M+1
      const seg = HOLD + TRANS;
      const total = () => (RESTS() - 1) * seg + END;

      /* ---------------------------------------------------------- the maths */
      const S = (k) => R[2 * k - 2];
      const P = (k) => R[2 * k - 1];
      function solve() {
        const E = [];
        const F = [];
        E[N + 1] = Infinity;
        for (let k = N; k >= 1; k--) {
          F[k] = k === N ? P(N) : K.par(P(k), E[k + 1]);
          E[k] = S(k) + F[k];
        }
        const IS = [];
        const IP = [];
        const VN = [];
        IS[1] = Vs / E[1];
        for (let k = 1; k <= N; k++) {
          VN[k] = IS[k] * F[k];
          IP[k] = VN[k] / P(k);
          if (k < N) IS[k + 1] = VN[k] / E[k + 1];
        }
        sol = { E, F, IS, IP, VN, RT: E[1], IT: IS[1] };
      }
      // names of equivalents: E_k = R_{(2k-1)..2N}, F_k = R_{2k..2N}
      const digits = (a, b) => {
        let s = '';
        for (let i = a; i <= b; i++) s += i;
        return s;
      };
      const nameE = (k) => (k === 1 ? 'R_T' : 'R_{' + digits(2 * k - 1, 2 * N) + '}');
      const nameF = (k) => (k === N ? 'R_' + 2 * N : 'R_{' + digits(2 * k, 2 * N) + '}');
      const nameS = (k) => 'R_' + (2 * k - 1);
      const nameP = (k) => 'R_' + 2 * k;
      const curName = (k) => (k === 1 ? 'I_T' : 'I_{' + digits(2 * k - 1, 2 * N) + '}');

      // stage s (0..M): rails reach x_last; S_last is a wire when s is odd
      const lastOf = (s) => N - Math.floor(s / 2);
      function tailOf(s) {
        const k = lastOf(s);
        if (s === 0) return { name: nameP(N), R: P(N), I: sol.IP[N], V: sol.VN[N], eq: false };
        if (s % 2 === 1) return { name: nameE(k), R: sol.E[k], I: sol.IS[k], V: k === 1 ? Vs : sol.VN[k - 1], eq: true };
        return { name: nameF(k), R: sol.F[k], I: sol.IS[k], V: sol.VN[k], eq: true };
      }
      /** Merge m (1..M) turns stage m-1 into stage m. */
      function mergeOf(m) {
        const s = m - 1;
        if (s % 2 === 0) return { m, type: 'series', k: lastOf(s) };
        return { m, type: 'parallel', k: lastOf(s) - 1 };
      }

      /* ---------------------------------------------------------- timeline */
      function restAt(t) {
        const last = RESTS() - 1;
        const j = Math.floor(t / seg);
        if (j >= last) return { r: last, p: 0, moving: false };
        const f = t - j * seg;
        if (f < HOLD) return { r: j, p: 0, moving: false };
        return { r: j, p: K.ease((f - HOLD) / TRANS), moving: true };
      }
      /** Which geometry to draw for rest r moving towards r+1 with progress p. */
      function sceneFor(r, p) {
        const Mm = M();
        // reduce phase: rest r = stage r; transition r -> r+1 is merge r+1
        if (r < Mm) return { m: r + 1, p, phase: 'reduce', hi: p === 0 ? mergeOf(r + 1) : null };
        if (r === Mm) return { m: Mm, p: 1, phase: 'reduce' };
        // expand phase: rest r (> M) shows stage 2M+1-r; transition r -> r+1 undoes merge 2M+1-r
        const s = 2 * Mm + 1 - r;
        if (s <= 0) return { m: 1, p: 0, phase: 'expand' };
        return { m: s, p: 1 - p, phase: 'expand' };
      }

      /* ---------------------------------------------------------- layout */
      function layout() {
        const W = c.W;
        const H = c.H;
        const narrow = W < 560;
        const fs = narrow ? 11.5 : 13;
        const stripH = narrow ? 84 : 70;
        if (!narrow) {
          const x0 = 92;
          const right = W - (N === 3 ? 96 : 120);
          const dx = (right - x0) / N;
          const yT = 62;
          const yB = H - stripH - 46;
          return { narrow, fs, stripH, u: (k) => x0 + k * dx, wT: yT, wB: yB, du: dx, pt: (u, w) => [u, w] };
        }
        const y0 = 70;
        const bottom = H - stripH - 40;
        const du = (bottom - y0) / N;
        const xL = Math.max(112, W * 0.34);
        const xR = W - 34;
        return { narrow, fs, stripH, u: (k) => y0 + k * du, wT: xL, wB: xR, du, pt: (u, w) => [w, u] };
      }

      /* ---------------------------------------------------------- drawing */
      function lines(el, known) {
        const T = ctx.theme();
        const out = [{ t: el.name, c: el.col || T.ink, b: true }, { t: K.ohm(el.R), c: T.muted, m: true }];
        if (known) {
          out.push({ t: K.eng(el.V, 'V'), c: T.field, m: true, b: true });
          out.push({ t: K.eng(el.I, 'A'), c: T.analog, m: true, b: true });
        }
        return out;
      }
      function drawLabels(L, el, kind, u1, u2, alpha, known) {
        if (alpha <= 0.02) return;
        const T = ctx.theme();
        const ls = lines(el, known);
        const fs = L.fs;
        g.save();
        g.globalAlpha = alpha;
        const um = (u1 + u2) / 2;
        if (!L.narrow) {
          if (kind === 'series') {
            const [x, y] = L.pt(um, L.wT);
            D.label(g, ls[0].t + '  ' + ls[1].t, x, y - 22, { align: 'center', size: fs, bold: true, color: ls[0].c });
            if (known) {
              K.tag(g, ls[2].t, x, y + 22, { align: 'center', size: fs - 1, mono: true, bold: true, color: ls[2].c }, T);
              K.tag(g, ls[3].t, x, y + 39, { align: 'center', size: fs - 1, mono: true, bold: true, color: ls[3].c }, T);
            }
          } else {
            const [x, y] = L.pt(u1, (L.wT + L.wB) / 2);
            const n = ls.length;
            ls.forEach((l, i) => D.label(g, l.t, x + 15, y + (i - (n - 1) / 2) * 16, { size: i ? fs - 1 : fs, bold: l.b, mono: l.m, color: l.c }));
          }
        } else if (kind === 'series') {
          const [x, y] = L.pt(um, L.wT);
          const n = ls.length;
          ls.forEach((l, i) => D.label(g, l.t, x - 15, y + (i - (n - 1) / 2) * 15, { align: 'right', size: i ? fs - 1 : fs, bold: l.b, mono: l.m, color: l.c }));
        } else {
          const [x, y] = L.pt(u1, (L.wT + L.wB) / 2);
          D.label(g, ls[0].t + '  ' + ls[1].t, x, y - 21, { align: 'center', size: fs, bold: true, color: ls[0].c });
          if (known) K.tag(g, ls[2].t + '   ' + ls[3].t, x, y + 21, { align: 'center', size: fs - 1, mono: true, bold: true, color: T.ink }, T);
        }
        g.restore();
      }
      function resistor(L, u1, w1, u2, w2, o) {
        const [x1, y1] = L.pt(u1, w1);
        const [x2, y2] = L.pt(u2, w2);
        const T = ctx.theme();
        const vertical = Math.abs(x1 - x2) < 1;
        if (o.len < 2) return;
        if (o.len > 4) K.knock(g, (x1 + x2) / 2, (y1 + y2) / 2, vertical ? 24 : o.len + 6, vertical ? o.len + 6 : 24, T);
        g.save();
        if (o.alpha != null) g.globalAlpha = o.alpha;
        // o.e: {R, V, I} of the element for the multimeter (V and I from the first terminal to the second)
        const e = o.e ? { ohms: o.e.R, v: o.e.V, i: o.e.I } : {};
        D.resistor(g, x1, y1, x2, y2, Object.assign(e, { len: Math.max(0.1, o.len), color: o.color, glow: o.glow }));
        g.restore();
      }

      function draw(dt) {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        const tl = restAt(tc);
        const sc = sceneFor(tl.r, tl.p);
        const mg = mergeOf(sc.m);
        const p = sc.p;
        const known = sc.phase === 'expand' && tl.r > M();
        const body = L.narrow ? 46 : 52;
        const sA = mg.m - 1; // stage before the merge
        const sB = mg.m; // stage after
        const hiCol = T.good;
        const eqCol = T.accent;
        const hiOn = !!sc.hi && p === 0 && !tl.moving;
        // parts in the middle of a merge carry no values for the multimeter
        const flux = tl.moving && tl.p > 1e-3 && tl.p < 1 - 1e-3;

        // ---- geometry of this frame: rails reach uEnd; the tail element sits at tailU
        let uEnd;
        const sers = []; // {k, len, alpha, fading}
        const shunts = []; // {k, u, alpha, merging}
        const k = mg.k;
        if (mg.type === 'series') {
          uEnd = L.u(k);
          for (let i = 1; i < k; i++) sers.push({ k: i, len: body, alpha: 1 });
          sers.push({ k, len: body * (1 - p), alpha: 1 - p * 0.6, fading: true });
          for (let i = 1; i < k; i++) shunts.push({ k: i, u: L.u(i), alpha: 1 });
        } else {
          uEnd = L.u(k + 1) + (L.u(k) - L.u(k + 1)) * p;
          for (let i = 1; i <= k; i++) sers.push({ k: i, len: body, alpha: 1 });
          for (let i = 1; i < k; i++) shunts.push({ k: i, u: L.u(i), alpha: 1 });
          shunts.push({ k, u: L.u(k), alpha: 1 - p, merging: true });
        }
        const tailU = uEnd;
        const from = tailOf(sA);
        const to = tailOf(sB);
        const u0 = L.u(0);
        const wMid = (L.wT + L.wB) / 2;

        // ---- rails
        D.wire(g, [L.pt(u0, wMid - 16), L.pt(u0, L.wT), L.pt(uEnd, L.wT)]);
        D.wire(g, [L.pt(u0, wMid + 16), L.pt(u0, L.wB), L.pt(uEnd, L.wB)]);

        // ---- current flow (while resting): the source current is the same at every stage
        if (!tl.moving && sol.IT > 0) {
          const segFlow = (pts, I) => I > 1e-12 && D.flow(g, pts, ph * (K.speedFor(I) / K.speedFor(sol.IT)), { spacing: 26, r: 3.3 });
          const kMax = mg.type === 'series' ? k : k + 1;
          segFlow([L.pt(u0, L.wB), L.pt(u0, L.wT), L.pt(kMax === 1 ? uEnd : L.u(1), L.wT)], sol.IS[1]);
          for (let i = 2; i <= kMax; i++) segFlow([L.pt(L.u(i - 1), L.wT), L.pt(i === kMax ? uEnd : L.u(i), L.wT)], sol.IS[i]);
          shunts.forEach((s) => s.alpha > 0.5 && segFlow([L.pt(s.u, L.wT), L.pt(s.u, L.wB)], sol.IP[s.k]));
          segFlow([L.pt(tailU, L.wT), L.pt(tailU, L.wB)], p < 0.5 ? from.I : to.I);
          for (let i = kMax; i >= 2; i--) segFlow([L.pt(i === kMax ? uEnd : L.u(i), L.wB), L.pt(L.u(i - 1), L.wB)], sol.IS[i]);
          segFlow([L.pt(kMax === 1 ? uEnd : L.u(1), L.wB), L.pt(u0, L.wB)], sol.IS[1]);
        }

        // ---- source and ground
        {
          const [bx1, by1] = L.pt(u0, wMid - 15);
          const [bx2, by2] = L.pt(u0, wMid + 15);
          K.knock(g, (bx1 + bx2) / 2, (by1 + by2) / 2, L.narrow ? 34 : 44, L.narrow ? 44 : 34, T);
          D.battery(g, bx1, by1, bx2, by2, { volts: Vs, i: -sol.IT });
          if (!L.narrow) {
            D.label(g, 'V_S', bx1 - 26, wMid - 9, { align: 'right', size: L.fs + 1, bold: true });
            D.label(g, K.eng(Vs, 'V'), bx1 - 26, wMid + 9, { align: 'right', size: L.fs, mono: true, color: T.muted });
            const [gx, gy] = L.pt((u0 + L.u(1)) / 2, L.wB);
            D.wire(g, [[gx, gy], [gx, gy + 8]]);
            D.ground(g, gx, gy + 16);
          } else {
            D.label(g, 'V_S = ' + K.eng(Vs, 'V'), (bx1 + bx2) / 2, by1 - 30, { align: 'center', size: L.fs + 0.5, bold: true });
            const [gx, gy] = L.pt(uEnd, L.wB);
            D.wire(g, [[gx, gy], [gx, gy + 10]]);
            D.ground(g, gx, gy + 18);
          }
        }

        // ---- shunt resistors (rungs)
        shunts.forEach((s) => {
          if (s.alpha < 0.01) return; // a merged rung, faded out: the tail element now stands in its place
          const glow = hiOn && mg.type === 'parallel' && s.k === k ? hiCol : null;
          const el = { name: nameP(s.k), R: P(s.k), V: sol.VN[s.k], I: sol.IP[s.k], col: glow || T.ink };
          // a rung that is merging carries its values only while it is fully shown and at rest
          const live = !s.merging || (!flux && s.alpha > 0.5);
          resistor(L, s.u, L.wT, s.u, L.wB, { len: body, alpha: s.alpha, color: glow || T.wire, glow, e: live ? el : null });
          drawLabels(L, el, 'shunt', s.u, s.u, s.merging ? Math.max(0, 1 - p * 2) : 1, known);
          if (s.alpha > 0.3) {
            D.dot(g, ...L.pt(s.u, L.wT), 4.2);
            D.dot(g, ...L.pt(s.u, L.wB), 4.2);
          }
        });
        // ---- the tail element (an equivalent after the first merge)
        {
          const glow = hiOn ? hiCol : null;
          const isEq = p > 0.5 ? to.eq : from.eq;
          resistor(L, tailU, L.wT, tailU, L.wB, { len: body, color: glow || (isEq ? eqCol : T.wire), glow, e: flux ? null : p > 0.5 ? to : from });
          const fromEl = Object.assign({}, from, { col: glow || (from.eq ? eqCol : T.ink) });
          const toEl = Object.assign({}, to, { col: to.eq ? eqCol : T.ink });
          if (mg.type === 'series') {
            drawLabels(L, fromEl, 'shunt', tailU, tailU, 1 - p, known);
            drawLabels(L, toEl, 'shunt', tailU, tailU, p, known);
          } else {
            drawLabels(L, fromEl, 'shunt', tailU, tailU, Math.max(0, 1 - p * 2), known);
            drawLabels(L, toEl, 'shunt', tailU, tailU, Math.max(0, p * 2 - 1), known);
          }
        }
        // ---- series resistors along the top rail
        sers.forEach((s) => {
          const u1 = L.u(s.k - 1);
          const u2 = L.u(s.k);
          const glow = hiOn && mg.type === 'series' && s.k === k ? hiCol : null;
          const el = { name: nameS(s.k), R: S(s.k), V: sol.IS[s.k] * S(s.k), I: sol.IS[s.k], col: glow || T.ink };
          resistor(L, u1, L.wT, u2, L.wT, { len: s.len, alpha: s.alpha, color: glow || T.wire, glow, e: s.fading && flux ? null : el });
          drawLabels(L, el, 'series', u1, u2, s.fading ? Math.max(0, 1 - p * 1.6) : 1, known);
        });
        // ---- node names and (once found) their voltages to ground
        for (let i = 1; i <= N; i++) {
          const ui = L.u(i);
          if (ui > uEnd + 0.5) continue;
          if (mg.type === 'series' && i === k && p > 0.5) continue; // S_i is now a plain wire
          if (mg.type === 'parallel' && i === k + 1) continue; // that node merges into the previous one
          const txt = NODE[i - 1] + (nodeKnown(i, sc) ? ' = ' + K.eng(sol.VN[i], 'V') : '');
          const [nx, ny] = L.pt(ui, L.wT);
          if (!L.narrow) K.tag(g, txt, nx, ny - 46, { align: 'center', size: L.fs - 0.5, bold: true, color: T.field }, T);
          else K.tag(g, txt, nx - 15, ny, { align: 'right', size: L.fs - 0.5, bold: true, color: T.field }, T);
        }

        drawStrip(L, tl, T);
        if (dt > 0) ph += dt * K.speedFor(sol.IT);
      }
      /** A node voltage is known once the expansion has undone the series merge at that node. */
      function nodeKnown(i, sc) {
        if (sc.phase !== 'expand' || restAt(tc).r <= M()) return false;
        const mSeries = 2 * (N - i) + 1;
        return sc.m < mSeries || (sc.m === mSeries && sc.p < 0.5);
      }

      /* ---------------------------------------------------------- arithmetic strip */
      function stepText(r) {
        const Mm = M();
        const f = (v) => K.ohm(v);
        if (r === 0) {
          const m1 = mergeOf(1);
          return ['Start at the end farthest from the source.', 'Next: ' + nameS(m1.k) + ' and ' + nameP(m1.k) + ' carry the same current — they are in series.'];
        }
        if (r <= Mm) {
          const mg = mergeOf(r);
          let a;
          if (mg.type === 'series') {
            const tail = tailOf(r - 1);
            a = (mg.k === 1 ? 'R_T' : nameE(mg.k)) + ' = ' + nameS(mg.k) + ' + ' + tail.name + ' = ' + f(S(mg.k)) + ' + ' + f(tail.R) + ' = ' + f(sol.E[mg.k]);
          } else {
            a = nameF(mg.k) + ' = ' + nameP(mg.k) + ' ∥ ' + nameE(mg.k + 1) + ' = ' + f(P(mg.k)) + ' ∥ ' + f(sol.E[mg.k + 1]) + ' = ' + f(sol.F[mg.k]);
          }
          let b;
          if (r === Mm) b = 'The source sees one resistor. Next: $I_T = V_S/R_T$.';
          else {
            const nx = mergeOf(r + 1);
            b = nx.type === 'series'
              ? 'Next: ' + nameS(nx.k) + ' and ' + tailOf(r).name + ' carry the same current — series.'
              : 'Next: ' + nameP(nx.k) + ' and ' + tailOf(r).name + ' share nodes ' + NODE[nx.k - 1] + ' and ground — parallel.';
          }
          return [a, b];
        }
        if (r === Mm + 1) return ['I_T = V_S / R_T = ' + K.eng(Vs, 'V') + ' / ' + f(sol.RT) + ' = ' + K.eng(sol.IT, 'A'), 'Now work back out: split each equivalent into its parts.'];
        // expansion rests: r = M+1+j shows stage M-j, after undoing merge M-j+1
        const mUndone = 2 * Mm + 2 - r;
        const mg = mergeOf(mUndone);
        if (mg.type === 'series') {
          const k = mg.k;
          const I = sol.IS[k];
          const Iname = curName(k);
          return [
            'V_{' + (2 * k - 1) + '} = ' + Iname + ' · ' + nameS(k) + ' = ' + K.eng(I * S(k), 'V'),
            'V_' + NODE[k - 1] + ' = ' + Iname + ' · ' + nameF(k) + ' = ' + K.eng(sol.VN[k], 'V') + (r === 2 * Mm + 1 ? '   ✓ every value found' : ''),
          ];
        }
        const k = mg.k;
        return [
          'I_' + 2 * k + ' = V_' + NODE[k - 1] + ' / ' + nameP(k) + ' = ' + K.eng(sol.IP[k], 'A'),
          curName(k + 1) + ' = V_' + NODE[k - 1] + ' / ' + nameE(k + 1) + ' = ' + K.eng(sol.IS[k + 1], 'A') + '   (KCL: ' + K.short(sol.IP[k] + sol.IS[k + 1], 'A') + ' in = out)',
        ];
      }
      function drawStrip(L, tl, T) {
        const r = { x: 8, y: c.H - L.stripH - 6, w: c.W - 16, h: L.stripH };
        K.panel(g, r, T);
        const phase = tl.r <= M() ? 'Reducing' : 'Working back out';
        const tx = stepText(tl.r);
        const fs = L.fs;
        D.label(g, phase + ' · step ' + (tl.r + 1) + ' of ' + RESTS(), r.x + 12, r.y + 15, { size: fs - 1.5, bold: true, color: tl.r <= M() ? T.accent : T.analog });
        const clean = (s) => s.replace(/\$/g, '');
        const fit = (s, size) => {
          let sz = size;
          while (sz > 9 && K.textW(g, s, sz, false, true) > r.w - 24) sz -= 0.5;
          return sz;
        };
        const l1 = clean(tx[0]);
        const l2 = clean(tx[1]);
        D.label(g, l1, r.x + 12, r.y + (L.narrow ? 38 : 36), { size: fit(l1, fs + 0.5), mono: /=/.test(l1), bold: true });
        D.label(g, l2, r.x + 12, r.y + (L.narrow ? 62 : 56), { size: fit(l2, fs - 0.5), color: T.muted, mono: /=/.test(l2) });
      }

      /* ---------------------------------------------------------- narration */
      function narrate() {
        const r = restAt(tc).r;
        const key = r + '|' + preset + '|' + R.join(',') + '|' + Vs + '|' + ctx.flow();
        if (key === lastNoteKey) return;
        lastNoteKey = key;
        const Mm = M();
        let md;
        if (r === 0) md = 'A ladder network: series parts along the top, parallel rungs down to ground. Reduce it **from the far end**, where two resistors are clearly in series.';
        else if (r < Mm) md = 'Each merge replaces two resistors by one that draws the **same current** from the rest of the circuit. Watch the source current: it never changes during the reduction.';
        else if (r === Mm) md = 'The whole network has become one resistor, $R_T$ = **' + K.ohm(sol.RT) + '**. The source cannot tell the difference.';
        else if (r === Mm + 1) md = 'Ohm’s law on the single resistor gives the source current $I_T$ = **' + K.eng(sol.IT, 'A') + '**. From here we undo the merges in reverse order.';
        else if (r < 2 * Mm + 1) md = 'Undoing a **series** merge splits a voltage (same current, $V = IR$ for each part). Undoing a **parallel** merge splits a current (same voltage, $I = V/R$ for each branch).';
        else md = 'Every current and voltage is now known. Check: the node voltages fall step by step from ' + K.eng(Vs, 'V') + ' towards ground, and at every node the currents in equal the currents out.';
        ctx.note(md);
      }

      /* ---------------------------------------------------------- controls */
      const segP = ctx.segmented({
        label: 'Network', options: [['two', 'Two sections'], ['ladder', 'Three-section ladder']], value: preset,
        onChange: (v) => setPreset(v),
      });
      const vsSl = ctx.slider({ label: '$V_S$', min: 1, max: 24, step: 0.5, value: Vs, unit: 'V', onInput: (v) => { Vs = v; changed(); } });
      ctx.button('Back', () => jump(-1), 'small ghost');
      ctx.button('Next', () => jump(1), 'small');
      ctx.button('New values', () => {
        const rng = U.rng();
        R = R.map(() => rng.resistor(470, 10000, 'E12'));
        tc = 0;
        changed();
      }, 'small ghost', 'shuffle');
      const roRT = ctx.readout('$R_T$');
      const roIT = ctx.readout('$I_T$');

      function setPreset(v) {
        preset = PRESETS[v] ? v : 'two';
        N = PRESETS[preset].N;
        R = PRESETS[preset].R.slice();
        segP.set(preset);
        tc = 0;
        changed();
      }
      function jump(d) {
        const r = restAt(tc).r;
        const target = K.clamp(r + d, 0, RESTS() - 1);
        if (d > 0 && loop.running && target > r) tc = r * seg + HOLD; // animate the transition
        else tc = target * seg;
        if (!loop.running) loop.redraw();
        emit();
      }
      function changed() {
        solve();
        roRT.set(K.ohm(sol.RT));
        roIT.set(U.fmt(sol.IT, 'A'));
        lastNoteKey = '';
        emit();
        if (!loop.running) loop.redraw();
      }
      function state() {
        const r = restAt(tc).r;
        const s = { preset, N, Vs, R: R.slice(), RT: sol.RT, IT: sol.IT, step: r, steps: RESTS(), phase: r <= M() ? 'reduce' : 'expand' };
        for (let k = 1; k <= N; k++) {
          s['R' + (2 * k - 1)] = S(k);
          s['R' + 2 * k] = P(k);
          s['I' + (2 * k - 1)] = sol.IS[k];
          s['I' + 2 * k] = sol.IP[k];
          s['V' + (2 * k - 1)] = sol.IS[k] * S(k);
          s['V' + 2 * k] = sol.VN[k];
          s['V' + NODE[k - 1]] = sol.VN[k];
        }
        return s;
      }
      function emit() {
        ctx.emit(state());
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          tc += dt;
          if (tc >= total()) tc = 0;
        }
        const r = restAt(tc).r;
        if (r !== lastRest) {
          lastRest = r;
          emit();
        }
        narrate();
        draw(dt);
      });
      ctx.playbar(loop, { reset: () => { tc = 0; lastRest = -1; } });
      ctx.onSettings(() => { lastNoteKey = ''; });
      solve();
      changed();

      return {
        state,
        set(pp) {
          if (pp.preset) setPreset(pp.preset);
          if (pp.R && pp.R.length === 2 * N) R = pp.R.slice();
          if (pp.Vs != null) { Vs = K.clamp(Number(pp.Vs), 1, 24); vsSl.set(Vs); }
          if (pp.step != null) tc = K.clamp(Math.round(pp.step), 0, RESTS() - 1) * seg;
          changed();
        },
        destroy() {},
      };
    },
  });
})();
