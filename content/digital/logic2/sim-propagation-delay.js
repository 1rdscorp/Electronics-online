/* Sim: propagation-delay (interactive) — two scenes.
 *   chain:  an edge travels through a chain of 1–6 CMOS inverters. Each output charges its load
 *           capacitance through the transistor on-resistance (an RC curve), so the edge leaves every
 *           gate a little later and a little slower. Fan-out adds load and slows everything down.
 *           A triggered scope view shows each node, the 50 % points and the measured delays.
 *   glitch: a 2-to-1 multiplexer with A = B = 1 should hold Y = 1, but when S falls the inverted path
 *           is late and Y dips to 0 for a moment (a static-1 hazard). An extra "consensus" gate A·B
 *           removes it. Uses the event-driven gate simulator of EL.blocksKit.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const L2 = EL.logic2Kit;

  // electrical model of one inverter stage (first-order RC)
  const RP = 2.0e3; // PMOS on-resistance, Ω
  const RN = 1.6e3; // NMOS on-resistance, Ω
  const CSELF = 0.3e-12; // own output + wiring capacitance, F
  const CIN = 0.5e-12; // input capacitance of one gate input, F
  const LN2 = Math.LN2;
  const GD = { W: 560, H: 252 }; // design box of the glitch circuit

  function hex2rgb(c) {
    c = String(c).trim();
    let m = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
    if (m) c = '#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
    m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
    if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
    m = c.match(/rgba?\(([^)]+)\)/);
    if (m) return m[1].split(',').slice(0, 3).map((x) => Number(x));
    return [128, 128, 128];
  }
  function mix(c1, c2, f) {
    const a = hex2rgb(c1), b = hex2rgb(c2);
    f = Math.max(0, Math.min(1, f));
    return 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * f)).join(',') + ')';
  }

  /** Delays of one stage for a given fan-out, in ns. */
  function stage(F) {
    const C = CSELF + F * CIN;
    const tauP = RP * C * 1e9, tauN = RN * C * 1e9;
    return { C, tauP, tauN, tplh: LN2 * tauP, tphl: LN2 * tauN, tr: Math.log(9) * tauP, tf: Math.log(9) * tauN };
  }

  EL.sim('propagation-delay', {
    title: 'Propagation delay, fan-out and glitches',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'Send an edge through a chain of CMOS inverters and measure $t_{PLH}$ and $t_{PHL}$ on a triggered scope; add fan-out and watch every edge slow down. A second scene shows how unequal path delays make a glitch.',
    howto:
      '* **Gate chain**: choose how many inverters the edge passes through and how many gate inputs each output drives (**fan-out**). The input A switches by itself (or press *Send an edge*).\n' +
      '* Each output is a capacitor charged through a transistor, so it rises along an RC curve. A gate switches when its input crosses **50 %**; the delay is measured between 50 % points.\n' +
      '* The scope triggers on every edge of A. The readouts give the measured delay for a rising and a falling input, and their average.\n' +
      '* **Glitch**: a 2-to-1 multiplexer with A = B = 1. When S falls, the path through the inverter is late, so for a moment neither AND gate outputs 1. Add the consensus gate to remove the glitch.',
    defaults: { scene: 'chain', n: 2, fanout: 1, auto: true, consensus: false, inv: 2 },
    create(root, params, ctx) {
      let scene = params.scene === 'glitch' ? 'glitch' : 'chain';
      let n = Math.max(1, Math.min(6, Math.round(params.n || 2)));
      let F = Math.max(1, Math.min(8, Math.round(params.fanout || 1)));
      let auto = params.auto !== false;
      let consensus = !!params.consensus;
      let invDelay = Math.max(0.5, Math.min(3, Number(params.inv) || 2));
      const say = K.narrator(ctx);

      const heightFor = (w) => (scene === 'glitch' ? (w < 560 ? 192 + ((w - 12) / GD.W) * (GD.H + 18) : 470) : w < 560 ? 520 : 470);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let hits = [];

      /* ============================================================ chain engine */
      let T = 0; // ns
      let st = stage(F);
      let nodes = [];
      let pending = []; // pending crossing per node: {t, target} or null
      let lastEdge = { t: -1e9, dir: 0 };
      let meas = { rise: null, fall: null };
      let frame = null; // {t0, span, dir}
      let nextAuto = 0;

      function chainTotals() {
        let rise = 0, fall = 0;
        for (let k = 1; k <= n; k++) {
          rise += k % 2 ? st.tphl : st.tplh;
          fall += k % 2 ? st.tplh : st.tphl;
        }
        return { rise, fall, avg: (rise + fall) / 2 };
      }
      function resetChain() {
        st = stage(F);
        T = 0;
        nodes = [];
        for (let k = 0; k <= n; k++) {
          const lv = k % 2 ? 1 : 0; // A = 0, then alternating
          nodes.push({ L: lv, tr: [{ t0: -1e9, v0: lv, target: lv, tau: 0 }], cross: [] });
        }
        pending = Array(n + 1).fill(null);
        lastEdge = { t: -1e9, dir: 0 };
        meas = { rise: null, fall: null };
        frame = null;
        nextAuto = 0.6;
      }
      const vAt = (nd, t) => {
        const tr = nd.tr;
        let i = tr.length - 1;
        while (i > 0 && tr[i].t0 > t) i--;
        const r = tr[i];
        if (r.tau <= 0) return t >= r.t0 ? r.target : r.v0;
        return r.target + (r.v0 - r.target) * Math.exp(-Math.max(0, t - r.t0) / r.tau);
      };
      function startTransition(k, t, target) {
        const nd = nodes[k];
        const v0 = vAt(nd, t);
        const tau = target ? st.tauP : st.tauN;
        nd.tr.push({ t0: t, v0, target, tau });
        if (nd.tr.length > 40) nd.tr.splice(1, 1);
        pending[k] = null;
        if (target === nd.L) return; // heading back to where it was: no crossing
        let tc;
        if (target === 0) tc = v0 > 0.5 ? t + tau * Math.log(v0 / 0.5) : t;
        else tc = v0 < 0.5 ? t + tau * Math.log((1 - v0) / 0.5) : t;
        pending[k] = { t: tc, target, start: t };
      }
      function cross(k, t, level) {
        const nd = nodes[k];
        nd.L = level;
        nd.cross.push([t, level]);
        if (nd.cross.length > 20) nd.cross.shift();
        if (k === n && lastEdge.dir) {
          const d = t - lastEdge.t;
          if (lastEdge.dir > 0) meas.rise = d;
          else meas.fall = d;
          lastEdge.done = t;
        }
        if (k < n) startTransition(k + 1, t, 1 - level);
      }
      function toggleA(t) {
        const a = nodes[0];
        const lv = 1 - a.L;
        a.tr.push({ t0: t, v0: lv ? 0 : 1, target: lv, tau: 0 });
        if (a.tr.length > 40) a.tr.splice(1, 1);
        lastEdge = { t, dir: lv ? 1 : -1, done: null };
        const tot = chainTotals();
        const span = niceSpan((lv ? tot.rise : tot.fall) + 2.4 * Math.max(st.tauP, st.tauN) + 0.6);
        frame = { t0: t - span * 0.08, span, dir: lastEdge.dir };
        cross(0, t, lv);
      }
      function niceSpan(x) {
        const steps = [4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80];
        for (const s of steps) if (x <= s) return s;
        return 100;
      }
      const SETTLE = 9; // time constants between the output crossing and the next edge
      function runChain(tEnd) {
        for (let guard = 0; guard < 200; guard++) {
          // next event: a crossing or the next auto edge
          let kk = -1, tt = Infinity;
          pending.forEach((p, k) => {
            if (p && p.t < tt) {
              tt = p.t;
              kk = k;
            }
          });
          // the next edge waits until every node has settled completely (9 time constants), so that
          // each measured delay starts from a full logic level and equals the calculated one
          const settleT = lastEdge.done != null ? lastEdge.done + SETTLE * Math.max(st.tauP, st.tauN) : Infinity;
          const autoT = auto ? Math.max(nextAuto, Math.min(settleT, lastEdge.t + 400)) : Infinity;
          if (auto && tt === Infinity && autoT <= tEnd) {
            T = autoT;
            toggleA(T);
            nextAuto = 0;
            continue;
          }
          if (tt > tEnd) break;
          T = tt;
          const p = pending[kk];
          pending[kk] = null;
          cross(kk, tt, p.target);
        }
        T = Math.max(T, tEnd);
      }

      /* ============================================================ glitch engine (blocksKit net) */
      let GN = null, GW = null;
      let glitches = 0, lastGlitch = null, yFall = null;
      let nextS = 2;
      function makeGlitch() {
        const N = K.net({ wireDelay: 0.25, keep: 60 });
        N.signal('A', 1);
        N.signal('B', 1);
        N.signal('S', 1);
        N.signal('Sn', 0);
        N.signal('P1', 0);
        N.signal('P2', 1);
        N.signal('P3', 1);
        N.signal('Y', 1);
        N.gate('inv', (x) => !x[0], 'Sn', invDelay);
        N.gate('and1', (x) => x[0] && x[1], 'P1', 1);
        N.gate('and2', (x) => x[0] && x[1], 'P2', 1);
        N.gate('and3', (x) => x[0] && x[1], 'P3', 1);
        N.gate('or', (x) => x[0] || x[1] || (consensus && x[2]), 'Y', 1);
        GW = {
          A1: N.wire('A', [['and1', 0]]),
          A3: N.wire('A', [['and3', 0]]),
          Sinv: N.wire('S', [['inv', 0]]),
          Sand: N.wire('S', [['and2', 0]]),
          B2: N.wire('B', [['and2', 1]]),
          B3: N.wire('B', [['and3', 1]]),
          Sn: N.wire('Sn', [['and1', 1]]),
          P1: N.wire('P1', [['or', 0]]),
          P2: N.wire('P2', [['or', 1]]),
          P3: N.wire('P3', [['or', 2]]),
          Y: N.wire('Y'),
        };
        N.init();
        N.onChange = (name, v, t) => {
          if (name !== 'Y') return;
          if (!v) yFall = t;
          else if (yFall != null && t - yFall < 6) {
            glitches++;
            lastGlitch = t - yFall;
            yFall = null;
          } else yFall = null;
        };
        GN = N;
        nextS = GN.t + 2;
      }

      /* ============================================================ drawing: chain */
      function drawChain() {
        const t = ctx.theme();
        const W = c.W, H = c.H;
        const nar = W < 560;
        const cy = nar ? 74 : 70;
        const x0 = nar ? 40 : 60, x1 = W - (nar ? 40 : 66);
        const pitch = (x1 - x0) / (n + 0.6);
        const gw = Math.min(50, pitch * 0.5), gh = Math.min(36, gw * 0.75);
        const nodeCol = (k, tt) => mix(t.low, t.high, vAt(nodes[k], tt));
        const xs = [];
        for (let k = 1; k <= n; k++) xs.push(x0 + pitch * (k - 0.45));
        // wires
        let prevX = x0 + 12;
        for (let k = 1; k <= n; k++) {
          const gx = xs[k - 1] - gw / 2;
          const v = vAt(nodes[k - 1], T);
          D.wire(g, [[prevX, cy], [gx, cy]], { color: nodeCol(k - 1, T), width: 2.2 + v });
          prevX = gx + gw;
        }
        const vY = vAt(nodes[n], T);
        D.wire(g, [[prevX, cy], [x1 - 12, cy]], { color: nodeCol(n, T), width: 2.2 + vY });
        // loads
        for (let k = 1; k <= n; k++) {
          const extra = k < n ? F - 1 : F;
          if (extra <= 0) continue;
          const nx = k < n ? (xs[k - 1] + gw / 2 + xs[k] - gw / 2) / 2 : (xs[k - 1] + gw / 2 + x1 - 12) / 2;
          const col = nodeCol(k, T);
          const show = Math.min(extra, nar ? 2 : 4);
          const ly = cy + 30;
          D.wire(g, [[nx, cy], [nx, ly]], { color: col, width: 1.6 });
          D.dot(g, nx, cy, 3.2, col);
          const lw = 11, sp = 18;
          const bx0 = nx - ((show - 1) * sp) / 2;
          if (show > 1) D.wire(g, [[bx0, ly], [bx0 + (show - 1) * sp, ly]], { color: col, width: 1.4 });
          for (let j = 0; j < show; j++) {
            const lx = bx0 + j * sp;
            D.wire(g, [[lx, ly], [lx, ly + 5]], { color: col, width: 1.4 });
            g.save();
            g.globalAlpha = 0.75;
            D.gate(g, 'NOT', lx - lw / 2, ly + 5, lw, 12, { color: t.muted, fill: t.panel });
            g.restore();
          }
          D.label(g, extra === 1 ? '1 load' : extra + ' loads', nx, ly + 30, { align: 'center', size: 10, color: t.muted, bold: true });
        }
        // gates
        for (let k = 1; k <= n; k++) {
          const gx = xs[k - 1] - gw / 2;
          const p = pending[k];
          const busy = p ? Math.max(0, Math.min(1, (T - p.start) / Math.max(1e-6, p.t - p.start))) : -1;
          K.gate(g, 'NOT', gx, cy - gh / 2, gw, gh, { busy, label: 'G' + k, labelPos: 'above' });
        }
        // pads
        K.pad(g, x0, cy, 'A', nodes[0].L, { side: 'above', size: 22 });
        hits = [{ x: x0 - 16, y: cy - 34, w: 32, h: 50, name: 'A' }];
        K.pad(g, x1, cy, 'Y', nodes[n].L, { side: 'above', size: 22 });
        // scope
        const sy = cy + 78;
        drawScope({ x: 8, y: sy, w: W - 16, h: H - sy - 8 }, nar);
      }

      function drawScope(r, nar) {
        const t = ctx.theme();
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 8);
        g.fillStyle = t.scopeBg;
        g.fill();
        g.restore();
        const lw = nar ? 30 : 40;
        const px = r.x + lw, pw = r.w - lw - 10;
        const py = r.y + 24, ph = r.h - 46;
        const rows = n + 1;
        const rh = ph / rows;
        const fr = frame || { t0: -0.5, span: niceSpan(chainTotals().avg + 3), dir: 0 };
        const X = (tt) => px + ((tt - fr.t0) / fr.span) * pw;
        const div = fr.span <= 6 ? 0.5 : fr.span <= 12 ? 1 : fr.span <= 30 ? 2 : fr.span <= 60 ? 5 : 10;
        const tE = lastEdge.dir ? lastEdge.t : 0;
        // grid
        g.save();
        g.strokeStyle = t.scopeGrid;
        g.lineWidth = 1;
        g.beginPath();
        for (let tt = Math.ceil((fr.t0 - tE) / div) * div; tt <= fr.t0 - tE + fr.span + 1e-9; tt += div) {
          const xx = Math.round(X(tE + tt)) + 0.5;
          g.moveTo(xx, py);
          g.lineTo(xx, py + ph);
        }
        for (let k = 0; k <= rows; k++) {
          const yy = Math.round(py + k * rh) + 0.5;
          g.moveTo(px, yy);
          g.lineTo(px + pw, yy);
        }
        g.stroke();
        g.restore();
        // time labels
        const every = Math.max(1, Math.round((fr.span / div) / (nar ? 4 : 8)));
        let kk = 0;
        for (let tt = Math.ceil((fr.t0 - tE) / div) * div; tt <= fr.t0 - tE + fr.span + 1e-9; tt += div, kk++) {
          if (kk % every) continue;
          D.label(g, (Math.abs(tt) < 1e-9 ? '0' : EL.util.sig(tt, 3)) + (kk === 0 ? '' : ''), X(tE + tt), py + ph + 10, { align: 'center', size: 10, mono: true, color: t.scopeText });
        }
        D.label(g, nar ? EL.util.sig(div, 2) + ' ns/div' : 'Triggered on each edge of A · ' + EL.util.sig(div, 2) + ' ns/div', px, r.y + 11, { size: 11, color: t.scopeText, bold: true });
        D.label(g, 'time: ns after the A edge', px + pw, r.y + 11, { align: 'right', size: 10.5, color: t.scopeText });
        // traces
        const tEnd = Math.min(T, fr.t0 + fr.span);
        const tcol = (k) => (k === 0 ? t.trace1 : k === n ? t.trace2 : t.trace4);
        for (let k = 0; k < rows; k++) {
          const top = py + k * rh + rh * 0.18, bot = py + (k + 1) * rh - rh * 0.18;
          const Yv = (v) => bot - v * (bot - top);
          // 50 % line
          g.save();
          g.strokeStyle = L2.rgba(t.scopeText, 0.35);
          g.setLineDash([3, 4]);
          g.beginPath();
          g.moveTo(px, Yv(0.5));
          g.lineTo(px + pw, Yv(0.5));
          g.stroke();
          g.restore();
          const col = tcol(k);
          g.save();
          g.beginPath();
          g.rect(px, py, pw, ph);
          g.clip();
          g.strokeStyle = col;
          g.lineWidth = k === 0 || k === n ? 2.2 : 1.6;
          g.globalAlpha = k === 0 || k === n ? 1 : 0.8;
          g.shadowColor = col;
          g.shadowBlur = 4;
          g.beginPath();
          const N = Math.max(80, Math.floor(pw / 2));
          let started = false;
          for (let i = 0; i <= N; i++) {
            const tt = fr.t0 + (i / N) * fr.span;
            if (tt > tEnd) break;
            const v = vAt(nodes[k], tt);
            const x = X(tt), y = Yv(v);
            if (!started) {
              g.moveTo(x, y);
              started = true;
            } else g.lineTo(x, y);
          }
          if (k === 0 && lastEdge.dir && lastEdge.t >= fr.t0 && lastEdge.t <= tEnd) {
            // redraw A as an ideal step
          }
          g.stroke();
          g.restore();
          D.label(g, k === 0 ? 'A' : k === n ? 'Y' : 'N' + k, r.x + 8, (top + bot) / 2, { size: 11.5, bold: true, mono: true, color: col });
        }
        // measurement: A edge to Y crossing
        if (lastEdge.dir) {
          const xa = X(lastEdge.t);
          g.save();
          g.strokeStyle = L2.rgba(t.trace1, 0.7);
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(xa, py);
          g.lineTo(xa, py + ph);
          g.stroke();
          g.restore();
          if (lastEdge.done != null && lastEdge.done <= T) {
            const xy = X(lastEdge.done);
            g.save();
            g.strokeStyle = L2.rgba(t.trace2, 0.8);
            g.setLineDash([4, 3]);
            g.beginPath();
            g.moveTo(xy, py);
            g.lineTo(xy, py + ph);
            g.stroke();
            g.restore();
            const ym = py + ph - rh * 0.5;
            const d = lastEdge.done - lastEdge.t;
            const yRises = nodes[n].L === 1;
            if (xy - xa > 16) {
              D.arrow(g, xa + 2, ym, xy - 1, ym, { color: t.scopeText, width: 1.3, head: 6 });
              D.arrow(g, xy - 2, ym, xa + 1, ym, { color: t.scopeText, width: 1.3, head: 6 });
            }
            const lbl = (yRises ? 't_{PLH}' : 't_{PHL}') + ' = ' + L2.ns(d);
            // beside the crossing, on the side of the 50 % line that the output has just left (clear of the curve)
            D.label(g, lbl, Math.min(px + pw - 4, Math.max(xy + 6, xa + 6)), ym + (yRises ? 13 : -12), { size: 11.5, bold: true, mono: true, color: t.trace2, align: xy + 140 > px + pw ? 'right' : 'left' });
          }
        }
      }

      /* ============================================================ drawing: glitch */
      function drawGlitch() {
        const t = ctx.theme();
        const W = c.W, H = c.H;
        const nar = W < 560;
        const waveH = nar ? 168 : 160;
        const fit = K.fit(W - 8, H - waveH - 16, GD.W, GD.H, { max: 1.15 });
        const P = (x, y) => [fit.ox + 4 + x * fit.s, fit.oy + 4 + (y + 14) * fit.s];
        const M = (pts) => pts.map((p) => P(p[0], p[1]));
        const s = fit.s;
        const N = GN;
        const rails = { A: 36, S: 68, B: 100 };
        const gts = {
          inv: { x: 140, y: 66, w: 44, h: 30, type: 'NOT' },
          and1: { x: 268, y: 24, w: 60, h: 46, type: 'AND' },
          and2: { x: 268, y: 106, w: 60, h: 46, type: 'AND' },
          and3: { x: 268, y: 182, w: 60, h: 46, type: 'AND' },
          or: { x: 420, y: 80, w: 66, h: consensus ? 84 : 66, type: 'OR' },
        };
        const pins = {};
        Object.keys(gts).forEach((k) => {
          const q = gts[k];
          pins[k] = K.pins(q.type, q.x, q.y, q.w, q.h, k === 'or' ? (consensus ? 3 : 2) : k === 'inv' ? 1 : 2);
        });
        const orIn = (i) => pins.or.ins[Math.min(i, pins.or.ins.length - 1)];
        // paths
        N.path(GW.A1, M([[rails.A, pins.and1.ins[0][1]], pins.and1.ins[0]]));
        N.path(GW.A3, M([[rails.A, pins.and3.ins[0][1]], pins.and3.ins[0]]));
        N.path(GW.Sinv, M([[rails.S, pins.inv.ins[0][1]], pins.inv.ins[0]]));
        N.path(GW.Sand, M([[rails.S, pins.and2.ins[0][1]], pins.and2.ins[0]]));
        N.path(GW.B2, M([[rails.B, pins.and2.ins[1][1]], pins.and2.ins[1]]));
        N.path(GW.B3, M([[rails.B, pins.and3.ins[1][1]], pins.and3.ins[1]]));
        N.path(GW.Sn, M([pins.inv.out, [236, pins.inv.out[1]], [236, pins.and1.ins[1][1]], pins.and1.ins[1]]));
        N.path(GW.P1, M([pins.and1.out, [376, pins.and1.out[1]], [376, orIn(0)[1]], orIn(0)]));
        N.path(GW.P2, M([pins.and2.out, [388, pins.and2.out[1]], [388, orIn(1)[1]], orIn(1)]));
        N.path(GW.P3, M([pins.and3.out, [400, pins.and3.out[1]], [400, orIn(2)[1]], orIn(2)]));
        N.path(GW.Y, M([pins.or.out, [GD.W - 34, pins.or.out[1]]]));
        // rails
        const railTop = 14, railBot = 222;
        ['A', 'S', 'B'].forEach((nm) => {
          D.wire(g, M([[rails[nm], railTop + 10], [rails[nm], railBot]]), { color: K.lc(N.v(nm)), width: N.v(nm) ? 3 : 2.2 });
        });
        ['A1', 'Sinv', 'Sand', 'B2', 'Sn', 'P1', 'P2', 'Y'].forEach((k) => N.draw(g, GW[k]));
        if (consensus) {
          N.draw(g, GW.A3);
          N.draw(g, GW.B3);
          N.draw(g, GW.P3);
        }
        // junction dots on rails
        [[rails.A, pins.and1.ins[0][1], 'A'], [rails.S, pins.inv.ins[0][1], 'S'], [rails.S, pins.and2.ins[0][1], 'S'], [rails.B, pins.and2.ins[1][1], 'B']].concat(consensus ? [[rails.A, pins.and3.ins[0][1], 'A'], [rails.B, pins.and3.ins[1][1], 'B']] : []).forEach(([x, y, nm]) => D.dot(g, ...P(x, y), 3.6, K.lc(N.v(nm))));
        // gates
        Object.keys(gts).forEach((k) => {
          if (k === 'and3' && !consensus) {
            const q = gts[k];
            const [gx, gy] = P(q.x, q.y);
            g.save();
            g.globalAlpha = 0.35;
            g.setLineDash([4, 4]);
            D.gate(g, 'AND', gx, gy, q.w * s, q.h * s, { color: t.muted, fill: 'rgba(0,0,0,0)' });
            g.restore();
            D.label(g, 'consensus A·B (off)', ...P(q.x + q.w / 2, q.y + q.h + 12), { align: 'center', size: 11, color: t.muted });
            return;
          }
          const q = gts[k];
          const [gx, gy] = P(q.x, q.y);
          K.gate(g, q.type, gx, gy, q.w * s, q.h * s, { inputs: k === 'or' ? (consensus ? 3 : 2) : undefined, busy: N.busy(k) });
        });
        const lab = (txt, x, y, col) => K.lbl(g, txt, ...P(x, y), { size: 12, bold: true, mono: true, color: col || t.muted });
        lab('~S', 200, pins.inv.out[1] - 12);
        lab('P1', 340, pins.and1.out[1] - 12);
        lab('P2', 340, pins.and2.out[1] - 12);
        if (consensus) lab('P3', 340, pins.and3.out[1] - 12);
        // pads
        hits = [];
        [['A', rails.A], ['S', rails.S], ['B', rails.B]].forEach(([nm, x]) => {
          const [px, py] = P(x, 10);
          const ps = Math.max(14, Math.min(20, 27 * s));
          K.pad(g, px, py, nm, N.v(nm), { side: 'above', size: ps, fs: ps < 18 ? 11 : 13, labelSize: 12 });
          hits.push({ x: px - 14, y: py - 30, w: 28, h: 44, name: nm });
        });
        const [yx, yy] = P(GD.W - 22, pins.or.out[1]);
        K.pad(g, yx, yy, 'Y', N.v('Y'), { side: 'above', size: 22 });
        if (yFall != null && N.v('Y') === 0) K.tag(g, 'GLITCH', yx, yy + 28, t.bad, { align: 'center', size: 11 });
        // waveforms
        const rows = [
          { name: 'S', H: N.sig.S, color: t.accent },
          { name: '~S', H: N.sig.Sn, color: t.field },
          { name: 'P1', H: N.sig.P1, color: t.analog },
          { name: 'P2', H: N.sig.P2, color: t.warn },
        ];
        if (consensus) rows.push({ name: 'P3', H: N.sig.P3, color: t.muted });
        rows.push({ name: 'Y', H: N.sig.Y, color: t.bad });
        const span = nar ? 14 : 22;
        K.wave(g, { x: 8, y: H - waveH - 6, w: W - 16, h: waveH }, rows, { t0: N.t - span, t1: N.t + 0.4, now: N.t, grid: 1, labelW: 40 });
        if (!nar) D.label(g, '1 grid square = 1 ns', W - 14, H - waveH - 14, { align: 'right', size: 10.5, color: t.muted });
      }

      /* ============================================================ loop */
      const loop = ctx.loop((dt) => {
        c.clear();
        if (scene === 'chain') {
          const tot = chainTotals();
          const rate = Math.max(1.2, (tot.avg + 2.4 * st.tauP) / 2.6); // ns per second
          if (dt > 0) {
            let tEnd = T + dt * rate;
            // once the scope has drawn the whole edge, skip the rest of the settling time (the scope
            // only shows the time after each trigger, so nothing visible is lost)
            const tm = Math.max(st.tauP, st.tauN);
            if (lastEdge.done != null && T >= lastEdge.done + 2.4 * tm + 0.8) tEnd = Math.max(tEnd, lastEdge.done + SETTLE * tm);
            runChain(tEnd);
          }
          drawChain();
          const d = meas.rise != null && meas.fall != null;
          let md;
          if (!lastEdge.dir) md = 'Press play (or *Send an edge*): A will switch and the change travels from gate to gate.';
          else if (lastEdge.done == null || lastEdge.done > T) md = 'The edge is on its way. Each gate starts to switch when its input crosses **50 %**, then charges or discharges its load through a transistor — an RC curve, so every stage adds a delay. Orange rings mark gates whose output is still moving.';
          else md = 'The edge needed **' + L2.ns(lastEdge.done - lastEdge.t) + '** to get through ' + n + ' gate' + (n === 1 ? '' : 's') + '. Each stage: $t_{PHL}$ = ' + L2.ns(st.tphl) + ', $t_{PLH}$ = ' + L2.ns(st.tplh) + ' with a fan-out of ' + F + ' (' + EL.util.sig(st.C * 1e12, 3) + ' pF load). ' + (F > 1 ? 'More loads mean more capacitance to charge, so slower edges and longer delays.' : 'Raise the fan-out and watch the edges get slower.');
          say(md);
          roR.set(meas.rise != null ? L2.ns(meas.rise) : '—');
          roF.set(meas.fall != null ? L2.ns(meas.fall) : '—');
          roAvg.set(d ? L2.ns((meas.rise + meas.fall) / 2) : '—');
          roTr.set(L2.ns(st.tr));
        } else {
          if (dt > 0) {
            const tEnd = GN.t + dt * 1.6;
            while (true) {
              const nextQ = GN.q.length ? GN.q[0].t : Infinity;
              if (auto && nextS <= tEnd && nextS <= nextQ) {
                GN.run(nextS);
                GN.set('S', GN.v('S') ? 0 : 1);
                nextS = GN.t + 9;
                continue;
              }
              break;
            }
            GN.run(tEnd);
          }
          drawGlitch();
          let md;
          if (yFall != null && GN.v('Y') === 0) md = '**Glitch!** S has fallen: $P2 = S \\cdot B$ has already dropped to 0, but $\\overline{S}$ is still on its way through the inverter, so P1 has not risen yet. For a moment both inputs of the OR gate are 0 and Y drops — although Y should stay 1.';
          else if (consensus) md = 'With the **consensus term** $P3 = A \\cdot B$ the OR gate always has one input at 1 while A = B = 1, whichever path is late. The glitch is gone — at the price of an extra gate that adds nothing to the logic function ($\\overline{S}A + SB + AB = \\overline{S}A + SB$).';
          else if (invDelay < 1) md = 'With an inverter delay of only ' + EL.util.sig(invDelay, 2) + ' ns both AND outputs are 0 for about ' + EL.util.sig(invDelay + 0.1, 2) + ' ns when S falls — shorter than the 1 ns the OR gate needs to react, so the pulse is swallowed and Y stays at 1. The hazard is still there: a slower inverter or a longer wire brings the glitch back. That is why a hazard means a glitch is *possible*, not certain.';
          else md = 'With A = B = 1 the multiplexer output should always be 1. But S reaches the two AND gates along paths of different delay (one through the inverter). Watch Y each time **S falls**. ' + (glitches ? glitches + ' glitch' + (glitches === 1 ? '' : 'es') + ' so far, the last one ' + EL.util.sig(lastGlitch, 2) + ' ns wide.' : '');
          say(md);
          roR.set(String(glitches));
          roF.set(lastGlitch != null ? EL.util.sig(lastGlitch, 2) + ' ns' : '—');
          roAvg.set(consensus ? 'on' : 'off');
          roTr.set(EL.util.sig(invDelay, 2) + ' ns');
        }
        ctx.emit(api.state());
      });

      /* ============================================================ controls */
      const roR = ctx.readout('A↑ → Y delay', { color: 'var(--accent)' });
      const roF = ctx.readout('A↓ → Y delay', { color: 'var(--accent)' });
      const roAvg = ctx.readout('Average $t_{pd}$', { color: 'var(--good)' });
      const roTr = ctx.readout('Y rise time (10–90 %)');
      const relabel = () => {
        const L = scene === 'chain' ? ['A↑ → Y delay', 'A↓ → Y delay', 'Average $t_{pd}$', 'Y rise time (10–90 %)'] : ['Glitches seen', 'Last glitch width', 'Consensus gate', 'Inverter delay'];
        [roR, roF, roAvg, roTr].forEach((r, i) => r.label(L[i]));
      };
      ctx.playbar(loop, { reset: () => { if (scene === 'chain') resetChain(); else { glitches = 0; lastGlitch = null; yFall = null; makeGlitch(); } } });
      const sceneSeg = ctx.segmented({ label: 'Scene', options: [['chain', 'Gate chain'], ['glitch', 'Glitch']], value: scene, onChange: (v) => api.set({ scene: v }) });
      const gChain = ctx.group('');
      const nSeg = EL.ui.segmented({ label: 'Gates in the chain', options: [1, 2, 3, 4, 5, 6].map((k) => [k, String(k)]), value: n, onChange: (v) => api.set({ n: Number(v) }) });
      const fSl = EL.ui.slider({ label: 'Fan-out of each gate', min: 1, max: 8, step: 1, value: F, fmt: (v) => String(v), onInput: (v) => api.set({ fanout: v }) });
      const autoTg = EL.ui.toggle({ label: 'A switches by itself', value: auto, onChange: (v) => { auto = v; if (v) nextAuto = T; K.kick(loop); } });
      const sendBtn = EL.ui.button('Send an edge', () => { if (scene === 'chain') { toggleA(T + 0.05); K.kick(loop); } }, 'small');
      gChain.append(nSeg, fSl, autoTg, sendBtn);
      const gGl = ctx.group('');
      const consTg = EL.ui.toggle({ label: 'Add the consensus gate A·B', value: consensus, onChange: (v) => api.set({ consensus: v }) });
      const invSl = EL.ui.slider({ label: 'Inverter delay', min: 0.5, max: 3, step: 0.5, value: invDelay, fmt: (v) => v + ' ns', onInput: (v) => api.set({ inv: v }) });
      const sBtn = EL.ui.button('Toggle S', () => { if (scene === 'glitch') { GN.set('S', GN.v('S') ? 0 : 1); nextS = GN.t + 9; K.kick(loop); } }, 'small');
      gGl.append(consTg, invSl, sBtn);

      c.cv.addEventListener('pointerdown', (e) => {
        const hit = L2.hit(hits, c.pos(e));
        if (!hit) return;
        if (scene === 'chain' && hit.name === 'A') {
          toggleA(T + 0.05);
          K.kick(loop);
        } else if (scene === 'glitch' && GN) {
          GN.set(hit.name, GN.v(hit.name) ? 0 : 1);
          if (hit.name === 'S') nextS = GN.t + 9;
          K.kick(loop);
        }
      });
      L2.hover(c, () => hits);

      function showScene() {
        sceneSeg.set(scene);
        K.show(gChain, scene === 'chain');
        K.show(gGl, scene === 'glitch');
        relabel();
        c.fit();
      }

      const api = {
        state: () => {
          const s1 = stage(F);
          let rise = 0, fall = 0;
          for (let k = 1; k <= n; k++) {
            rise += k % 2 ? s1.tphl : s1.tplh;
            fall += k % 2 ? s1.tplh : s1.tphl;
          }
          return {
            scene, n, fanout: F, auto,
            cload: s1.C * 1e12, tplh: s1.tplh, tphl: s1.tphl, tpdGate: (s1.tplh + s1.tphl) / 2,
            tpdRise: rise, tpdFall: fall, tpd: (rise + fall) / 2, tr: s1.tr, tf: s1.tf,
            measRise: meas.rise, measFall: meas.fall, measured: meas.rise != null && meas.fall != null,
            consensus, inv: invDelay, glitches, lastGlitch,
          };
        },
        set: (p) => {
          let rebuildChain = false;
          if (p.scene && p.scene !== scene) {
            scene = p.scene === 'glitch' ? 'glitch' : 'chain';
            if (scene === 'glitch') {
              glitches = 0;
              lastGlitch = null;
              yFall = null;
              makeGlitch();
            } else rebuildChain = true;
          }
          if (p.n != null && Number(p.n) !== n) {
            n = Math.max(1, Math.min(6, Math.round(p.n)));
            nSeg.set(n);
            rebuildChain = true;
          }
          if (p.fanout != null && Number(p.fanout) !== F) {
            F = Math.max(1, Math.min(8, Math.round(p.fanout)));
            fSl.set(F);
            rebuildChain = true;
          }
          if (p.auto != null) {
            auto = !!p.auto;
            autoTg.input.checked = auto;
          }
          if (p.consensus != null && !!p.consensus !== consensus) {
            consensus = !!p.consensus;
            consTg.input.checked = consensus;
            if (scene === 'glitch') {
              glitches = 0;
              lastGlitch = null;
              yFall = null;
              makeGlitch();
            }
          }
          if (p.inv != null && Number(p.inv) !== invDelay) {
            invDelay = Math.max(0.5, Math.min(3, Number(p.inv)));
            invSl.set(invDelay);
            if (GN) GN.gates.inv.delay = invDelay;
          }
          if (rebuildChain) resetChain();
          showScene();
          if (scene === 'chain' && auto) K.kick(loop);
          loop.redraw();
        },
        destroy: () => {},
      };
      resetChain();
      makeGlitch();
      showScene();
      return api;
    },
  });
})();
