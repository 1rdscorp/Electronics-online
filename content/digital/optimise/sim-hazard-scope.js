/* Sim: hazard-scope (bench) — a two-level circuit on a logic analyzer. One input (C) toggles
 * while the others stay put. Because C̄ arrives later than C, the output can blip for a moment:
 * a static-1 hazard in a sum of products, a static-0 hazard in a product of sums. Adding the
 * consensus term removes the glitch. Gate delays are adjustable; the model uses transport delays,
 * so every pulse, however short, is passed on.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const O = EL.optKit;

  const RATE = 2.6; // ns of circuit time per second
  const KEEP = 140;
  const PERIOD = 12; // automatic toggling of C: every 12 ns
  const SPAN = 16; // ns shown on the analyzer
  const PRE = 2; // ns shown before the trigger edge
  const SET_GAP = 12; // ns between changes made through set()

  /* Scenes: term gates (inputs; '~C' = complement), output gate, the consensus term,
     the static function and the K-map groups. */
  const SCENES = {
    sop: {
      name: 'Sum of products',
      tex: 'F = A\\overline{C} + B\\,C\\,D',
      termType: 'AND',
      outType: 'OR',
      terms: [['A', '~C'], ['B', 'C', 'D']],
      cons: ['A', 'B', 'D'],
      termText: ['A·C̄', 'B·C·D', 'A·B·D'],
      f: (A, B, C, D) => (A && !C) || (B && C && D) ? 1 : 0,
      fc: (A, B, C, D) => (A && B && D) ? 1 : 0,
      hazard: { A: 1, B: 1, D: 1 },
      groups: [[8, 9, 12, 13], [7, 15]],
      consCells: [13, 15],
      hz: [13, 15],
      kind: 'static-1',
      mark: 1, // the K-map shows the 1s
      invTerm: 0,
      expr: ['F = A', ['C', 1], ' + B C D'],
      consExpr: ' + A B D',
    },
    pos: {
      name: 'Product of sums',
      tex: 'F = (A + C)(B + \\overline{C} + D)',
      termType: 'OR',
      outType: 'AND',
      terms: [['A', 'C'], ['B', '~C', 'D']],
      cons: ['A', 'B', 'D'],
      termText: ['A + C', 'B + C̄ + D', 'A + B + D'],
      f: (A, B, C, D) => (A || C) && (B || !C || D) ? 1 : 0,
      fc: (A, B, C, D) => (A || B || D) ? 1 : 0,
      hazard: { A: 0, B: 0, D: 0 },
      groups: [[0, 1, 4, 5], [2, 10]],
      consCells: [0, 2],
      hz: [0, 2],
      kind: 'static-0',
      mark: 0, // the K-map shows the 0s
      invTerm: 1,
      expr: ['F = (A + C)(B + ', ['C', 1], ' + D)'],
      consExpr: '(A + B + D)',
    },
  };
  const GRAY = [0, 1, 3, 2];
  const mt = (r, c) => GRAY[r] * 4 + GRAY[c];

  EL.sim('hazard-scope', {
    title: 'Hazard scope',
    kind: 'bench',
    category: 'digital',
    subcategory: 'state-machines',
    description: 'Toggle one input of a two-level circuit and watch the output on a logic analyzer: a static-1 glitch in a sum of products, a static-0 glitch in a product of sums. Change the gate delays, then add the consensus term and see the glitch disappear.',
    howto:
      '* The analyzer is **triggered** on the last change of an input (or, if you choose, on the last glitch): the picture shows 2 ns before it and 14 ns after.\n' +
      '* With the other inputs at the **hazard values** (A = B = D = 1 for the SOP circuit, 0 for the POS circuit), a change of C moves between two K-map groups. For a moment neither product (or sum) holds the output: a **glitch**.\n' +
      '* The glitch lasts as long as the two paths of C differ: $|t_{NOT} + t_{1} - t_{2}|$ in the SOP circuit, where C̄ feeds P₁, and $|t_{NOT} + t_{2} - t_{1}|$ in the POS circuit, where C̄ feeds P₂. Change the delays and compare with the measured width.\n' +
      '* **Consensus term** adds the redundant gate that covers both cells; it does not change F at all, but it holds the output steady while C changes.\n' +
      '* The model passes on every pulse (transport delay). Real gates swallow pulses much shorter than their own delay, so very narrow glitches may not survive.',
    defaults: { scene: 'sop', A: 1, B: 1, C: 1, D: 1, consensus: false, auto: true, tInv: 1, t1: 1.5, t2: 1.5, tOut: 1.5 },
    create(root, params, ctx) {
      let scene = SCENES[params.scene] ? params.scene : 'sop';
      let inp = { A: bit(params.A, 1), B: bit(params.B, 1), C: bit(params.C, 1), D: bit(params.D, 1) };
      let cons = !!params.consensus;
      let auto = params.auto !== false;
      const dl = { tInv: num(params.tInv, 1, 0, 3), t1: num(params.t1, 1.5, 0.5, 4), t2: num(params.t2, 1.5, 0.5, 4), tOut: num(params.tOut, 1.5, 0.5, 3) };
      let t = 0;
      let H = null;
      let sig = null; // derived histories
      let trig = null; // time of the last input change
      let nextAuto = 3;
      let counter = null;
      let trigGlitch = !!params.trigGlitch;

      function bit(v, def) {
        return v == null ? def : v ? 1 : 0;
      }
      function num(v, def, lo, hi) {
        v = Number(v);
        if (!isFinite(v)) v = def;
        return Math.max(lo, Math.min(hi, v));
      }
      const S = () => SCENES[scene];
      const fs = () => S().f(inp.A, inp.B, inp.C, inp.D);
      const Dmax = () => dl.tInv + Math.max(dl.t1, dl.t2) + dl.tOut + 1e-6;
      const hazardCond = () => Object.keys(S().hazard).every((k) => inp[k] === S().hazard[k]);
      /** Predicted glitch: the term with the inverter sees C later by t_NOT. */
      function predicted() {
        const late = dl.tInv + (S().invTerm === 0 ? dl.t1 : dl.t2);
        const early = S().invTerm === 0 ? dl.t2 : dl.t1;
        return { width: Math.abs(late - early), lateBy: late - early };
      }
      function resetCounter() {
        counter = { since: t, done: new Set(), glitches: 0, last: 0, max: 0, kind: null, edge: null, cChanges: 0, events: [] };
      }
      function resetAll() {
        t = 0;
        H = {};
        ['A', 'B', 'C', 'D'].forEach((k) => (H[k] = K.hist(inp[k])));
        trig = null;
        nextAuto = 3;
        resetCounter();
      }
      resetAll();

      /* ---------------------------------------------------------- transport-delay model */
      function derive(ins, d, fn) {
        const times = new Set();
        ins.forEach((Hx) => Hx.h.forEach(([tc]) => isFinite(tc) && times.add(tc)));
        const out = K.hist(fn(ins.map((Hx) => Hx.h[0][1])));
        [...times].sort((a, b) => a - b).forEach((tc) => {
          const v = fn(ins.map((Hx) => K.at(Hx, tc)));
          if (v !== out.v) {
            out.v = v;
            out.h.push([tc + d, v]);
          }
        });
        return out;
      }
      function rebuild() {
        const sc = S();
        const and = (xs) => (xs.every(Boolean) ? 1 : 0);
        const or = (xs) => (xs.some(Boolean) ? 1 : 0);
        const tf = sc.termType === 'AND' ? and : or;
        const of = sc.outType === 'AND' ? and : or;
        const Cn = derive([H.C], dl.tInv, (x) => (x[0] ? 0 : 1));
        const src = (n) => (n === '~C' ? Cn : H[n]);
        const P = sc.terms.map((tm, i) => derive(tm.map(src), i === 0 ? dl.t1 : dl.t2, tf));
        const P3 = derive(sc.cons.map(src), dl.t2, tf);
        const outs = cons ? [P[0], P[1], P3] : [P[0], P[1]];
        const F = derive(outs, dl.tOut, of);
        sig = { Cn, P1: P[0], P2: P[1], P3, F };
      }
      /** Look at every input change whose effects are complete and classify the output. */
      function analyze() {
        const dm = Dmax();
        const evts = new Set();
        ['A', 'B', 'C', 'D'].forEach((k) => H[k].h.forEach(([tc]) => isFinite(tc) && tc >= counter.since && evts.add(tc)));
        [...evts].sort((a, b) => a - b).forEach((te) => {
          const key = te.toFixed(6);
          if (counter.done.has(key) || t < te + dm) return;
          counter.done.add(key);
          const cEdge = H.C.h.some(([tc]) => tc === te) ? (K.at(H.C, te) ? 'rising' : 'falling') : null;
          if (cEdge) counter.cChanges++;
          const at = (tt) => S().f(K.at(H.A, tt), K.at(H.B, tt), K.at(H.C, tt), K.at(H.D, tt));
          const F0 = at(te - 1e-6);
          const F1 = at(te);
          // output changes inside the window
          const ch = sig.F.h.filter(([tc]) => tc > te && tc <= te + dm);
          let v = K.at(sig.F, te);
          let tPrev = te;
          let width = 0;
          ch.forEach(([tc, vv]) => {
            if (v !== F1 && F0 === F1) width += tc - Math.max(tPrev, te);
            v = vv;
            tPrev = tc;
          });
          let kind = null;
          if (F0 === F1 && ch.length) kind = F0 ? 'static-1' : 'static-0';
          else if (F0 !== F1 && ch.length > 1) kind = 'dynamic';
          if (kind) {
            counter.glitches++;
            counter.kind = kind;
            counter.edge = cEdge;
            counter.last = width;
            counter.max = Math.max(counter.max, width);
            counter.events.push({ t: te, width, kind });
          }
        });
      }

      function setInput(k, v) {
        v = v ? 1 : 0;
        if (inp[k] === v) return;
        inp[k] = v;
        K.push(H[k], t, v, KEEP);
        trig = t;
      }
      function step(tEnd) {
        while (auto && nextAuto <= tEnd) {
          t = Math.max(t, nextAuto);
          setInput('C', inp.C ? 0 : 1);
          nextAuto = t + PERIOD;
        }
        t = Math.max(t, tEnd);
      }

      /* ---------------------------------------------------------- geometry */
      const CW = 440, CH = 254; // circuit design box
      const KW = 210, KH = 232; // K-map design box
      const SH = 190; // analyzer height
      const narrow = (w) => w < 760;
      const heightFor = (w) => {
        if (narrow(w)) {
          const s = Math.min(1.1, (w - 8) / CW);
          return CH * s + KH + SH + 30;
        }
        const s = Math.min(1.2, (w - KW - 30) / CW);
        return Math.max(CH * s, KH) + SH + 24;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      function layout() {
        const W = c.W;
        if (narrow(W)) {
          const s = Math.min(1.1, (W - 8) / CW);
          return { cir: { s, ox: (W - CW * s) / 2, oy: 4 }, km: { ox: (W - KW) / 2, oy: CH * s + 10 }, sc: { x: 4, y: CH * s + KH + 20, w: W - 8, h: SH } };
        }
        const s = Math.min(1.2, (W - KW - 30) / CW);
        const top = Math.max(CH * s, KH);
        return { cir: { s, ox: 6, oy: (top - CH * s) / 2 }, km: { ox: W - KW - 8, oy: (top - KH) / 2 + 4 }, sc: { x: 6, y: top + 14, w: W - 12, h: SH } };
      }

      /* ---------------------------------------------------------- drawing */
      const lvl = (v) => K.lc(v);
      function drawCircuit(L, tt) {
        const { s, ox, oy } = L.cir;
        const P = (x, y) => [ox + x * s, oy + y * s];
        const Z = (v) => v * s;
        const F = (v) => Math.max(9.5, v * s); // font sizes stay readable on phones
        const sc = S();
        const now = (Hx) => K.at(Hx, t);
        const rails = { A: 34, B: 58, C: 82, D: 106 };
        const vals = { A: now(H.A), B: now(H.B), C: now(H.C), D: now(H.D), '~C': now(sig.Cn) };
        // input rails
        Object.keys(rails).forEach((k) => {
          K.wire(g, [P(rails[k], 34), P(rails[k], 226)], vals[k]);
          K.pad(g, ...P(rails[k], 24), k, vals[k], { size: Z(19), fs: F(11.5), side: 'above', labelSize: F(12) });
        });
        // gates
        const gx = 214, gw = 58;
        const gy = [26, 98, 168];
        const gh = [44, 54, 54];
        const ins = [sc.terms[0], sc.terms[1], sc.cons];
        const outV = [now(sig.P1), now(sig.P2), now(sig.P3)];
        const outs = [];
        ins.forEach((list, i) => {
          const dim = i === 2 && !cons;
          const pins = K.pins(sc.termType, ...P(gx, gy[i]), Z(gw), Z(gh[i]), list.length);
          list.forEach((n, j) => {
            const [px, py] = pins.ins[j];
            const yy = (py - oy) / s;
            if (n === '~C') {
              // NOT gate on the way from the C rail
              const nx = 128, nw = 34, nh = 24;
              const pn = K.pins('NOT', ...P(nx, yy - nh / 2), Z(nw), Z(nh), 1);
              K.wire(g, [P(rails.C, yy), pn.ins[0]], vals.C, { dash: dim ? [4, 4] : null });
              K.gate(g, 'NOT', ...P(nx, yy - nh / 2), Z(nw), Z(nh), { dim });
              K.wire(g, [pn.out, [px, py]], vals['~C'], { dash: dim ? [4, 4] : null });
              D.dot(g, ...P(rails.C, yy), Z(3), lvl(vals.C));
              K.lbl(g, '~C', ...P(nx + nw + 12, yy - 10), { size: F(11), bold: true, color: tt.muted });
            } else {
              K.wire(g, [P(rails[n], yy), [px, py]], vals[n], { dash: dim ? [4, 4] : null });
              D.dot(g, ...P(rails[n], yy), Z(3), lvl(vals[n]));
            }
          });
          K.gate(g, sc.termType, ...P(gx, gy[i]), Z(gw), Z(gh[i]), { inputs: list.length, dim });
          outs.push(pins.out);
          D.label(g, i === 2 ? 'consensus' : 'P_{' + (i + 1) + '}', ...P(gx + gw / 2 - 4, gy[i] - 6), { align: 'center', size: F(10.5), color: i === 2 ? (cons ? tt.good : tt.muted) : tt.muted, bold: i === 2 && cons });
        });
        // output gate
        const ox2 = 340, ow = 58, oy2 = 82, oh = 80;
        const pins = K.pins(sc.outType, ...P(ox2, oy2), Z(ow), Z(oh), 3);
        const route = [
          [outs[0], [ox2 - 22, (outs[0][1] - oy) / s], pins.ins[0]],
          [outs[1], null, pins.ins[1]],
          [outs[2], [ox2 - 30, (outs[2][1] - oy) / s], pins.ins[2]],
        ];
        route.forEach(([a, mid, b], i) => {
          if (i === 2 && !cons) return;
          const pts = mid ? [a, P(mid[0], mid[1]), [P(mid[0], 0)[0], b[1]], b] : [a, [a[0] + (b[0] - a[0]) * 0.5, a[1]], [a[0] + (b[0] - a[0]) * 0.5, b[1]], b];
          K.wire(g, pts, outV[i]);
        });
        K.gate(g, sc.outType, ...P(ox2, oy2), Z(ow), Z(oh), { inputs: 3 });
        const Fv = now(sig.F);
        K.wire(g, [pins.out, P(414, oy2 + oh / 2)], Fv);
        K.pad(g, ...P(424, oy2 + oh / 2), 'F', Fv, { size: Z(20), fs: F(12), side: 'above', labelSize: F(12) });
        // expression under the drawing
        const ex = sc.expr.concat(cons ? [sc.consExpr] : []);
        let xx = P(130, 0)[0];
        const yy = P(0, 244)[1];
        ex.forEach((piece) => {
          const txt = Array.isArray(piece) ? piece[0] : piece;
          const w = Array.isArray(piece) ? K.lbl(g, '~' + txt, xx, yy, { size: F(12.5), bold: true, color: tt.ink }) : D.label(g, txt, xx, yy, { size: F(12.5), bold: true, color: cons && piece === sc.consExpr ? tt.good : tt.ink });
          xx += w;
        });
      }

      function drawKmap(L, tt) {
        const { ox, oy } = L.km;
        const cs = 38;
        const x0 = ox + 46, y0 = oy + 56;
        const sc = S();
        const cur = inp.A * 8 + inp.B * 4 + inp.C * 2 + inp.D;
        D.label(g, sc.mark ? 'K-map: the 1s of F' : 'K-map: the 0s of F', ox, oy + 8, { size: 12, bold: true, color: tt.ink });
        D.label(g, 'CD', x0 - 6, y0 - 22, { align: 'right', size: 11.5, bold: true, color: tt.muted });
        D.label(g, 'AB', x0 - 26, y0 - 6, { align: 'center', size: 11.5, bold: true, color: tt.muted });
        for (let k = 0; k < 4; k++) {
          D.label(g, GRAY[k].toString(2).padStart(2, '0'), x0 + k * cs + cs / 2, y0 - 9, { align: 'center', size: 11, mono: true, color: tt.muted });
          D.label(g, GRAY[k].toString(2).padStart(2, '0'), x0 - 8, y0 + k * cs + cs / 2, { align: 'right', size: 11, mono: true, color: tt.muted });
        }
        for (let r = 0; r < 4; r++) {
          for (let cc = 0; cc < 4; cc++) {
            const m = mt(r, cc);
            const v = sc.f(m >> 3 & 1, m >> 2 & 1, m >> 1 & 1, m & 1);
            const x = x0 + cc * cs, y = y0 + r * cs;
            g.save();
            g.strokeStyle = tt.line;
            g.lineWidth = 1;
            g.strokeRect(x, y, cs, cs);
            g.restore();
            if (v === sc.mark) D.label(g, String(v), x + cs / 2, y + cs / 2 + 1, { align: 'center', size: 15, bold: true, mono: true, color: tt.digital });
            D.label(g, String(m), x + 3, y + 8, { size: 8.5, color: tt.muted });
            if (m === cur) {
              g.save();
              g.strokeStyle = tt.accent;
              g.lineWidth = 2.5;
              g.strokeRect(x + 2, y + 2, cs - 4, cs - 4);
              g.restore();
            }
          }
        }
        const cols = [O.blockColors(tt)[4], O.blockColors(tt)[1]];
        const loop = (cells, color, ins, dash) => {
          const rs = new Set(), cs2 = new Set();
          cells.forEach((m) => {
            for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) if (mt(r, q) === m) (rs.add(r), cs2.add(q));
          });
          const segs = (set) => {
            const a = [...set].sort((p, q) => p - q);
            if (a.includes(0) && a.includes(3) && a.length < 4 && !(a.includes(1) && a.includes(2))) {
              // wraps around the edge
              return [[a.filter((v) => v >= 2)[0], 4.6], [-0.6, a.filter((v) => v <= 1).slice(-1)[0] + 1]];
            }
            return [[a[0], a[a.length - 1] + 1]];
          };
          g.save();
          g.beginPath();
          g.rect(x0 - 2, y0 - 2, 4 * cs + 4, 4 * cs + 4);
          g.clip();
          g.strokeStyle = color;
          g.lineWidth = 2.4;
          if (dash) g.setLineDash(dash);
          segs(rs).forEach(([r0, r1]) => segs(cs2).forEach(([c0, c1]) => {
            D.roundRect(g, x0 + c0 * cs + ins, y0 + r0 * cs + ins, (c1 - c0) * cs - 2 * ins, (r1 - r0) * cs - 2 * ins, 10);
            g.stroke();
          }));
          g.restore();
        };
        loop(sc.groups[0], cols[0], 4);
        loop(sc.groups[1], cols[1], 7);
        if (cons) loop(sc.consCells, tt.good, 10, [5, 3]);
        // the hazardous move
        if (hazardCond()) {
          const pos = (m) => {
            for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) if (mt(r, q) === m) return [x0 + q * cs + cs / 2, y0 + r * cs + cs / 2];
            return [0, 0];
          };
          const [a, b] = sc.hz.map(pos);
          const wrap = Math.abs(a[0] - b[0]) > cs * 1.5;
          g.save();
          g.strokeStyle = cons ? tt.good : tt.bad;
          g.fillStyle = cons ? tt.good : tt.bad;
          g.lineWidth = 2;
          if (!wrap) D.arrow(g, a[0] + 8, a[1] + 12, b[0] - 8, b[1] + 12, { color: cons ? tt.good : tt.bad, width: 2, head: 6, both: true });
          else {
            D.arrow(g, a[0] - 6, a[1] + 13, x0 - 8, a[1] + 13, { color: cons ? tt.good : tt.bad, width: 2, head: 6 });
            D.arrow(g, b[0] + 6, b[1] + 13, x0 + 4 * cs + 8, b[1] + 13, { color: cons ? tt.good : tt.bad, width: 2, head: 6 });
          }
          g.restore();
        }
        const yL = y0 + 4 * cs + 14;
        const items = [[S().termText[0], cols[0]], [S().termText[1], cols[1]]];
        if (cons) items.push([S().termText[2], tt.good]);
        let lx = ox + 2;
        items.forEach(([txt, col]) => {
          g.save();
          g.fillStyle = col;
          g.fillRect(lx, yL - 5, 10, 10);
          g.restore();
          lx += 14 + D.label(g, txt, lx + 14, yL, { size: 11, color: tt.ink }) + 10;
        });
      }

      function drawScope(L, tt) {
        const r = L.sc;
        let tg = trig;
        let what = 'triggered on the last input change';
        if (trigGlitch) {
          const ev = counter.events.filter((e) => e.width > 0).slice(-1)[0];
          if (ev) {
            tg = ev.t;
            what = 'triggered on the last glitch';
          } else what = 'waiting for a glitch';
        }
        const t0 = tg == null ? Math.max(0, t - SPAN + PRE) - PRE : tg - PRE;
        const t1 = t0 + SPAN;
        const rows = [
          { name: 'C', H: H.C, color: tt.digital },
          { name: '~C', H: sig.Cn, color: tt.digital },
          { name: 'P_{1}', H: sig.P1, color: O.blockColors(tt)[4] },
          { name: 'P_{2}', H: sig.P2, color: O.blockColors(tt)[1] },
        ];
        if (cons) rows.push({ name: 'P_{3}', H: sig.P3, color: tt.good });
        rows.push({ name: 'F', H: sig.F, color: tt.warn });
        // shade the glitch(es) in the window
        const shade = counter.events.filter((e) => e.t >= t0 && e.t <= t1 && e.width > 0).map((e) => {
          const chs = sig.F.h.filter(([tc]) => tc > e.t && tc <= e.t + Dmax());
          return chs.length >= 2 ? { a: chs[0][0], b: chs[chs.length - 1][0], color: K.rgba(tt.bad, tt.dark ? 0.22 : 0.13) } : null;
        }).filter(Boolean);
        const wv = K.wave(g, { x: r.x, y: r.y + 18, w: r.w, h: r.h - 18 }, rows, { t0, t1, now: t, grid: 1, labelW: 44, shade });
        D.label(g, 'Logic analyzer — ' + what + (r.w > 480 ? ' (grid: 1 ns)' : ''), r.x + 4, r.y + 7, { size: 11.5, bold: true, color: tt.muted });
        counter.events.filter((e) => e.t >= t0 && e.t <= t1 && e.width > 0).forEach((e) => {
          const chs = sig.F.h.filter(([tc]) => tc > e.t && tc <= e.t + Dmax());
          if (chs.length < 2) return;
          const xa = wv.X(chs[0][0]), xb = wv.X(chs[chs.length - 1][0]);
          const yy = r.y + 18 + (rows.length - 1) * wv.rowH + 6;
          D.label(g, 'glitch ' + e.width.toFixed(1) + ' ns', Math.min(r.x + r.w - 70, (xa + xb) / 2 + 8 + (xb - xa) / 2), yy, { size: 11, bold: true, color: tt.bad, bg: K.rgba(tt.panel, 0.85) });
        });
      }

      const say = K.narrator(ctx);
      function narrate() {
        const sc = S();
        const p = predicted();
        const hz = Object.keys(sc.hazard).map((k) => k).join(' = ') + ' = ' + sc.hazard.A;
        if (!hazardCond()) {
          say('F = **' + fs() + '**. The other inputs are not at the hazard values (' + hz + '), so a change of C keeps one term steady and nothing glitches.');
          return;
        }
        if (cons) {
          say('Consensus term on: while C changes, **' + sc.termText[2] + '** holds F at ' + (sc.mark ? '1' : '0') + '. Glitches since the last change of the circuit: **' + counter.glitches + '**.');
          return;
        }
        const edge = scene === 'sop' ? (p.lateBy > 0 ? 'falls' : 'rises') : (p.lateBy > 0 ? 'rises' : 'falls');
        if (p.width < 1e-9) {
          say('With these delays C̄ arrives exactly when the other term changes, so the transport model shows no glitch — but any real mismatch would. The hazard is still there.');
          return;
        }
        say('Hazard condition: ' + hz + '. When C **' + edge + '**, the term that is about to hold F changes ' + p.width.toFixed(1) + ' ns too late, so F flips to ' + (sc.mark ? '0' : '1') + ' for about ' + p.width.toFixed(1) + ' ns: a **' + sc.kind + ' hazard**. Measured so far: ' + counter.glitches + ' glitch' + (counter.glitches === 1 ? '' : 'es') + (counter.glitches ? ', last ' + counter.last.toFixed(1) + ' ns' : '') + '.');
      }

      let L = null;
      let lastKey = '';
      const loop = ctx.loop((dt) => {
        step(t + dt * RATE);
        frame();
      });
      function frame() {
        rebuild();
        analyze();
        const tt = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H;
        if (key !== lastKey || !L) {
          L = layout();
          lastKey = key;
        }
        drawCircuit(L, tt);
        drawKmap(L, tt);
        drawScope(L, tt);
        narrate();
        roF.set(String(K.at(sig.F, t)));
        roG.set(String(counter.glitches));
        roW.set(counter.glitches ? counter.last.toFixed(1) + ' ns' : '—');
        const p = predicted();
        roP.set(hazardCond() && !cons ? p.width.toFixed(1) + ' ns' : '0 (no hazard)');
        ctx.emit(api.state());
      }

      /* ---------------------------------------------------------- controls */
      ctx.playbar(loop, {
        reset: () => {
          resetAll();
          rebuild();
          lastKey = '';
        },
      });
      const roF = ctx.readout('F');
      const roG = ctx.readout('Glitches', { color: 'var(--bad)' });
      const roW = ctx.readout('Last glitch width', { color: 'var(--bad)' });
      const roP = ctx.readout('Predicted width');
      const configChanged = () => {
        rebuild();
        resetCounter();
        loop.redraw();
      };
      const sceneSeg = ctx.segmented({
        label: 'Circuit',
        options: [['sop', 'SOP: AC̄ + BCD'], ['pos', 'POS: (A + C)(B + C̄ + D)']],
        value: scene,
        onChange: (v) => {
          scene = v;
          const hz = SCENES[v].hazard;
          Object.keys(hz).forEach((k) => {
            setInput(k, hz[k]);
            togs[k].set(hz[k]);
          });
          configChanged();
        },
      });
      const gIn = ctx.group('Inputs');
      const togs = {};
      ['A', 'B', 'D'].forEach((k) => {
        togs[k] = K.toggle(gIn, { label: k, value: !!inp[k], onChange: (v) => { setInput(k, v); loop.redraw(); } });
      });
      K.button(gIn, 'Toggle C', () => {
        setInput('C', inp.C ? 0 : 1);
        if (auto) nextAuto = t + PERIOD;
        // without animation, jump to the moment the change has gone through
        K.kick(loop, { settle: () => (t += Dmax() + 0.5) });
        loop.redraw();
      });
      const autoTog = K.toggle(gIn, { label: 'Toggle C every 12 ns', value: auto, onChange: (v) => { auto = !!v; nextAuto = t + 1; K.kick(loop); } });
      ctx.toggle({ label: 'Trigger on glitches only', value: trigGlitch, onChange: (v) => { trigGlitch = !!v; loop.redraw(); } });
      const consTog = ctx.toggle({ label: 'Add the consensus term', value: cons, onChange: (v) => { cons = !!v; configChanged(); } });
      const sl = {
        tInv: ctx.slider({ label: 'NOT delay', min: 0, max: 3, step: 0.1, value: dl.tInv, unit: ' ns', onChange: (v) => { dl.tInv = v; configChanged(); } }),
        t1: ctx.slider({ label: 'Gate P₁ delay', min: 0.5, max: 4, step: 0.1, value: dl.t1, unit: ' ns', onChange: (v) => { dl.t1 = v; configChanged(); } }),
        t2: ctx.slider({ label: 'Gate P₂ delay', min: 0.5, max: 4, step: 0.1, value: dl.t2, unit: ' ns', onChange: (v) => { dl.t2 = v; configChanged(); } }),
        tOut: ctx.slider({ label: 'Output gate delay', min: 0.5, max: 3, step: 0.1, value: dl.tOut, unit: ' ns', onChange: (v) => { dl.tOut = v; configChanged(); } }),
      };

      const api = {
        state() {
          const p = predicted();
          return {
            scene,
            A: inp.A,
            B: inp.B,
            C: inp.C,
            D: inp.D,
            consensus: cons,
            auto,
            tInv: dl.tInv,
            t1: dl.t1,
            t2: dl.t2,
            tOut: dl.tOut,
            F: sig ? K.at(sig.F, t) : fs(),
            Fstatic: fs(),
            glitches: counter.glitches,
            lastWidth: counter.glitches ? Math.round(counter.last * 100) / 100 : 0,
            maxWidth: Math.round(counter.max * 100) / 100,
            lastKind: counter.kind,
            lastEdge: counter.edge,
            cChanges: counter.cChanges,
            hazardCondition: hazardCond(),
            expectedWidth: hazardCond() && !cons ? Math.round(p.width * 100) / 100 : 0,
          };
        },
        set(p) {
          let cfg = false;
          if (p.scene && SCENES[p.scene] && p.scene !== scene) {
            scene = p.scene;
            sceneSeg.set(scene);
            cfg = true;
          }
          ['tInv', 't1', 't2', 'tOut'].forEach((k) => {
            if (p[k] != null) {
              const lim = { tInv: [0, 3], t1: [0.5, 4], t2: [0.5, 4], tOut: [0.5, 3] }[k];
              dl[k] = num(p[k], dl[k], lim[0], lim[1]);
              sl[k].set && sl[k].set(dl[k]);
              cfg = true;
            }
          });
          if (p.consensus != null) {
            cons = !!p.consensus;
            consTog.input.checked = cons;
            cfg = true;
          }
          if (p.auto != null) {
            auto = !!p.auto;
            autoTog.set(auto);
            nextAuto = t + PERIOD;
          }
          ['A', 'B', 'D'].forEach((k) => {
            if (p[k] != null) {
              setInput(k, p[k]);
              togs[k].set(inp[k]);
            }
          });
          // let every change settle (12 ns apart, so one change's effects are over before the next)
          t += SET_GAP;
          if (cfg) resetCounter();
          const toggles = p.toggle === true ? 1 : Number(p.toggle) || 0;
          if (p.C != null && (p.C ? 1 : 0) !== inp.C) {
            setInput('C', p.C);
            t += SET_GAP;
          }
          for (let k = 0; k < toggles; k++) {
            setInput('C', inp.C ? 0 : 1);
            t += SET_GAP;
          }
          if (auto) nextAuto = t + PERIOD;
          rebuild();
          analyze();
          loop.redraw();
        },
        destroy() {},
      };
      rebuild();
      return api;
    },
  });
})();
