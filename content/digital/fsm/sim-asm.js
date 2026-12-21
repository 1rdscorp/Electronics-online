/* Digital → Finite state machines: an ASMD chart that runs (asm-chart-runner).
 * A greatest-common-divisor controller by repeated subtraction: the token walks one ASM block per
 * clock cycle, conditional outputs light up, the datapath registers change at the clock edge and
 * the one-hot flip-flops of the controller are shown beside it. Uses EL.fsmKit, EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const F = EL.fsmKit;

  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const NAMES = ['Idle', 'Test', 'Done'];

  /* Chart geometry in design units (CW × CH). */
  const C = {
    CW: 440, CH: 500, cx: 150, rx: 330,
    idle: { top: 40, h: 40, w: 124 },
    dStart: { cy: 120, w: 104, h: 48 },
    cLoad: { cy: 180, w: 168, h: 40 },
    test: { top: 234, h: 40, w: 124 },
    dEq: { cy: 312, w: 104, h: 48 },
    done: { top: 292, h: 40, w: 112 },
    dGt: { cy: 388, w: 104, h: 48 },
    cSubA: { cy: 388, w: 116, h: 34 },
    cSubB: { cy: 456, w: 116, h: 34 },
    topJ: 22, testJ: 214, left: 34, rightA: 404, rightD: 424, bottom: 490,
  };
  /** Path of the token through one ASM block, and the boxes it visits. */
  function blockPath(st, cond) {
    const cx = C.cx, rx = C.rx;
    const idleBot = C.idle.top + C.idle.h, testBot = C.test.top + C.test.h;
    if (st === 0) {
      if (!cond) return { pts: [[cx, idleBot], [cx, C.dStart.cy - C.dStart.h / 2], [cx - C.dStart.w / 2, C.dStart.cy], [C.left, C.dStart.cy], [C.left, C.topJ], [cx, C.topJ], [cx, C.idle.top]], boxes: ['idle', 'dStart'], exit: 'start0' };
      return { pts: [[cx, idleBot], [cx, C.dStart.cy - C.dStart.h / 2], [cx, C.dStart.cy + C.dStart.h / 2], [cx, C.cLoad.cy - C.cLoad.h / 2], [cx, C.cLoad.cy + C.cLoad.h / 2], [cx, C.test.top]], boxes: ['idle', 'dStart', 'cLoad'], exit: 'start1' };
    }
    if (st === 1) {
      const a = [[cx, testBot], [cx, C.dEq.cy - C.dEq.h / 2]];
      if (cond === 'eq') return { pts: a.concat([[cx + C.dEq.w / 2, C.dEq.cy], [rx - C.done.w / 2, C.dEq.cy]]), boxes: ['test', 'dEq'], exit: 'eq' };
      const b = a.concat([[cx, C.dEq.cy + C.dEq.h / 2], [cx, C.dGt.cy - C.dGt.h / 2]]);
      if (cond === 'gt') return { pts: b.concat([[cx + C.dGt.w / 2, C.dGt.cy], [rx - C.cSubA.w / 2, C.dGt.cy], [rx + C.cSubA.w / 2, C.dGt.cy], [C.rightA, C.dGt.cy], [C.rightA, C.testJ], [cx, C.testJ], [cx, C.test.top]]), boxes: ['test', 'dEq', 'dGt', 'cSubA'], exit: 'gt' };
      return { pts: b.concat([[cx, C.dGt.cy + C.dGt.h / 2], [cx, C.cSubB.cy - C.cSubB.h / 2], [cx, C.cSubB.cy + C.cSubB.h / 2], [cx, C.bottom], [C.left, C.bottom], [C.left, C.testJ], [cx, C.testJ], [cx, C.test.top]]), boxes: ['test', 'dEq', 'dGt', 'cSubB'], exit: 'lt' };
    }
    return { pts: [[rx + C.done.w / 2, C.done.top + C.done.h / 2], [C.rightD, C.done.top + C.done.h / 2], [C.rightD, C.topJ], [cx, C.topJ], [cx, C.idle.top]], boxes: ['done'], exit: 'done' };
  }

  EL.sim('asm-chart-runner', {
    title: 'An ASMD chart that runs: GCD by subtraction',
    kind: 'animation',
    category: 'digital',
    subcategory: 'state-machines',
    description: 'A controller drawn as an ASMD chart drives a datapath that finds the greatest common divisor of two numbers by repeated subtraction. Each clock cycle a token walks one ASM block, the conditional outputs it passes light up, and the registers change at the clock edge. The one-hot flip-flops of the controller run beside it.',
    howto:
      '* **One ASM block = one clock cycle.** The token starts at the state box, follows the decision boxes using the values the registers hold **now**, and stops at the next state box. Every conditional output box it passes is a request that takes effect at the clock edge at the end of the cycle.\n' +
      '* Set the two numbers, press **Start** and watch A and B: the larger one is reduced by the smaller one until they are equal. That value is the GCD.\n' +
      '* **One-hot:** the controller has one flip-flop per state. Each flip-flop’s input is the OR of the arrows that enter its state box — read the equations beside the chart.\n' +
      '* Turn *auto clock* off and use **Clock ↑** to go one block at a time. With *repeat* on, Start is raised again one cycle after the machine returns to Idle.',
    defaults: { a: 12, b: 18 },
    create(root, params, ctx) {
      const RATE = 0.55;
      let Ain = F.clamp(Math.round(params.a || 12), 1, 63), Bin = F.clamp(Math.round(params.b || 18), 1, 63);
      let st, A, B, start, now, te, cycles, runCycles, auto = true, repeat = true, idleRun = 0, H, lastEdge, lastAct, results, lastKey = '';
      const say = K.narrator(ctx);

      function reset(autoStart) {
        st = 0;
        A = 0;
        B = 0;
        start = autoStart ? 1 : 0;
        now = 0.02;
        te = 0;
        cycles = 0;
        runCycles = 0;
        lastEdge = -10;
        lastAct = null;
        results = [];
        idleRun = 0;
        H = { clk: K.hist(0), st: K.hist(0), A: K.hist(0), B: K.hist(0), done: K.hist(0) };
        // a meaningful first frame: the run is already two cycles in
        if (autoStart && auto) advance(2.3);
      }
      const cond = () => (st === 0 ? start : st === 1 ? (A === B ? 'eq' : A > B ? 'gt' : 'lt') : null);
      const ctrl = () => {
        const c = cond();
        return { ready: st === 0 ? 1 : 0, loadAB: st === 0 && c ? 1 : 0, subA: st === 1 && c === 'gt' ? 1 : 0, subB: st === 1 && c === 'lt' ? 1 : 0, doneOut: st === 2 ? 1 : 0 };
      };
      const nextState = () => {
        const c = cond();
        if (st === 0) return c ? 1 : 0;
        if (st === 1) return c === 'eq' ? 2 : 1;
        return 0;
      };
      function edge(t) {
        const ct = ctrl();
        const ns = nextState();
        let act = '';
        if (ct.loadAB) { A = Ain; B = Bin; act = 'A ← ' + Ain + ', B ← ' + Bin; runCycles = 0; start = 0; }
        if (ct.subA) { act = 'A ← A − B = ' + (A - B); A = A - B; }
        if (ct.subB) { act = 'B ← B − A = ' + (B - A); B = B - A; }
        if (st === 1) runCycles++;
        if (ns === 2) results.push({ a: Ain, b: Bin, g: A, cycles: runCycles });
        lastAct = { from: st, to: ns, act, t };
        idleRun = ns === 0 ? (st === 0 ? idleRun + 1 : 0) : 0;
        st = ns;
        if (repeat && auto && st === 0 && idleRun >= 1 && results.length) start = 1;
        cycles++;
        te = t;
        lastEdge = t;
        K.push(H.clk, t, 1);
        K.push(H.clk, t + 0.5, 0);
        K.push(H.st, t + 0.05, st);
        K.push(H.A, t + 0.05, A);
        K.push(H.B, t + 0.05, B);
        K.push(H.done, t + 0.05, st === 2 ? 1 : 0);
      }
      function advance(t1) {
        for (let k = 0; k < 400; k++) {
          if (auto && te + 1 <= t1) edge(te + 1);
          else break;
        }
        now = Math.max(now, t1);
      }
      function manualClock() {
        edge(te + 1);
        now = te + 0.02;
      }

      /* ---------------- layout ---------------- */
      const narrow = (w) => w < 760;
      const waveH = 122;
      const sideH = 314;
      const heightFor = (w) => {
        if (narrow(w)) {
          const s = Math.min(1, (w - 12) / C.CW);
          return C.CH * s + 8 + sideH + 14 + waveH + 10;
        }
        const s = Math.min(1.05, (w * 0.54) / C.CW);
        return Math.max(C.CH * s + 8, sideH + 16) + waveH + 20;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null;
      function layout() {
        const nar = narrow(c.W);
        let s, ox, oy, side;
        if (nar) {
          s = Math.min(1, (c.W - 12) / C.CW);
          ox = (c.W - C.CW * s) / 2;
          oy = 4;
          side = { x: 6, y: oy + C.CH * s + 8, w: c.W - 12 };
        } else {
          s = Math.min(1.05, (c.W * 0.54) / C.CW);
          ox = 6;
          oy = 4;
          side = { x: ox + C.CW * s + 14, y: 8, w: c.W - (ox + C.CW * s + 14) - 6 };
        }
        L = { nar, s, P: (x, y) => [ox + x * s, oy + y * s], side, wave: { x: 6, y: c.H - waveH - 6, w: c.W - 12, h: waveH } };
      }

      /* ---------------- chart drawing ---------------- */
      function lineCol(t, on) {
        return on ? t.accent : t.muted;
      }
      function pathDraw(t, pts, on, arrow = true) {
        const { P, s } = L;
        const sp = pts.map(([x, y]) => P(x, y));
        g.save();
        g.strokeStyle = lineCol(t, on);
        g.lineWidth = on ? 2.6 : 1.6;
        g.lineJoin = 'round';
        g.beginPath();
        sp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.stroke();
        g.restore();
        if (arrow) {
          const n = sp.length;
          D.arrow(g, sp[n - 2][0], sp[n - 2][1], sp[n - 1][0], sp[n - 1][1], { color: lineCol(t, on), width: 0.01, head: 8 * Math.max(0.8, s) });
        }
      }
      function boxStyle(t, on, lit) {
        return {
          fill: lit ? K.rgba(t.glow, t.dark ? 0.3 : 0.38) : on ? K.rgba(t.accent, t.dark ? 0.2 : 0.1) : t.panel,
          stroke: on || lit ? t.accent : t.ink,
          lw: on ? 2.6 : 1.8,
        };
      }
      function stateBox(t, cx, top, w, hh, name, lines, on, code) {
        const { P, s } = L;
        const [x, y] = P(cx - w / 2, top);
        const st0 = boxStyle(t, on, false);
        g.save();
        if (on) { g.shadowColor = t.accent; g.shadowBlur = 12; }
        g.fillStyle = t.bg;
        g.fillRect(x, y, w * s, hh * s);
        g.fillStyle = st0.fill;
        g.strokeStyle = st0.stroke;
        g.lineWidth = st0.lw;
        g.fillRect(x, y, w * s, hh * s);
        g.shadowBlur = 0;
        g.strokeRect(x, y, w * s, hh * s);
        g.restore();
        const fs = Math.max(10, 12 * s);
        D.label(g, name, x, y - 7 * s, { size: fs, bold: true, color: t.digital });
        D.label(g, code, x + w * s, y - 7 * s, { size: Math.max(9.5, 10.5 * s), mono: true, align: 'right', color: t.muted });
        lines.forEach((ln, k) => D.label(g, ln, x + (w * s) / 2, y + (hh * s) / 2 + (k - (lines.length - 1) / 2) * 14 * s, { align: 'center', size: Math.max(10.5, 12.5 * s), bold: true, mono: true, color: on ? t.accent : t.ink }));
        if (!lines.length) D.label(g, 'no outputs', x + (w * s) / 2, y + (hh * s) / 2, { align: 'center', size: Math.max(9.5, 10.5 * s), color: t.muted });
      }
      function diamond(t, cx, cy, w, hh, txt, on, labels) {
        const { P, s } = L;
        const pts = [[cx, cy - hh / 2], [cx + w / 2, cy], [cx, cy + hh / 2], [cx - w / 2, cy]].map(([a, b]) => P(a, b));
        const st0 = boxStyle(t, on, false);
        g.save();
        g.fillStyle = st0.fill;
        g.strokeStyle = st0.stroke;
        g.lineWidth = st0.lw;
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.closePath();
        g.fillStyle = t.bg;
        g.fill();
        g.fillStyle = st0.fill;
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, txt, ...P(cx, cy), { align: 'center', size: Math.max(10.5, 12.5 * s), bold: true, mono: true, color: on ? t.accent : t.ink });
        labels.forEach(([lx, ly, l]) => D.label(g, l, ...P(lx, ly), { align: 'center', size: Math.max(9.5, 11 * s), bold: true, mono: true, color: t.muted }));
      }
      function condBox(t, cx, cy, w, hh, lines, on, lit) {
        const { P, s } = L;
        const [x, y] = P(cx - w / 2, cy - hh / 2);
        const st0 = boxStyle(t, on, lit);
        g.save();
        if (lit) { g.shadowColor = t.glow; g.shadowBlur = 16; }
        D.roundRect(g, x, y, w * s, hh * s, (hh * s) / 2);
        g.fillStyle = t.bg;
        g.fill();
        g.fillStyle = st0.fill;
        g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = st0.stroke;
        g.lineWidth = st0.lw;
        g.stroke();
        g.restore();
        lines.forEach((ln, k) => D.label(g, ln, x + (w * s) / 2, y + (hh * s) / 2 + (k - (lines.length - 1) / 2) * 13 * s, { align: 'center', size: Math.max(10, 12 * s), bold: true, mono: true, color: on || lit ? t.accent : t.ink }));
      }

      function drawChart(t, prog) {
        const cx = C.cx, rx = C.rx;
        const bp = blockPath(st, cond());
        const visited = new Set();
        // which boxes the token has reached so far in this cycle
        const lens = [];
        let tot = 0;
        for (let i = 1; i < bp.pts.length; i++) {
          tot += Math.hypot(bp.pts[i][0] - bp.pts[i - 1][0], bp.pts[i][1] - bp.pts[i - 1][1]);
          lens.push(tot);
        }
        const dist = tot * F.ease(prog);
        const boxAt = { idle: 0, dStart: 1, cLoad: 3, test: 0, dEq: 1, dGt: 3, cSubA: 5, cSubB: 5, done: 0 };
        bp.boxes.forEach((b) => {
          const k = boxAt[b];
          if (k === 0 || dist >= lens[k - 1] - 0.5) visited.add(b);
        });
        // all connection lines (gray), then the active path in accent up to the token
        const idleBot = C.idle.top + C.idle.h, testBot = C.test.top + C.test.h;
        pathDraw(t, [[cx, idleBot], [cx, C.dStart.cy - C.dStart.h / 2]], false, false);
        pathDraw(t, [[cx - C.dStart.w / 2, C.dStart.cy], [C.left, C.dStart.cy], [C.left, C.topJ], [cx, C.topJ]], false, false);
        pathDraw(t, [[cx, C.topJ], [cx, C.idle.top]], false);
        pathDraw(t, [[cx, C.dStart.cy + C.dStart.h / 2], [cx, C.cLoad.cy - C.cLoad.h / 2]], false);
        pathDraw(t, [[cx, C.cLoad.cy + C.cLoad.h / 2], [cx, C.test.top]], false);
        pathDraw(t, [[cx, testBot], [cx, C.dEq.cy - C.dEq.h / 2]], false, false);
        pathDraw(t, [[cx + C.dEq.w / 2, C.dEq.cy], [rx - C.done.w / 2, C.dEq.cy]], false);
        pathDraw(t, [[cx, C.dEq.cy + C.dEq.h / 2], [cx, C.dGt.cy - C.dGt.h / 2]], false);
        pathDraw(t, [[cx + C.dGt.w / 2, C.dGt.cy], [rx - C.cSubA.w / 2, C.dGt.cy]], false);
        pathDraw(t, [[rx + C.cSubA.w / 2, C.dGt.cy], [C.rightA, C.dGt.cy], [C.rightA, C.testJ], [cx, C.testJ]], false, false);
        pathDraw(t, [[cx, C.dGt.cy + C.dGt.h / 2], [cx, C.cSubB.cy - C.cSubB.h / 2]], false);
        pathDraw(t, [[cx, C.cSubB.cy + C.cSubB.h / 2], [cx, C.bottom], [C.left, C.bottom], [C.left, C.testJ], [cx, C.testJ]], false, false);
        pathDraw(t, [[rx + C.done.w / 2, C.done.top + C.done.h / 2], [C.rightD, C.done.top + C.done.h / 2], [C.rightD, C.topJ], [cx, C.topJ]], false, false);
        D.dot(g, ...L.P(cx, C.topJ), 3.2, t.muted);
        D.dot(g, ...L.P(cx, C.testJ), 3.2, t.muted);
        // highlighted part of the path
        const part = [bp.pts[0]];
        for (let i = 1; i < bp.pts.length; i++) {
          if (lens[i - 1] <= dist) part.push(bp.pts[i]);
          else {
            const a = i === 1 ? 0 : lens[i - 2];
            const f = (dist - a) / (lens[i - 1] - a);
            part.push([bp.pts[i - 1][0] + (bp.pts[i][0] - bp.pts[i - 1][0]) * f, bp.pts[i - 1][1] + (bp.pts[i][1] - bp.pts[i - 1][1]) * f]);
            break;
          }
        }
        if (part.length > 1) pathDraw(t, part, true, false);
        // boxes
        const oh = ['100', '010', '001'];
        stateBox(t, cx, C.idle.top, C.idle.w, C.idle.h, 'Idle', ['Ready'], st === 0, oh[0]);
        diamond(t, cx, C.dStart.cy, C.dStart.w, C.dStart.h, 'Start', visited.has('dStart'), [[cx - C.dStart.w / 2 - 12, C.dStart.cy - 9, '0'], [cx + 10, C.dStart.cy + C.dStart.h / 2 + 9, '1']]);
        condBox(t, cx, C.cLoad.cy, C.cLoad.w, C.cLoad.h, ['A ← A_{in}', 'B ← B_{in}'], false, visited.has('cLoad'));
        stateBox(t, cx, C.test.top, C.test.w, C.test.h, 'Test', [], st === 1, oh[1]);
        diamond(t, cx, C.dEq.cy, C.dEq.w, C.dEq.h, 'A = B', visited.has('dEq'), [[cx + C.dEq.w / 2 + 12, C.dEq.cy - 9, '1'], [cx + 10, C.dEq.cy + C.dEq.h / 2 + 9, '0']]);
        stateBox(t, rx, C.done.top, C.done.w, C.done.h, 'Done', ['Done'], st === 2, oh[2]);
        diamond(t, cx, C.dGt.cy, C.dGt.w, C.dGt.h, 'A > B', visited.has('dGt'), [[cx + C.dGt.w / 2 + 12, C.dGt.cy - 9, '1'], [cx + 10, C.dGt.cy + C.dGt.h / 2 + 9, '0']]);
        condBox(t, rx, C.cSubA.cy, C.cSubA.w, C.cSubA.h, ['A ← A − B'], false, visited.has('cSubA'));
        condBox(t, cx, C.cSubB.cy, C.cSubB.w, C.cSubB.h, ['B ← B − A'], false, visited.has('cSubB'));
        // ASM block outline of the current state
        const blk = st === 0 ? [C.left + 6, C.idle.top - 18, cx + C.cLoad.w / 2 + 8, C.cLoad.cy + C.cLoad.h / 2 + 8]
          : st === 1 ? [C.left + 6, C.test.top - 18, C.rightA - 8, C.cSubB.cy + C.cSubB.h / 2 + 8]
          : [C.rx - C.done.w / 2 - 8, C.done.top - 20, C.rx + C.done.w / 2 + 6, C.done.top + C.done.h + 8];
        const [bx0, by0] = L.P(blk[0], blk[1]);
        const [bx1, by1] = L.P(blk[2], blk[3]);
        g.save();
        g.setLineDash([6, 5]);
        g.strokeStyle = K.rgba(t.accent, 0.7);
        g.lineWidth = 1.4;
        g.lineJoin = 'round';
        if (st === 1) {
          // an ASM block holds one state box only: step the outline around the Done box
          const [nx, ny] = L.P(cx + C.dEq.w / 2 + 26, C.done.top + C.done.h + 14);
          g.beginPath();
          g.moveTo(bx0, by0);
          g.lineTo(nx, by0);
          g.lineTo(nx, ny);
          g.lineTo(bx1, ny);
          g.lineTo(bx1, by1);
          g.lineTo(bx0, by1);
          g.closePath();
        } else D.roundRect(g, bx0, by0, bx1 - bx0, by1 - by0, 10);
        g.stroke();
        g.restore();
        const bl = { size: Math.max(9.5, 10.5 * L.s), bold: true, color: K.rgba(t.accent, 0.95) };
        if (st === 0) D.label(g, 'ASM block of Idle', ...L.P(blk[2] + 6, C.dStart.cy), Object.assign(bl, { align: 'left' }));
        else if (st === 1) D.label(g, 'ASM block of Test', bx1 - 4, by1 - 8, Object.assign(bl, { align: 'right' }));
        else D.label(g, 'ASM block of Done', ...L.P(C.rx, blk[3] + 10), Object.assign(bl, { align: 'center' }));
        // token
        const tp = part[part.length - 1];
        const [tx, ty] = L.P(tp[0], tp[1]);
        g.save();
        g.shadowColor = t.glow;
        g.shadowBlur = 14;
        g.fillStyle = t.glow;
        g.beginPath();
        g.arc(tx, ty, 6.5, 0, Math.PI * 2);
        g.fill();
        g.restore();
        return { visited, bp };
      }

      /* ---------------- datapath and one-hot panel ---------------- */
      function drawSide(t, vis) {
        const sd = L.side;
        const x0 = sd.x, y0 = sd.y, w = sd.w;
        const ct = ctrl();
        const c0 = cond();
        // datapath
        K.panel(g, x0, y0, w, 168, { r: 10, fill: K.rgba(t.panel, t.dark ? 0.35 : 0.45) });
        D.label(g, 'Datapath', x0 + 10, y0 + 13, { size: 11.5, bold: true, color: t.muted });
        const regW = Math.min(150, w * 0.36);
        const fl = Math.max(0, 1 - (now - lastEdge) / 0.4);
        const reg = (yy, name, v, req) => {
          const bx = x0 + 14;
          g.save();
          if (fl > 0 && lastAct && lastAct.act.includes(name + ' ←')) { g.shadowColor = t.accent; g.shadowBlur = 14 * fl; }
          K.panel(g, bx, yy, regW, 40, { r: 7, fill: t.bg, stroke: req ? t.accent : t.ink, lw: req ? 2.4 : 1.8 });
          g.restore();
          D.label(g, name, bx + 10, yy + 20, { size: 14, bold: true, color: t.digital });
          D.label(g, String(v), bx + regW - 10, yy + 14, { size: 15, bold: true, mono: true, align: 'right' });
          D.label(g, F.bin(v, 6), bx + regW - 10, yy + 30, { size: 10.5, mono: true, align: 'right', color: t.muted });
        };
        const reqA = ct.loadAB || ct.subA, reqB = ct.loadAB || ct.subB;
        reg(y0 + 28, 'A', A, reqA && vis.has(ct.loadAB ? 'cLoad' : 'cSubA'));
        reg(y0 + 76, 'B', B, reqB && vis.has(ct.loadAB ? 'cLoad' : 'cSubB'));
        // comparator
        const cmpX = x0 + 14 + regW + 16, cmpW = Math.max(90, w - regW - 44);
        K.panel(g, cmpX, y0 + 28, cmpW, 88, { r: 7, fill: t.bg, stroke: t.ink, lw: 1.6 });
        D.label(g, 'comparator', cmpX + cmpW / 2, y0 + 41, { align: 'center', size: 10.5, color: t.muted });
        const eq = A === B ? 1 : 0, gt = A > B ? 1 : 0;
        D.label(g, 'Eq (A = B) = ' + eq, cmpX + 10, y0 + 62, { size: 12, bold: true, mono: true, color: eq ? t.good : t.muted });
        D.label(g, 'Gt (A > B) = ' + gt, cmpX + 10, y0 + 82, { size: 12, bold: true, mono: true, color: gt ? t.good : t.muted });
        D.label(g, 'status → controller', cmpX + cmpW / 2, y0 + 104, { align: 'center', size: 10, color: t.muted });
        // what happens at the next edge
        let req = 'next edge: no register changes';
        if (ct.loadAB) req = 'next edge: A ← ' + Ain + ', B ← ' + Bin;
        else if (ct.subA) req = 'next edge: A ← ' + A + ' − ' + B + ' = ' + (A - B);
        else if (ct.subB) req = 'next edge: B ← ' + B + ' − ' + A + ' = ' + (B - A);
        D.label(g, req, x0 + 14, y0 + 138, { size: 12, bold: true, mono: true, color: req.includes('←') ? t.accent : t.muted });
        D.label(g, 'inputs A_{in} = ' + Ain + ', B_{in} = ' + Bin + (start ? ', Start = 1' : ''), x0 + 14, y0 + 157, { size: 11, color: t.muted });
        // controller: control signals + one-hot flip-flops
        const y1 = y0 + 178;
        K.panel(g, x0, y1, w, 136, { r: 10, fill: K.rgba(t.panel, t.dark ? 0.35 : 0.45) });
        D.label(g, 'Controller (one-hot)', x0 + 10, y1 + 13, { size: 11.5, bold: true, color: t.muted });
        const ffW = Math.min(64, (w - 40) / 3 - 8);
        const nsNow = nextState();
        NAMES.forEach((nm, k) => {
          const bx = x0 + 14 + k * (ffW + 10);
          const on = st === k;
          K.panel(g, bx, y1 + 26, ffW, 38, { r: 6, fill: on ? K.rgba(t.high, t.dark ? 0.24 : 0.15) : t.bg, stroke: on ? t.high : t.line, lw: 1.8 });
          D.label(g, nm, bx + ffW / 2, y1 + 37, { align: 'center', size: 10.5, bold: true, color: t.muted });
          D.label(g, on ? '1' : '0', bx + ffW / 2, y1 + 54, { align: 'center', size: 14, bold: true, mono: true, color: on ? t.high : t.muted });
          D.label(g, 'D=' + (nsNow === k ? 1 : 0), bx + ffW / 2, y1 + 74, { align: 'center', size: 10.5, mono: true, color: nsNow === k ? t.warn : t.muted });
        });
        const sx = x0 + 14 + 3 * (ffW + 10) + 4;
        const sigs = [['Ready', ct.ready], ['LoadAB', ct.loadAB], ['SubA', ct.subA], ['SubB', ct.subB], ['Done', ct.doneOut]];
        if (sx + 80 < x0 + w) {
          sigs.forEach(([n, v], k) => {
            D.led(g, sx + 6, y1 + 30 + k * 17, 5, !!v);
            D.label(g, n, sx + 16, y1 + 30 + k * 17, { size: 11, bold: !!v, mono: true, color: v ? t.ink : t.muted });
          });
        }
        const eqs = [['D_{Idle} = Idle·', '~Start', ' + Done'], ['D_{Test} = Idle·Start + Test·', '~Eq'], ['D_{Done} = Test·Eq']];
        eqs.forEach((e, k) => eqLine(g, e, x0 + 14, y1 + 92 + k * 15, { size: 11, mono: true, color: t.ink }));
      }

      /** A line of text pieces; a piece starting with '~' gets an overbar. */
      function eqLine(gg, pieces, x, y, o) {
        let cx0 = x;
        pieces.forEach((p) => {
          const w = K.lbl(gg, p, cx0, y, o);
          cx0 += w || 0;
        });
      }

      const loop = ctx.loop((dt) => {
        advance(now + dt * RATE);
        draw();
      });
      function draw() {
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H;
        if (key !== lastKey || !L) { lastKey = key; layout(); }
        const prog = F.clamp((now - te - 0.05) / 0.75, 0, 1);
        const { visited } = drawChart(t, prog);
        drawSide(t, visited);
        const span = L.nar ? 8 : 14;
        K.wave(g, L.wave, [
          { name: 'CLK', H: H.clk, color: t.muted },
          { name: 'state', H: H.st, color: t.accent, bus: true, fmt: (v) => NAMES[v] },
          { name: 'A', H: H.A, color: t.digital, bus: true },
          { name: 'B', H: H.B, color: t.field, bus: true },
          { name: 'Done', H: H.done, color: t.good },
        ], { t0: now - span, t1: now + 0.4, now, grid: 1, labelW: 52 });
        roS.set(NAMES[st]);
        roA.set(A + ' / ' + B);
        roC.set(String(runCycles));
        roG.set(results.length ? String(results[results.length - 1].g) : '—');
        narrate(prog);
        ctx.emit(state());
      }
      function narrate(prog) {
        const c0 = cond();
        let md;
        if (lastAct && now - lastAct.t < 0.35 && lastAct.act) md = '**Clock edge:** ' + lastAct.act.replace(/</g, '') + ', and the controller moves to **' + NAMES[lastAct.to] + '**. Everything requested in the previous ASM block happened at this one edge.';
        else if (st === 0) md = start ? 'In **Idle** with Start = 1: the token takes the 1 exit and passes the conditional output box, so at the next edge A and B are loaded **and** the state becomes Test — both in the same clock cycle.' : 'Waiting in **Idle** (Ready = 1). The decision box tests Start every clock cycle; with Start = 0 the block loops back to Idle. Press **Start**.';
        else if (st === 1) md = 'In **Test** with A = ' + A + ' and B = ' + B + ': ' + (c0 === 'eq' ? 'they are equal, so the next state is **Done**.' : c0 === 'gt' ? 'A > B, so the token passes **A ← A − B**; the subtraction is stored at the next edge and the machine stays in Test.' : 'A < B, so the token passes **B ← B − A**; the subtraction is stored at the next edge and the machine stays in Test.') + ' The decisions use the register values of **this** cycle.';
        else md = '**Done:** the GCD of ' + (results.length ? results[results.length - 1].a + ' and ' + results[results.length - 1].b : 'the inputs') + ' is in A (and B): **' + A + '**, found in ' + (results.length ? results[results.length - 1].cycles : runCycles) + ' cycles in Test. Done = 1 for one clock period, then back to Idle.';
        say(md);
      }
      function state() {
        const ct = ctrl();
        return {
          state: NAMES[st], A, B, Ain, Bin, start, cycles, runCycles, done: st === 2, result: results.length ? results[results.length - 1].g : null,
          resultCycles: results.length ? results[results.length - 1].cycles : null, resultA: results.length ? results[results.length - 1].a : null, resultB: results.length ? results[results.length - 1].b : null, runs: results.length,
          onehot: NAMES.map((_, k) => (st === k ? 1 : 0)).join(''), path: cond() == null ? 'done' : st === 0 ? (start ? 'start1' : 'start0') : cond(),
          ready: ct.ready, loadAB: ct.loadAB, subA: ct.subA, subB: ct.subB, eq: A === B ? 1 : 0, gt: A > B ? 1 : 0, auto, repeat, gcd: gcd(Ain, Bin),
        };
      }
      function kick() {
        if (loop.running) return;
        loop.redraw();
      }

      /* ---------------- controls ---------------- */
      const roS = ctx.readout('State');
      const roA = ctx.readout('A / B');
      const roC = ctx.readout('Cycles in Test');
      const roG = ctx.readout('Result', { color: 'var(--good)' });
      ctx.playbar(loop, { reset: () => { reset(false); } });
      const gIn = ctx.group('Numbers');
      const aSl = ctx.slider({ label: '$A_{in}$', min: 1, max: 63, step: 1, value: Ain, fmt: (v) => String(v), group: gIn, onInput: (v) => { Ain = v; kick(); } });
      const bSl = ctx.slider({ label: '$B_{in}$', min: 1, max: 63, step: 1, value: Bin, fmt: (v) => String(v), group: gIn, onInput: (v) => { Bin = v; kick(); } });
      const gC = ctx.group('Control');
      ctx.button('Start', () => { start = 1; kick(); }, 'small primary', null, gC);
      const autoTog = ctx.toggle({ label: 'auto clock', value: auto, group: gC, onChange: (v) => setAuto(v) });
      const repTog = ctx.toggle({ label: 'repeat', value: repeat, group: gC, onChange: (v) => { repeat = !!v; } });
      ctx.button('Clock ↑', () => { setAuto(false); manualClock(); loop.redraw(); }, 'small', null, gC);
      function setAuto(v) {
        auto = !!v;
        autoTog.input.checked = auto;
        if (auto) te = Math.max(te, now - 0.98);
      }

      reset(true);
      return {
        state,
        set(p) {
          if (p.reset) reset(false);
          if (p.a != null) { Ain = F.clamp(Math.round(p.a), 1, 63); aSl.set(Ain); }
          if (p.b != null) { Bin = F.clamp(Math.round(p.b), 1, 63); bSl.set(Bin); }
          if (p.auto != null) setAuto(p.auto);
          if (p.repeat != null) { repeat = !!p.repeat; repTog.input.checked = repeat; }
          if (p.start) start = 1;
          if (p.clock) { setAuto(false); for (let k = 0; k < p.clock; k++) manualClock(); }
          if (p.run) {
            // clock until the controller reaches Done (at most 80 edges)
            setAuto(false);
            for (let k = 0; k < 80 && st !== 2; k++) manualClock();
          }
          loop.redraw();
        },
      };
    },
  });
})();
