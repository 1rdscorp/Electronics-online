/* Digital → multipliers: shift-add-multiplier — a sequential shift-and-add multiplier.
 * Datapath: multiplicand register M (2n bits, shifts left), multiplier register Q (n bits, shifts right),
 * product register P (2n bits), an adder and a 2-to-1 multiplexer, and a cycle counter k.
 * Control unit: a three-state machine IDLE → MUL → DONE. Registers change only on a clock edge. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const A = EL.arithKit;
  const { h } = EL.util;
  const sub = A.sub;

  EL.sim('shift-add-multiplier', {
    title: 'Shift-and-add multiplier (registers + control unit)',
    kind: 'bench',
    category: 'digital',
    subcategory: 'combinational',
    description: 'A sequential multiplier: on every clock edge it tests the lowest bit of the multiplier, adds the shifted multiplicand to the product if that bit is 1, and shifts. A three-state control unit runs it for n cycles.',
    howto:
      '* Set A (multiplicand) and B (multiplier), press **Start**, then give **clock edges** (or press ▶ to let the clock run).\n' +
      '* The first edge **loads**: M ← A, Q ← B, P ← 0, k ← 0, and the control unit moves from IDLE to MUL.\n' +
      '* In MUL, between edges, the circuit looks at $Q_0$. The adder always computes P + M; the multiplexer passes **P + M if $Q_0 = 1$**, otherwise P. At the next edge P loads the multiplexer output, **M shifts left**, **Q shifts right** and k counts up.\n' +
      '* After n cycles the control unit enters DONE and P holds A × B. The table logs every cycle.',
    defaults: { n: 4, A: 13, B: 11, autorun: true },
    create(root, params, ctx) {
      A.css();
      let n = Number(params.n) === 8 ? 8 : 4;
      let a = Math.min(2 ** n - 1, Math.max(0, Number(params.A) || 0));
      let b = Math.min(2 ** n - 1, Math.max(0, Number(params.B) || 0));
      let st = 'idle', start = true, M = 0, Q = 0, P = 0, k = 0;
      let log = [];
      let anim = null; // {t: 0..1, prevP, added}
      let tc = 0;
      const PERIOD = 1.25; // seconds per clock period at 1× speed (when running)
      const say = K.narrator(ctx);
      const W2 = () => 2 ** (2 * n);

      const wrap = h('div.ak-wrap');
      const cvWrap = h('div');
      const logBox = h('div.ak-card.ak-scroll');
      wrap.append(cvWrap, logBox);
      root.appendChild(wrap);

      function reset() {
        st = 'idle';
        start = false;
        M = Q = P = k = 0;
        log = [];
        anim = null;
      }
      function edge() {
        const prevP = P;
        if (st === 'idle' || st === 'done') {
          if (!start) return false;
          M = a;
          Q = b;
          P = 0;
          k = 0;
          st = 'mul';
          start = false;
          log = [];
          anim = { t: 0, kind: 'load', prevP };
          return true;
        }
        const q0 = Q & 1;
        const Mb = M;
        if (q0) P = (P + M) % W2();
        M = (M * 2) % W2();
        Q = Q >> 1;
        k++;
        log.push({ cycle: k, q0, M: Mb, P });
        if (k >= n) st = 'done';
        anim = { t: 0, kind: 'step', added: !!q0, prevP };
        return true;
      }

      /* ---------------- geometry */
      const narrow = (w) => w < 720;
      function geo(nar) {
        const cw = nar ? (n === 4 ? 34 : 20) : n === 4 ? 40 : 30;
        const regW = 2 * n * cw;
        if (!nar) {
          const xR = 2 * 4 * 40 + 60;
          const DW = xR + 330;
          return { nar, DW, DH: 372, cw, ch: cw * 0.9 > 34 ? 34 : Math.max(22, cw * 0.9), xR, regW, y: { M: 52, add: 116, mux: 176, P: 238, Q: 312 }, ctl: { x: xR + 60, y: 20, w: 266, h: 340 } };
        }
        const DW = Math.max(regW + 40, 360);
        const xR = DW - 14;
        return { nar, DW, DH: 640, cw, ch: Math.max(20, Math.min(30, cw * 0.9)), xR, regW, y: { M: 48, add: 108, mux: 166, P: 226, Q: 300 }, ctl: { x: 10, y: 380, w: DW - 20, h: 250 } };
      }
      const heightFor = (w) => {
        const G = geo(narrow(w));
        const s = Math.min(1.15, (w - 6) / G.DW);
        return G.DH * s + 4;
      };
      const c = A.canvas(ctx, cvWrap, heightFor);
      const g = c.g;

      function reg(G, x, y, bits, val, o, t, f) {
        // a register: cells MSB first; `slide` offsets the contents by a fraction of a cell (animation)
        const cw = G.cw, ch = G.ch;
        K.panel(g, x - 4, y - 4, bits * cw + 8, ch + 8, { r: 8, fill: K.rgba(t.panel, 0.9), stroke: o.stroke || t.ink, lw: 1.6 });
        g.save();
        g.beginPath();
        g.rect(x - 2, y - 2, bits * cw + 4, ch + 4);
        g.clip();
        const off = o.slide ? o.slide * cw * (1 - f) : 0;
        for (let i = bits - 1; i >= 0; i--) {
          const v = Math.floor(val / 2 ** i) % 2;
          const cx = x + (bits - 1 - i) * cw + off;
          const hi = o.hiBit === i;
          D.roundRect(g, cx + 2, y + 1, cw - 4, ch - 2, 5);
          g.fillStyle = hi ? K.rgba(t.accent, t.dark ? 0.35 : 0.2) : v ? K.rgba(o.color || t.digital, t.dark ? 0.28 : 0.15) : t.bg;
          g.fill();
          g.strokeStyle = hi ? t.accent : v ? o.color || t.digital : t.line;
          g.lineWidth = hi ? 2.4 : 1.2;
          g.stroke();
          D.label(g, String(v), cx + cw / 2, y + ch / 2 + 0.5, { align: 'center', size: Math.min(15, cw * 0.5), bold: true, mono: true, color: v ? o.color || t.digital : t.muted });
        }
        g.restore();
      }

      function draw() {
        const t = ctx.theme();
        c.clear();
        const G = geo(narrow(c.W));
        const s = Math.min(1.15, (c.W - 6) / G.DW);
        const ox = (c.W - G.DW * s) / 2;
        g.save();
        g.translate(ox, 2);
        g.scale(s, s);
        const { cw, ch, xR, regW, y, nar } = G;
        const x2 = xR - regW; // left edge of the 2n-bit registers
        const xQ = xR - n * cw;
        const f = anim ? Math.min(1, anim.t) : 1;
        const q0 = Q & 1;
        const inMul = st === 'mul';
        const sumBus = (P + M) % W2();
        const muxOut = inMul && q0 ? sumBus : P;
        const fs = nar ? 11 : 12;
        const title = (txt, x, yy) => D.label(g, txt, x, yy, { size: fs, bold: true, color: t.muted });
        // M
        title(nar ? 'M (multiplicand) ⇐ shifts left' : 'Multiplicand M — shifts left each cycle', x2 - 4, y.M - 14);
        reg(G, x2, y.M, 2 * n, M, { slide: anim && anim.kind === 'step' ? 1 : 0 }, t, f);
        // adder
        const ax = x2 + regW * 0.08, aw = regW * 0.84;
        K.wire(g, [[xR - regW / 2, y.M + ch + 4], [xR - regW / 2, y.add]], 1, { color: t.digital, width: 3 });
        K.panel(g, ax, y.add, aw, 30, { fill: K.rgba(t.digital, t.dark ? 0.18 : 0.09), stroke: t.digital, lw: 1.8, r: 8 });
        D.label(g, (nar ? 'adder: ' : '2n-bit adder:  P + M = ') + (inMul ? sumBus : '—'), ax + aw / 2, y.add + 15.5, { align: 'center', size: fs, bold: true, mono: true, color: t.digital });
        // mux (bus-wide), select = Q0 in MUL
        const mx = x2 + regW * 0.2, mw = regW * 0.6, mh = 30;
        const selAdd = inMul && q0;
        g.save();
        g.beginPath();
        g.moveTo(mx, y.mux);
        g.lineTo(mx + mw, y.mux);
        g.lineTo(mx + mw - 14, y.mux + mh);
        g.lineTo(mx + 14, y.mux + mh);
        g.closePath();
        g.fillStyle = t.panel;
        g.fill();
        g.strokeStyle = t.ink;
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
        D.label(g, inMul ? 'MUX → ' + muxOut : 'MUX', mx + mw / 2, y.mux + mh / 2 + 0.5, { align: 'center', size: nar ? 11 : 12, bold: true, mono: inMul, color: inMul ? t.accent : t.muted });
        // inputs of the mux: from the adder (right half) and from P (feedback, left half)
        const inA = mx + mw * 0.7, inP = mx + mw * 0.3;
        K.wire(g, [[inA, y.add + 30], [inA, y.mux]], selAdd ? 1 : 0, { color: selAdd ? t.accent : t.line, width: selAdd ? 3.4 : 2 });
        const fbX = x2 - (nar ? 8 : 18);
        // P feeds back to the adder and to the multiplexer's other input
        const fbOn = inMul && !selAdd;
        K.wire(g, [[fbX, y.mux - 12], [fbX, y.add + 15], [ax, y.add + 15]], 0, { color: t.line, width: 2 });
        K.wire(g, [[x2 + regW * 0.3, y.P + ch + 4], [x2 + regW * 0.3, y.P + ch + 14], [fbX, y.P + ch + 14], [fbX, y.mux - 12], [inP, y.mux - 12], [inP, y.mux]], 0, { color: fbOn ? t.accent : t.line, width: fbOn ? 3.4 : 2 });
        D.dot(g, fbX, y.mux - 12, 3.5, fbOn ? t.accent : t.line);
        if (!nar) {
          D.label(g, 'P + M', inA + 6, y.mux - 8, { size: 10.5, color: selAdd ? t.accent : t.muted, bold: selAdd });
          D.label(g, 'P', inP - 6, y.mux - 20, { align: 'right', size: 10.5, color: inMul && !selAdd ? t.accent : t.muted, bold: true });
        }
        // select line from Q0
        const sx = mx + mw - 7;
        const q0x = xQ + (n - 0.5) * cw;
        K.wire(g, [[q0x, y.Q - 4], [q0x, y.Q - 16], [xR + (nar ? 8 : 16), y.Q - 16], [xR + (nar ? 8 : 16), y.mux + mh / 2], [sx, y.mux + mh / 2]], inMul ? q0 : 0, { width: 2 });
        D.label(g, 'sel', sx + 6, y.mux + mh / 2 - 9, { size: 10, color: t.muted });
        // mux → P
        K.wire(g, [[mx + mw / 2, y.mux + mh], [mx + mw / 2, y.P - 4]], 1, { color: t.digital, width: 3 });
        // P
        // the MUX → P wire crosses this row, so the title is split around it
        title(nar ? 'P (product)' : 'Product P', x2 - 4, y.P - 12);
        if (!nar) D.label(g, 'loads the MUX output', mx + mw / 2 + 8, y.P - 12, { size: 11, color: t.muted });
        const flashP = anim && f < 1 && anim.prevP !== P;
        reg(G, x2, y.P, 2 * n, P, { color: t.good, stroke: flashP ? t.accent : null }, t, f);
        // Q and counter
        title(nar ? 'Q (multiplier) ⇒' : 'Multiplier Q — shifts right', xQ - 4, y.Q + ch + 18);
        reg(G, xQ, y.Q, n, Q, { slide: anim && anim.kind === 'step' ? -1 : 0, hiBit: inMul ? 0 : null }, t, f);
        D.label(g, 'Q' + sub(0), q0x + (nar ? -18 : 12), y.Q - 24, { size: 11, bold: true, color: inMul ? t.accent : t.muted });
        // counter
        const kx = nar ? 14 : x2 - 4, ky = y.Q;
        K.panel(g, kx, ky - 4, nar ? 74 : 96, ch + 8, { r: 8, fill: t.panel, stroke: t.ink, lw: 1.4 });
        D.label(g, 'k = ' + k, kx + (nar ? 37 : 48), ky + ch / 2, { align: 'center', size: 13, bold: true, mono: true });
        D.label(g, 'cycle counter', kx, ky + ch + 18, { size: 10, color: t.muted });
        // clock
        const ckx = nar ? 14 : x2 - 4;
        D.label(g, 'CLK', ckx, y.M - 34 + (nar ? 0 : 0), { size: 10.5, bold: true, color: t.muted });
        if (anim && f < 1) D.label(g, '↑ edge', ckx + 30, y.M - 34, { size: 10.5, bold: true, color: t.accent });

        // control unit
        const C = G.ctl;
        K.panel(g, C.x, C.y, C.w, C.h, { r: 10, fill: K.rgba(t.panel, 0.55), stroke: t.line });
        D.label(g, 'Control unit', C.x + 12, C.y + 16, { size: 12, bold: true, color: t.muted });
        let pI, pM, pD;
        if (!nar) {
          pI = [C.x + 60, C.y + 100];
          pM = [C.x + 190, C.y + 100];
          pD = [C.x + 190, C.y + 230];
        } else {
          pI = [C.x + C.w * 0.18, C.y + 110];
          pM = [C.x + C.w * 0.52, C.y + 110];
          pD = [C.x + C.w * 0.84, C.y + 110];
        }
        const r = nar ? 26 : 30;
        const next = st === 'idle' ? (start ? 'mul' : 'idle') : st === 'mul' ? (k >= n - 1 ? 'done' : 'mul') : start ? 'mul' : 'done';
        const SI = D.state(g, pI[0], pI[1], { label: 'IDLE', r, active: st === 'idle', initial: nar ? -Math.PI / 2 : Math.PI, size: 11 });
        const SM = D.state(g, pM[0], pM[1], { label: 'MUL', r, active: st === 'mul', size: 11 });
        const SD = D.state(g, pD[0], pD[1], { label: 'DONE', r, active: st === 'done', size: 11 });
        D.transition(g, SI, SM, { label: 'Start', active: st === 'idle' && next === 'mul', size: 10.5 });
        D.transition(g, SM, SM, { label: 'k < n−1', loop: -Math.PI / 2, active: st === 'mul' && next === 'mul', size: 10.5 });
        if (!nar) {
          D.transition(g, SM, SD, { label: 'k = n−1', bend: 0.25, active: st === 'mul' && next === 'done', size: 10.5 });
          D.transition(g, SD, SM, { label: 'Start', bend: 0.25, active: st === 'done' && next === 'mul', size: 10.5 });
          D.transition(g, SD, SD, { label: 'Start = 0', loop: Math.PI, active: st === 'done' && next === 'done', size: 10.5 });
        } else {
          D.transition(g, SM, SD, { label: 'k = n−1', bend: 0.3, active: st === 'mul' && next === 'done', size: 10 });
          D.transition(g, SD, SM, { label: 'Start', bend: 0.3, active: st === 'done' && next === 'mul', size: 10 });
        }
        // outputs of the control unit
        const oy = nar ? C.y + 186 : C.y + 290;
        const outs = st === 'idle' ? ['Load = Start = ' + (start ? 1 : 0)] : st === 'mul' ? ['Add = Q₀ = ' + q0 + ',  Shift = 1', 'Count: k ← k + 1'] : ['Done = 1', 'Load = Start = ' + (start ? 1 : 0)];
        D.label(g, 'Outputs now:', C.x + 12, oy, { size: 10.5, color: t.muted, bold: true });
        outs.forEach((o, i) => D.label(g, o, C.x + 12, oy + 18 + i * 17, { size: nar ? 11 : 11.5, mono: true, bold: true, color: t.accent }));
        D.label(g, 'Start = ' + (start ? 1 : 0), C.x + C.w - 12, C.y + 16, { align: 'right', size: 11, mono: true, bold: true, color: start ? t.high : t.muted });
        g.restore();

        // narration, readouts, log
        let md;
        if (st === 'idle') md = start ? '**Start = 1.** The next clock edge loads M ← ' + a + ', Q ← ' + b + ', P ← 0, k ← 0 and moves the control unit to MUL.' : 'The control unit waits in **IDLE**. Press **Start**, then give a clock edge to load the registers.';
        else if (st === 'mul') {
          md = '**Cycle ' + (k + 1) + ' of ' + n + '.** $Q_0 = ' + q0 + '$, so ';
          md += q0 ? 'the multiplexer passes the adder output: at the next edge **P ← P + M = ' + P + ' + ' + M + ' = ' + sumBus + '**' : 'the multiplexer passes P unchanged (**no add**: this bit of the multiplier is 0)';
          md += '; M shifts left (×2) and Q shifts right, bringing the next multiplier bit into $Q_0$.';
        } else md = '**Done** after ' + n + ' cycles: P = `' + A.nib(A.bin(P, 2 * n)) + '` = **' + P + '** = ' + a + ' × ' + b + (P === a * b ? ' ✓' : '') + '. Press Start to multiply again.';
        say(md);
        roP.set(String(P));
        roK.set(st === 'idle' ? '—' : k + ' of ' + n);
        let html = '<table class="ak-log"><thead><tr><th>cycle</th><th>Q₀</th><th>add?</th><th>P after the edge</th></tr></thead><tbody>';
        if (st !== 'idle' || log.length) html += '<tr' + (st === 'mul' && k === 0 ? ' class="cur"' : '') + '><td>load</td><td>—</td><td>M ← ' + a + ', Q ← ' + b + '</td><td>' + A.nib(A.bin(0, 2 * n)) + ' = 0</td></tr>';
        log.forEach((e, i) => {
          html += '<tr' + (i === log.length - 1 ? ' class="cur"' : '') + '><td>' + e.cycle + '</td><td>' + e.q0 + '</td><td>' + (e.q0 ? 'P + ' + e.M : 'no add') + '</td><td>' + A.nib(A.bin(e.P, 2 * n)) + ' = ' + e.P + '</td></tr>';
        });
        html += '</tbody></table>';
        if (logBox._html !== html) {
          logBox._html = html;
          logBox.innerHTML = '<h4>Cycle log</h4>' + html;
        }
      }

      const loop = ctx.loop(
        (dt) => {
          if (anim) {
            anim.t += dt / 0.45;
            if (anim.t >= 1) anim = null;
          }
          if (dt > 0) {
            // the clock runs while playing; the playbar's step button gives exactly one period
            tc += dt;
            if (tc >= PERIOD - 1e-6) {
              tc = 0;
              if (edge()) ctx.emit(api.state());
            }
          }
          draw();
          if (!loop.running && anim) animate();
          if (loop.running && st === 'done' && !anim) loop.pause();
        },
        { autoplay: params.autorun !== false },
      );
      ctx.playbar(loop, { stepDt: PERIOD, reset: () => { reset(); start = true; tc = 0; ctx.emit(api.state()); } });

      /* ---------------- controls */
      const gi = ctx.group('Inputs');
      const segN = ctx.segmented({ label: 'Bits n', options: [[4, '4'], [8, '8']], value: n, group: gi, onChange: (v) => setN(Number(v)) });
      const slA = ctx.slider({ label: 'Multiplicand A', min: 0, max: 2 ** n - 1, step: 1, value: a, group: gi, fmt: (v) => String(v), onInput: (v) => setAB(v, b) });
      const slB = ctx.slider({ label: 'Multiplier B', min: 0, max: 2 ** n - 1, step: 1, value: b, group: gi, fmt: (v) => String(v), onInput: (v) => setAB(a, v) });
      const gc = ctx.group('Control');
      ctx.button('Start', () => {
        start = true;
        loop.redraw();
        ctx.emit(api.state());
      }, 'primary', null, gc);
      ctx.button('Clock edge ↑', () => {
        loop.pause();
        tc = 0;
        if (edge()) ctx.emit(api.state());
        loop.redraw();
      }, '', null, gc);
      ctx.button('Reset', () => {
        loop.pause();
        reset();
        loop.redraw();
        ctx.emit(api.state());
      }, '', null, gc);
      const roP = ctx.readout('Product register P');
      const roK = ctx.readout('Cycle');

      // play the shift animation for a manual edge even while the clock is stopped
      let raf = 0;
      function animate() {
        if (raf) return;
        let last = performance.now();
        const stepA = (ts) => {
          raf = 0;
          if (!anim || loop.running) return;
          const dt = Math.min(0.05, (ts - last) / 1000);
          last = ts;
          if (EL.settings.get('motion') === 'reduced') anim = null;
          else {
            anim.t += dt / 0.45;
            if (anim.t >= 1) anim = null;
          }
          draw();
          if (anim) raf = requestAnimationFrame(stepA);
        };
        raf = requestAnimationFrame(stepA);
      }
      ctx.onCleanup(() => raf && cancelAnimationFrame(raf));

      function setN(v) {
        n = v === 8 ? 8 : 4;
        segN.set(n);
        a = Math.min(a, 2 ** n - 1);
        b = Math.min(b, 2 ** n - 1);
        [slA, slB].forEach((sl) => (sl.input.max = 2 ** n - 1));
        slA.set(a);
        slB.set(b);
        reset();
        loop.redraw();
        ctx.emit(api.state());
      }
      function setAB(na, nb) {
        a = na;
        b = nb;
        // new operands take effect at the next load
        if (st !== 'mul') {
          reset();
          start = loop.running;
        }
        loop.redraw();
        ctx.emit(api.state());
      }

      const api = {
        state: () => ({
          n, A: a, B: b, state: st, start, cycle: k, M, Q, P, product: P, q0: Q & 1,
          done: st === 'done', expected: a * b, correct: st === 'done' && P === a * b,
          added: log.filter((e) => e.q0).length,
        }),
        set(p) {
          if (p.n != null && Number(p.n) !== n) setN(Number(p.n));
          if (p.A != null || p.B != null) {
            a = Math.min(2 ** n - 1, Math.max(0, Number(p.A != null ? p.A : a)));
            b = Math.min(2 ** n - 1, Math.max(0, Number(p.B != null ? p.B : b)));
            slA.set(a);
            slB.set(b);
            loop.pause();
            reset();
          }
          if (p.reset) {
            loop.pause();
            reset();
          }
          if (p.start) start = true;
          if (p.cycle != null) {
            // reload and run to the given cycle (0 = just loaded)
            loop.pause();
            reset();
            start = true;
            edge();
            for (let i = 0; i < Number(p.cycle) && st === 'mul'; i++) edge();
            anim = null;
          }
          if (p.clock) {
            loop.pause();
            for (let i = 0; i < Number(p.clock); i++) edge();
            anim = null;
          }
          if (p.run === true) loop.play();
          if (p.run === false) loop.pause();
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      return api;
    },
  });
})();
