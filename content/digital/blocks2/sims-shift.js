/* Digital → Sequential logic: the universal 4-bit shift register (SISO, SIPO, PISO, PIPO). */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const sub = R.sub;

  /* Geometry in design units. Stage k = 0..3 from the left holds bit i = 3 − k (Q3 is on the left). */
  function geo(compact) {
    const G = compact
      ? { DW: 474, x0: 44, pitch: 100, muxW: 16, mbGap: 8, boxW: 54, boxH: 70, yD: 104, padY: 26, small: true }
      : { DW: 860, x0: 108, pitch: 178, muxW: 24, mbGap: 16, boxW: 92, boxH: 92, yD: 128, padY: 34, small: false };
    G.sx = (k) => G.x0 + k * G.pitch;
    G.fx = (k) => G.sx(k) + G.muxW + G.mbGap;
    G.boxTop = G.yD - 0.3 * G.boxH;
    G.boxBot = G.boxTop + G.boxH;
    G.mh = G.boxH * 0.82;
    G.muxTop = G.yD - G.mh / 2;
    G.inR = G.yD - G.mh * 0.24;
    G.inL = G.yD + G.mh * 0.08;
    G.inH = G.yD + G.mh * 0.32;
    G.laneL = [G.boxBot + (compact ? 10 : 13), G.boxBot + (compact ? 18 : 24)];
    G.laneH = G.boxBot + (compact ? 28 : 38);
    G.qY = G.boxBot + (compact ? 58 : 72);
    G.fbY = G.qY + (compact ? 44 : 46);
    G.srX = compact ? 18 : 36;
    G.slX = G.fx(3) + G.boxW + (compact ? 30 : 50);
    G.DH = G.fbY + (compact ? 24 : 16);
    // offsets of the vertical runs in the gap between two stages
    G.oHd = compact ? 4 : 6; // hold path, down from Q
    G.oLd = compact ? 8 : 12; // left-shift path, down from Q
    G.oLu = compact ? 14 : 18; // left-shift path, up into the next mux (measured back from sx)
    G.oRj = compact ? 8 : 10; // right-shift jog (back from sx)
    G.oHu = compact ? 3 : 4; // hold path, up into own mux (back from sx)
    return G;
  }

  const OPS = { hold: 'Hold', right: 'Shift right', left: 'Shift left', load: 'Load' };
  const SEL = { hold: '00', right: '01', left: '10', load: '11' };

  EL.sim('shift-register', {
    title: 'The universal shift register',
    kind: 'bench',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Four D flip-flops, each fed by a 4-to-1 multiplexer: hold, shift right, shift left or parallel load. Use it as SISO, SIPO, PISO or PIPO, watch the bits march on every clock edge, and close the loop into a ring or Johnson counter.',
    howto:
      '* Pick how you want to **use** the register (SISO, SIPO, PISO, PIPO) and what the **next clock edge** should do. The multiplexer in front of each flip-flop picks the matching input (S₁S₀ code).\n' +
      '* **Shift right** moves every bit one place towards Q₀; the serial input SR enters at Q₃. **Shift left** moves towards Q₃; SL enters at Q₀.\n' +
      '* **Load** copies the parallel inputs D₃…D₀ in one edge. Click a D pad (or the serial-in pad) on the drawing to change it.\n' +
      '* *Feedback* closes the loop: the serial output goes back to the serial input (**ring**) or goes back inverted (**Johnson**).\n' +
      '* The table lists the contents after every clock edge; the timing diagram shows the same history.',
    defaults: { mode: 'sipo', op: 'right' },
    create(root, params, ctx) {
      const RATE = 1.6, HALF = 1.1, MOVE = 0.75;
      let mode = ['siso', 'sipo', 'piso', 'pipo', 'universal'].includes(params.mode) ? params.mode : 'sipo';
      let op = OPS[params.op] ? params.op : 'right';
      let si = 1, feedback = 'none', Dpar = 0b0110;
      let Q = 0, clocks = 0, auto = false;
      let t = 0, nextEdge = Infinity, fallAt = Infinity, clk = 0;
      let anim = null; // {t0, op, from (old Q), srcBit: per stage source bit, si}
      let log = []; // [{n, op, si, q}]
      const H = { clk: K.hist(0), si: K.hist(1), q: [0, 1, 2, 3].map(() => K.hist(0)) };
      const say = K.narrator(ctx);
      const hits = R.hits();

      const bit = (v, i) => (v >> i) & 1;
      const serialOut = () => (op === 'left' ? bit(Q, 3) : bit(Q, 0));
      function effSI(o) {
        const dir = o || op;
        if (feedback === 'none') return si;
        const so = dir === 'left' ? bit(Q, 3) : bit(Q, 0);
        return feedback === 'ring' ? so : 1 - so;
      }
      function next(q, o, s) {
        if (o === 'hold') return q;
        if (o === 'load') return Dpar & 15;
        if (o === 'right') return ((q >> 1) | (s << 3)) & 15;
        return ((q << 1) | s) & 15;
      }

      /* ---------- clocking ---------- */
      function edge() {
        const s = effSI();
        const before = Q;
        Q = next(Q, op, s);
        clocks++;
        log.push({ n: clocks, op, si: op === 'right' || op === 'left' ? s : null, q: Q });
        if (log.length > 40) log.shift();
        anim = { t0: t, op, from: before, s };
        for (let i = 0; i < 4; i++) K.push(H.q[i], t, bit(Q, i), 80);
      }
      function setClk(v) {
        if (v === clk) return;
        clk = v;
        K.push(H.clk, t, v, 80);
        if (v) edge();
      }
      function pulse() {
        if (clk) {
          setClk(0);
        }
        setClk(1);
        fallAt = t + 0.6;
        nudge();
      }
      function advance(target) {
        for (let guard = 0; guard < 200; guard++) {
          let tn = Infinity, what = null;
          if (auto && nextEdge <= target) { tn = nextEdge; what = 'auto'; }
          if (fallAt <= target && fallAt < tn) { tn = fallAt; what = 'fall'; }
          if (!what) break;
          t = tn;
          if (what === 'auto') {
            setClk(clk ? 0 : 1);
            nextEdge += HALF;
          } else {
            fallAt = Infinity;
            setClk(0);
          }
        }
        t = target;
        K.push(H.si, t, effSI(), 80);
      }
      function nudge() {
        if (loop.running) return;
        if (EL.settings.get('motion') === 'reduced') {
          advance(t + 1.2);
          anim = null;
          loop.redraw();
        } else loop.play();
      }

      /* ---------- canvas ---------- */
      const compactW = (w) => w < 760;
      const tableW = 214;
      const waveH = 152;
      const heightFor = (w) => {
        const G = geo(compactW(w));
        const s = Math.min(compactW(w) ? 1.25 : 1.1, (w - 12) / G.DW);
        const stacked = w < 560;
        return G.DH * s + waveH + (stacked ? 168 : 0) + 18;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      R.clickable(c, hits);
      let L = null, lastKey = '';
      function layout() {
        const comp = compactW(c.W);
        const G = geo(comp);
        const stacked = c.W < 560;
        const avail = c.H - waveH - (stacked ? 168 : 0) - 18;
        const s = Math.min(comp ? 1.25 : 1.1, (c.W - 12) / G.DW, avail / G.DH);
        const ox = (c.W - G.DW * s) / 2, oy = 4;
        const P = (x, y) => [ox + x * s, oy + y * s];
        const yBot = oy + G.DH * s + 8;
        const wave = stacked ? { x: 6, y: yBot, w: c.W - 12, h: waveH } : { x: 6, y: yBot, w: c.W - 12 - tableW - 10, h: waveH };
        const table = stacked ? { x: 6, y: yBot + waveH + 8, w: c.W - 12, h: 160 } : { x: c.W - 6 - tableW, y: yBot, w: tableW, h: waveH };
        L = { G, s, P, M: (pts) => pts.map((p) => P(p[0], p[1])), wave, table, comp };
      }

      /* path from a source to the D input of stage k for a given operation (design units) */
      function pathTo(k, o) {
        const G = L.G;
        const sx = G.sx(k), fx = G.fx(k);
        const into = (y) => [[sx, y], [sx + G.muxW, G.yD], [fx, G.yD]];
        if (o === 'right') {
          if (k === 0) return [[G.srX + 12, G.inR]].concat(into(G.inR));
          const qx = G.fx(k - 1) + G.boxW;
          return [[qx, G.yD], [sx - G.oRj, G.yD], [sx - G.oRj, G.inR]].concat(into(G.inR));
        }
        if (o === 'left') {
          const lane = G.laneL[k % 2];
          if (k === 3) return [[G.slX, lane - 13], [G.slX, lane], [sx - G.oLu, lane], [sx - G.oLu, G.inL]].concat(into(G.inL));
          const qx = G.fx(k + 1) + G.boxW;
          return [[qx, G.yD], [qx + G.oLd, G.yD], [qx + G.oLd, lane], [sx - G.oLu, lane], [sx - G.oLu, G.inL]].concat(into(G.inL));
        }
        if (o === 'hold') {
          const qx = fx + G.boxW;
          return [[qx, G.yD], [qx + G.oHd, G.yD], [qx + G.oHd, G.laneH], [sx - G.oHu, G.laneH], [sx - G.oHu, G.inH]].concat(into(G.inH));
        }
        // load: from the D pad straight down into the top of the mux
        const mx = sx + G.muxW / 2;
        return [[mx, G.padY + 12], [mx, G.muxTop + G.muxW * 0.18], [sx + G.muxW, G.yD], [fx, G.yD]];
      }
      /** Source value feeding stage k for an operation, given register contents q and serial input s. */
      function srcBit(k, o, q, s) {
        const i = 3 - k;
        if (o === 'hold') return bit(q, i);
        if (o === 'load') return bit(Dpar, i);
        if (o === 'right') return k === 0 ? s : bit(q, i + 1);
        return k === 3 ? s : bit(q, i - 1);
      }

      function drawMux(tt, k, sel, s) {
        const G = L.G;
        const [x, y] = L.P(G.sx(k), G.muxTop);
        const w = G.muxW * s, h = G.mh * s;
        const sl = w * 0.35;
        g.save();
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + w, y + sl);
        g.lineTo(x + w, y + h - sl);
        g.lineTo(x, y + h);
        g.closePath();
        g.fillStyle = tt.panel;
        g.fill();
        g.strokeStyle = tt.ink;
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
        // input ports
        const ports = { load: [G.sx(k) + G.muxW / 2, G.muxTop + G.muxW * 0.18], right: [G.sx(k), G.inR], left: [G.sx(k), G.inL], hold: [G.sx(k), G.inH] };
        Object.keys(ports).forEach((o) => {
          const [px, py] = L.P(...ports[o]);
          D.dot(g, px, py, o === sel ? 3.4 : 2.2, o === sel ? tt.accent : tt.muted);
        });
        if (!L.G.small || s > 1) {
          const lab = (o, dx, dy) => {
            const [px, py] = L.P(...ports[o]);
            D.label(g, { load: 'P', right: 'R', left: 'L', hold: 'H' }[o], px + dx, py + dy, { size: 9, bold: true, color: o === sel ? tt.accent : tt.muted, align: 'center' });
          };
          lab('right', 7, -1);
          lab('left', 7, 0);
          lab('hold', 7, 0);
        }
      }

      /* ---------- draw ---------- */
      function draw() {
        const tt = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H;
        if (key !== lastKey || !L) {
          lastKey = key;
          layout();
        }
        hits.reset();
        const { G, s, P, M } = L;
        const moving = anim && t - anim.t0 < MOVE;
        const frac = moving ? R.ease((t - anim.t0) / MOVE) : 1;
        const showOp = moving ? anim.op : op;
        const ps = Math.max(18, (G.small ? 22 : 26) * Math.min(1.1, s));

        // inactive paths, faint (only when there is room)
        if (!G.small || s >= 0.95) {
          g.save();
          g.globalAlpha = 0.35;
          ['hold', 'right', 'left', 'load'].forEach((o) => {
            if (o === showOp) return;
            for (let k = 0; k < 4; k++) D.wire(g, M(pathTo(k, o)), { color: tt.line, width: 1.3 });
          });
          g.restore();
        }
        // active paths coloured by the value they carry (the value before the edge while moving)
        const qShown = moving ? anim.from : Q;
        const sShown = moving ? anim.s : effSI();
        for (let k = 0; k < 4; k++) {
          const v = srcBit(k, showOp, qShown, sShown);
          K.halo(g, M(pathTo(k, showOp)), { width: 9 });
          K.wire(g, M(pathTo(k, showOp)), v, { width: 2.6 });
        }
        // parallel outputs: Q lines down to the pads
        for (let k = 0; k < 4; k++) {
          const i = 3 - k;
          const cxQ = G.fx(k) + G.boxW / 2;
          const v = moving ? bit(anim.from, i) : bit(Q, i);
          K.wire(g, M([[cxQ, G.boxBot], [cxQ, G.qY - 12]]), moving ? null : v, { width: 2 });
        }
        // feedback lane
        if (feedback !== 'none') {
          const right = op !== 'left';
          const kOut = right ? 3 : 0;
          const qx = G.fx(kOut) + G.boxW / 2;
          const toX = right ? G.srX : G.slX;
          const toY = right ? G.inR + 12 : G.laneL[1] - 13 + 12;
          const so = bit(qShown, right ? 0 : 3);
          const fv = feedback === 'ring' ? so : 1 - so;
          const pts = M([[qx, G.qY + 12], [qx, G.fbY], [toX, G.fbY], [toX, toY]]);
          K.wire(g, pts.slice(0, 2), so, { width: 2.4 });
          if (feedback === 'johnson') {
            const [ix, iy] = P(right ? G.fx(2) + G.boxW / 2 : G.fx(1) - G.mbGap, G.fbY);
            const gw = 30 * Math.min(1, s), gh = 18 * Math.min(1, s);
            const dirL = !right ? 1 : -1;
            K.wire(g, [pts[1], [ix + dirL * gw * 0.6, iy]], so, { width: 2.4 });
            K.wire(g, [[ix - dirL * gw * 0.6, iy], pts[2], pts[3]], fv, { width: 2.4 });
            g.save();
            g.translate(ix, iy);
            if (right) g.rotate(Math.PI);
            K.gate(g, 'NOT', -gw / 2, -gh / 2, gw, gh, {});
            g.restore();
          } else K.wire(g, pts.slice(1), fv, { width: 2.4 });
          const lx = right ? G.fx(1) - G.mbGap : G.fx(2) + G.boxW / 2;
          D.label(g, feedback === 'ring' ? 'ring feedback' : 'Johnson feedback (inverted)', ...P(lx, G.fbY + (G.small ? 13 : -11)), { align: 'center', size: 10.5, bold: true, color: tt.muted });
        }
        // muxes and flip-flops
        for (let k = 0; k < 4; k++) {
          const i = 3 - k;
          drawMux(tt, k, showOp, s);
          const [bx, by] = P(G.fx(k), G.boxTop);
          let flash = 0;
          if (anim && t - anim.t0 < MOVE + 0.5) flash = moving ? 0 : Math.max(0, 1 - (t - anim.t0 - MOVE) / 0.5);
          R.ffBox(g, bx, by, G.boxW * s, G.boxH * s, { name: 'FF' + sub(i), bit: moving ? null : bit(Q, i), flash, small: G.small });
        }
        // moving tokens
        if (moving) {
          for (let k = 0; k < 4; k++) {
            const pts = M(pathTo(k, anim.op));
            const cell = P(G.fx(k) + G.boxW / 2 + 2, G.boxTop + G.boxH * 0.56);
            pts.push(cell);
            const Lp = D.pathLength(pts);
            const v = srcBit(k, anim.op, anim.from, anim.s);
            const p = D.pointAt(pts, Lp * frac);
            R.token(g, p[0], p[1], v, G.small ? 8 * Math.max(0.9, s) : 10.5 * Math.min(1.1, s));
          }
        }
        // parallel inputs (pads above)
        const loadUse = op === 'load' || mode === 'piso' || mode === 'pipo';
        for (let k = 0; k < 4; k++) {
          const i = 3 - k;
          const [px, py] = P(G.sx(k) + G.muxW / 2, G.padY);
          K.pad(g, px, py, '', bit(Dpar, i), { size: ps * 0.9, ring: loadUse });
          D.label(g, 'D' + sub(i), px + ps * 0.45 + 5, py, { size: 11.5, bold: true, color: loadUse ? tt.ink : tt.muted });
          hits.add(px - ps / 2, py - ps / 2, ps, ps, () => setD(Dpar ^ (1 << i)));
        }
        // parallel outputs (pads below)
        const parOut = mode === 'sipo' || mode === 'pipo' || mode === 'universal';
        for (let k = 0; k < 4; k++) {
          const i = 3 - k;
          const [px, py] = P(G.fx(k) + G.boxW / 2, G.qY);
          const v = moving ? bit(anim.from, i) : bit(Q, i);
          const isSO = (op === 'left' ? 3 : 0) === i && (op === 'right' || op === 'left');
          K.pad(g, px, py, '', v, { size: ps, ring: parOut || (isSO && (mode === 'siso' || mode === 'piso')) });
          K.lbl(g, 'Q' + sub(i), px - ps / 2 - 5, py, { size: 12, bold: true, align: 'right', color: tt.ink });
          if (isSO) K.tag(g, 'serial out', px, py + ps / 2 + 11, tt.analog, { size: 9.5, align: 'center' });
        }
        // serial inputs
        const srActive = op === 'right', slActive = op === 'left';
        const [srx, sry] = P(G.srX, G.inR);
        K.pad(g, srx, sry, '', srActive || feedback === 'none' ? (srActive ? sShown : si) : null, { size: ps, ring: srActive && feedback === 'none' });
        D.label(g, 'SR', srx, sry - ps / 2 - 8, { align: 'center', size: 11, bold: true, color: srActive ? tt.ink : tt.muted });
        const [slx, sly] = P(G.slX, G.laneL[1] - 13);
        K.pad(g, slx, sly, '', slActive || feedback === 'none' ? (slActive ? sShown : si) : null, { size: ps, ring: slActive && feedback === 'none' });
        D.label(g, 'SL', slx, sly - ps / 2 - 8, { align: 'center', size: 11, bold: true, color: slActive ? tt.ink : tt.muted });
        if (feedback === 'none') {
          hits.add(srx - ps / 2, sry - ps / 2, ps, ps, () => setSI(1 - si));
          hits.add(slx - ps / 2, sly - ps / 2, ps, ps, () => setSI(1 - si));
        }

        drawWave(tt);
        drawTable(tt);
        narrate();
        const st = state();
        ro1.set(R.bin(Q, 4) + ' (' + Q + ')');
        ro2.set(OPS[op] + ' · S₁S₀ = ' + SEL[op]);
        ro3.set(String(clocks));
        ctx.emit(st);
      }

      function drawWave(tt) {
        const w = L.wave;
        const span = L.comp ? 20 : 30;
        const rows = [
          { name: 'CLK', H: H.clk, color: tt.muted },
          { name: 'SI', H: H.si, color: tt.analog },
        ];
        for (let i = 3; i >= 0; i--) rows.push({ name: 'Q' + sub(i), H: H.q[i], color: tt.digital });
        K.wave(g, w, rows, { t0: t - span, t1: t + 0.4, now: t, grid: HALF * 2, labelW: 40 });
      }
      function drawTable(tt) {
        const T = L.table;
        const rows = log.slice(-6);
        const cells = [['clock', 'did', 'Q₃Q₂Q₁Q₀']];
        if (!rows.length) cells.push(['0', 'start', R.bin(Q, 4)]);
        rows.forEach((r) => cells.push([String(r.n), { hold: 'hold', right: 'right' + (r.si != null ? ' ' + r.si : ''), left: 'left' + (r.si != null ? ' ' + r.si : ''), load: 'load' }[r.op], R.bin(r.q, 4)]));
        const colW = [46, Math.min(84, T.w - 46 - 92 - 14), 92];
        const rowH = Math.min(21, (T.h - 8) / 7);
        const tw = colW.reduce((a, b) => a + b, 0);
        K.grid(g, T.x + (T.w - tw) / 2, T.y + 4, cells, { colW, rowH, size: 11.5, headRow: true, hiRow: cells.length - 1, monoHead: false });
      }

      function narrate() {
        const so = serialOut();
        const parts = {
          siso: '**SISO** (serial in, serial out): bits go in at one end and come out at the other, one per clock. With 4 stages each bit appears at the serial output **4 clocks** after it went in — a digital delay line.',
          sipo: '**SIPO** (serial in, parallel out): shift a word in one bit per clock, then read all four Q outputs at once. After 4 clocks the first bit you sent sits in the last stage. This is how a receiver turns a serial stream into a parallel word.',
          piso: '**PISO** (parallel in, serial out): one **Load** edge copies D₃…D₀ into the flip-flops; then switch to **Shift** and every clock pushes one bit out of the serial output (SO). This is how a transmitter sends a word down one wire.',
          pipo: '**PIPO** (parallel in, parallel out): a plain register. One **Load** edge copies all four inputs at once; **Hold** keeps them. The multiplexer’s hold input is the right way to “not load” — never gate the clock.',
          universal: '**Universal register:** each stage has a 4-to-1 multiplexer. The select code S₁S₀ chooses hold (00), shift right (01), shift left (10) or load (11) for all four stages at once.',
        };
        let md = parts[mode];
        if (feedback !== 'none') md = (feedback === 'ring' ? '**Ring counter:** the serial output feeds the serial input, so the pattern circulates. Load a single 1 and it walks round: n stages give n states.' : '**Johnson (twisted-ring) counter:** the *inverted* serial output feeds back. Starting from 0000 it fills with 1s, then empties: 4 stages give 8 states.');
        md += ' Next edge: **' + OPS[op] + '**' + (op === 'right' || op === 'left' ? ' (serial input ' + effSI() + ', serial out ' + so + ').' : '.');
        say(md);
      }

      const loop = ctx.loop((dt) => {
        advance(t + dt * RATE);
        draw();
        if (!auto && fallAt === Infinity && (!anim || t - anim.t0 > MOVE + 0.6) && loop.running) {
          // nothing left to animate: idle until the next action (the waveform would only scroll)
          loop.pause();
        }
      });

      /* ---------- actions ---------- */
      function setD(v) {
        Dpar = v & 15;
        dTog.forEach((tg, k) => tg.set(bit(Dpar, 3 - k)));
        loop.redraw();
      }
      function setSI(v) {
        si = v ? 1 : 0;
        siTog.set(si);
        K.push(H.si, t, effSI(), 80);
        loop.redraw();
      }
      function setOp(o) {
        op = o;
        segOp.set(o);
        K.push(H.si, t, effSI(), 80);
        loop.redraw();
      }
      function setMode(m) {
        mode = m;
        segMode.set(m);
        if (m === 'siso' || m === 'sipo') setOp(op === 'left' ? 'left' : 'right');
        else if (m === 'pipo' || m === 'piso') setOp('load');
        loop.redraw();
      }
      function clearReg() {
        Q = 0;
        clocks = 0;
        log = [];
        anim = null;
        for (let i = 0; i < 4; i++) K.push(H.q[i], t, 0, 80);
        loop.redraw();
      }
      function setAuto(v) {
        auto = !!v;
        autoTog.set(auto);
        if (auto) {
          nextEdge = t + 0.3;
          if (!loop.running) loop.play();
        }
      }
      /** Apply n clock edges at once (used by "Do it for me"); bits: optional serial input per edge. */
      function pulses(n, bits) {
        for (let k = 0; k < n; k++) {
          if (bits) {
            si = bits[k] ? 1 : 0;
            K.push(H.si, t, effSI(), 80);
          }
          if (clk) setClk(0);
          setClk(1);
          t += 0.5;
          setClk(0);
          t += 0.5;
        }
        siTog.set(si);
        fallAt = Infinity;
        if (anim) anim.t0 = t;
        if (EL.settings.get('motion') === 'reduced') anim = null;
        nudge();
      }

      /* ---------- controls ---------- */
      const ro1 = ctx.readout('Contents Q₃…Q₀');
      const ro2 = ctx.readout('Next edge', { color: 'var(--good)' });
      const ro3 = ctx.readout('Clocks since clear');
      ctx.playbar(loop, {
        reset: () => {
          clearReg();
          t = 0;
          H.clk = K.hist(0);
          H.si = K.hist(effSI());
          H.q = [0, 1, 2, 3].map(() => K.hist(0));
          clk = 0;
          fallAt = Infinity;
          nextEdge = Infinity;
          setAuto(false);
        },
      });
      const segMode = ctx.segmented({
        label: 'Use as',
        options: [['siso', 'SISO'], ['sipo', 'SIPO'], ['piso', 'PISO'], ['pipo', 'PIPO'], ['universal', 'Universal']],
        value: mode,
        onChange: (v) => setMode(v),
      });
      const segOp = ctx.segmented({
        label: 'Next clock edge (S₁S₀)',
        options: [['hold', 'Hold 00'], ['right', 'Shift right 01'], ['left', 'Shift left 10'], ['load', 'Load 11']],
        value: op,
        onChange: (v) => setOp(v),
      });
      const gIn = ctx.group('Inputs');
      const siTog = K.toggle(gIn, { label: 'Serial in', value: si, onChange: (v) => setSI(v ? 1 : 0) });
      const dTog = [3, 2, 1, 0].map((i) => K.toggle(gIn, { label: 'D' + sub(i), value: bit(Dpar, i), onChange: (v) => setD(v ? Dpar | (1 << i) : Dpar & ~(1 << i)) }));
      const fbSel = EL.ui.select({
        label: 'Feedback',
        options: [['none', 'none (serial in switch)'], ['ring', 'ring: SO → SI'], ['johnson', 'Johnson: SO inverted → SI']],
        value: feedback,
        onChange: (v) => {
          feedback = v;
          K.push(H.si, t, effSI(), 80);
          loop.redraw();
        },
      });
      gIn.appendChild(fbSel);
      const gClk = ctx.group('Clock');
      K.button(gClk, 'Clock pulse', () => pulse());
      const autoTog = K.toggle(gClk, { label: 'Auto clock', value: auto, onChange: (v) => setAuto(v) });
      K.button(gClk, 'Clear', () => clearReg());

      function state() {
        return {
          mode, op, si, feedback, D: Dpar, Q, bits: R.bin(Q, 4), q3: bit(Q, 3), q2: bit(Q, 2), q1: bit(Q, 1), q0: bit(Q, 0),
          so: serialOut(), clocks, auto, sel: SEL[op],
          history: log.map((r) => r.q),
        };
      }

      return {
        state,
        set(p) {
          if (p.mode) setMode(p.mode);
          if (p.op) setOp(p.op);
          if (p.feedback) {
            feedback = p.feedback;
            fbSel.input.value = feedback;
          }
          if (p.D != null) setD(p.D);
          if (p.si != null) setSI(p.si);
          if (p.auto != null) setAuto(p.auto);
          if (p.clear) clearReg();
          if (p.Q != null) {
            Q = p.Q & 15;
            for (let i = 0; i < 4; i++) K.push(H.q[i], t, bit(Q, i), 80);
          }
          if (p.shiftIn) pulses(p.shiftIn.length, p.shiftIn);
          else if (p.pulses) pulses(p.pulses);
          loop.redraw();
        },
      };
    },
  });
})();
