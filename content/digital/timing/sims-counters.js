/* Counter ICs
 *   bcd-cascade      (interactive) two synchronous decade counters cascaded through RCO → CET, driving a two-digit
 *                    display; any modulus 2–100 by synchronous clear, preset load or asynchronous clear (with its glitch)
 *   decoding-spikes  (animation) a 3-bit ripple or synchronous counter feeding a 1-of-8 decoder: the wrong states a
 *                    ripple counter passes through, the spikes they cause, and how a strobe removes them
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.timingKit;

  /* ======================================================================= bcd-cascade */
  const METHODS = [['sync', 'Sync clear'], ['preset', 'Preset load'], ['async', 'Async clear']];
  const QUICK = [[6, '÷6'], [10, '÷10'], [12, '÷12'], [24, '÷24'], [60, '÷60'], [100, '÷100']];
  const two = (c) => (c < 10 ? '0' : '') + c;

  EL.sim('bcd-cascade', {
    title: 'Cascaded decade counters with a chosen modulus',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Two synchronous decade counters, cascaded through the ripple-carry output of the first, drive a two-digit display. Make any modulus from 2 to 100 by a synchronous clear, by presetting, or by an asynchronous clear, and see the glitch the last one causes.',
    howto:
      '* Pick a **modulus** N (the quick buttons or the slider) and a **method**. Changing either restarts the count from the first state of the sequence.\n' +
      '* **Sync clear** (74HC162): a gate decodes N − 1 and the next clock edge clears both counters. **Preset load** (74HC160): at 99 the cascade’s TC loads 100 − N. **Async clear** (74HC160): a gate decodes N itself and clears at once, so N appears for a few nanoseconds.\n' +
      '* The units counter’s ripple-carry output (TC) enables the tens counter (CET), so the tens digit advances on the same clock edge as units 9 → 0. **H** marks an input tied to logic 1.\n' +
      '* **Play** clocks the counter at the chosen rate; **Clock once** gives a single edge. The strip at the bottom records the clock, the units TC, the clear or load line and the count.',
    defaults: { N: 60, method: 'sync', fclk: 5 },
    create(root, params, ctx) {
      let N = Math.round(K.clamp(Number(params.N) || 60, 2, 100));
      let method = METHODS.some((m) => m[0] === params.method) ? params.method : 'sync';
      let fclk = K.clamp(Number(params.fclk) || 5, 0.5, 20);
      let count = 0, edges = 0, cycles = 0, t = 0, nextEdge = 0, flash = 0, lastGlitch = false;
      let log = [];
      const SPAN = 12; // clock periods shown in the strip
      const say = K.narrator(ctx);
      const c = ctx.canvas({ height: (w) => Math.round(330 * Math.min(w / 660, 1.2)) + 168 });
      const g = c.g;

      function info() {
        const full = N === 100;
        const preset = method === 'preset' ? (100 - N) % 100 : null;
        const lo = method === 'preset' ? preset : 0;
        const hi = method === 'preset' ? 99 : N - 1;
        const dec = full || method === 'preset' ? null : method === 'sync' ? N - 1 : N;
        return { full, preset, lo, hi, dec, part: method === 'sync' ? '74HC162' : '74HC160' };
      }
      /** Next state after a clock edge, and whether a transient state appears on the way. */
      function next(cnt) {
        const I = info();
        if (I.full) return [(cnt + 1) % 100, false];
        if (method === 'sync') return [cnt === N - 1 ? 0 : (cnt + 1) % 100, false];
        if (method === 'preset') return [cnt === 99 ? I.preset : cnt + 1, false];
        const n = (cnt + 1) % 100;
        return n === N ? [0, true] : [n, false];
      }
      const per = () => 1 / fclk;
      function reset() {
        count = info().lo;
        edges = 0;
        cycles = 0;
        t = 0;
        flash = 0;
        lastGlitch = false;
        nextEdge = per();
        log = [{ t: 0, c: count, g: false, per: per(), init: true }];
      }
      function edge() {
        const [n, gl] = next(count);
        count = n;
        edges++;
        if (n === info().lo) cycles++;
        lastGlitch = gl;
        if (gl) flash = Math.min(0.15, per() * 0.6);
        log.push({ t: nextEdge, c: n, g: gl, per: per() });
        if (log.length > 400) log.splice(0, 100);
        nextEdge += per();
        ctx.emit(state());
      }
      function at(tt) {
        let lo = 0, hi = log.length - 1;
        if (tt < log[0].t) return null;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (log[m].t <= tt) lo = m;
          else hi = m;
        }
        return log[hi].t <= tt ? log[hi] : log[lo];
      }
      const clkAt = (tt) => {
        const e = at(tt);
        return e && !e.init && tt - e.t < e.per / 2 ? 1 : 0;
      };
      const GW = 0.05; // drawn width of the asynchronous-clear glitch, as a fraction of a period
      /** Level of the clear or load line (active low) at time tt. */
      function ctlAt(tt) {
        const e = at(tt);
        if (!e) return 1;
        const I = info();
        if (I.full) return 1;
        if (method === 'sync') return e.c === N - 1 ? 0 : 1;
        if (method === 'preset') return e.c === 99 ? 0 : 1;
        return e.g && tt - e.t < e.per * GW ? 0 : 1;
      }

      /* ---------------------------------------------------------------- drawing */
      function chip(T, x, y, w, h, part, role, digit, o) {
        K.panel(g, x, y, w, h, { r: 7, fill: T.panel });
        const pins = [['CET', 126], ['CEP', 146], ['~LOAD', 166], ['~CLR', 186], ['CLK', 204]];
        pins.forEach(([nm, yy]) => {
          if (nm === 'CLK') {
            K.line(g, [[x, yy - 6], [x + 8, yy], [x, yy + 6]], T.ink, 1.4);
            K.lbl(g, nm, x + 12, yy, { size: 10, color: T.muted });
          } else K.lbl(g, nm, x + 6, yy, { size: 10, color: T.muted });
        });
        D.label(g, 'TC', x + w - 6, 126, { align: 'right', size: 10, color: T.muted });
        D.label(g, part, x + w / 2 + 14, y + 22, { align: 'center', size: 12, bold: true, color: T.ink });
        D.label(g, role, x + w / 2 + 14, y + 38, { align: 'center', size: 10.5, color: T.muted });
        if (o.preset != null) D.label(g, 'D = ' + o.preset, x + w / 2 + 14, y + 56, { align: 'center', size: 10.5, bold: true, color: T.warn });
        ['Q3', 'Q2', 'Q1', 'Q0'].forEach((nm, k) => {
          const xx = x + 58 + k * 19;
          D.label(g, nm, xx, y + 73, { align: 'center', size: 9, color: T.muted });
          D.led(g, xx, y + 88, 5, !!((digit >> (3 - k)) & 1), T.high);
        });
      }
      function tie(T, x, y) {
        K.line(g, [[x, y], [x + 14, y]], T.high, 2);
        D.label(g, 'H', x - 3, y, { align: 'right', size: 10, bold: true, color: T.high });
      }
      function drawCircuit(T, b) {
        const s = Math.min(b.w / 660, 1.2);
        g.save();
        g.translate(b.x + (b.w - 660 * s) / 2, b.y);
        g.scale(s, s);
        const I = info();
        const tens = Math.floor(count / 10), units = count % 10;
        const uTC = units === 9 ? 1 : 0;
        const tTC = uTC && tens === 9 ? 1 : 0;
        const clk = loop.running ? clkAt(t) : 0;
        const glitchNow = method === 'async' && flash > 0;
        let ctl = 1;
        if (!I.full) {
          if (method === 'sync') ctl = count === N - 1 ? 0 : 1;
          else if (method === 'preset') ctl = tTC ? 0 : 1;
          else ctl = glitchNow ? 0 : 1;
        }
        // title
        D.label(g, METHODS.find((m) => m[0] === method)[1] + (I.full ? ' (not needed)' : ''), 16, 20, { size: 13, bold: true, color: T.ink });
        D.label(g, I.part + ' × 2,  ÷' + N, 16, 40, { size: 11, color: T.muted });
        D.label(g, 'sequence ' + two(I.lo) + ' → ' + two(I.hi), 16, 58, { size: 11, color: T.muted });
        // display
        K.panel(g, 316, 4, 128, 80, { r: 8, fill: T.dark ? '#0b0f14' : '#1b2027' });
        const shown = glitchNow ? N % 100 : count;
        const dcol = glitchNow ? T.warn : T.bad;
        K.seg7(g, 340, 13, 62, K.SEG[Math.floor(shown / 10)], { color: dcol });
        K.seg7(g, 388, 13, 62, K.SEG[shown % 10], { color: dcol });
        D.label(g, 'display, through', 456, 26, { size: 10, color: T.muted });
        D.label(g, 'BCD-to-7-segment', 456, 40, { size: 10, color: T.muted });
        D.label(g, 'decoders', 456, 54, { size: 10, color: T.muted });
        if (method === 'async' && lastGlitch && !I.full) K.tag(g, 'passed through ' + N + ' (≈ 20 ns)', 456, 74, { size: 10, bold: true, color: T.bad });
        // RCO → CET of the tens counter
        const cR = K.lvl(uTC);
        K.line(g, [[560, 126], [582, 126], [582, 100], [170, 100], [170, 126], [200, 126]], cR, 2);
        K.tag(g, 'units TC → tens CET', 376, 100, { align: 'center', size: 10, bold: true, color: T.muted });
        // units: CET, CEP tied high (and LOAD or CLR when unused)
        const unitTies = [126, 146];
        if (method === 'preset' || I.full) unitTies.push(186);
        if (method !== 'preset' || I.full) unitTies.push(166);
        const yMax = Math.max.apply(null, unitTies);
        K.line(g, [[414, 118], [414, yMax]], T.high, 2);
        unitTies.forEach((yy) => K.line(g, [[414, yy], [430, yy]], T.high, 2));
        D.label(g, 'H', 414, 110, { align: 'center', size: 10, bold: true, color: T.high });
        // tens: CEP tied high, unused CLR/LOAD tied high
        tie(T, 186, 146);
        if (method === 'preset' || I.full) tie(T, 186, 186);
        if (method !== 'preset' || I.full) tie(T, 186, 166);
        // clock
        const cC = K.lvl(clk);
        K.panel(g, 16, 188, 76, 32, { r: 6, fill: T.panel });
        D.label(g, 'CLK', 28, 204, { size: 11, bold: true, color: T.ink });
        D.label(g, K.num(fclk, 3) + ' Hz', 86, 204, { align: 'right', size: 10, color: T.muted });
        K.line(g, [[92, 204], [200, 204]], cC, 2);
        K.line(g, [[140, 204], [140, 240], [408, 240], [408, 204], [430, 204]], cC, 2);
        D.dot(g, 140, 204, 3, cC);
        // clear or load logic
        const cL = K.lvl(ctl);
        if (!I.full && method !== 'preset') {
          const bits = [];
          const v = I.dec;
          [[Math.floor(v / 10), 'T'], [v % 10, 'U']].forEach(([dg, p]) => {
            for (let k = 3; k >= 0; k--) if ((dg >> k) & 1) bits.push([p + k, p === 'T' ? (tens >> k) & 1 : (units >> k) & 1]);
          });
          const n = bits.length;
          const gh = Math.max(36, n * 11 + 8);
          const gy = 282 - gh / 2;
          const pins = D.gate(g, n > 1 ? 'NAND' : 'NOT', 46, gy, 54, gh, { inputs: n });
          pins.ins.forEach((p, k) => {
            K.line(g, [[p[0] - 12, p[1]], [p[0], p[1]]], K.lvl(bits[k][1]), 1.8);
            D.label(g, bits[k][0], p[0] - 15, p[1], { align: 'right', size: 9.5, bold: true, color: T.muted });
          });
          D.label(g, (method === 'sync' ? 'decode ' : 'decode ') + v, 70, 282 + gh / 2 + 12, { align: 'center', size: 10, color: T.muted });
          K.line(g, [[100, 282], [396, 282], [396, 186], [430, 186]], cL, 2);
          K.line(g, [[176, 282], [176, 186], [200, 186]], cL, 2);
          D.dot(g, 176, 282, 3, cL);
          D.label(g, 'T = tens, U = units bit', 210, 300, { size: 9.5, color: T.muted });
        }
        if (!I.full && method === 'preset') {
          const cT = K.lvl(tTC);
          K.line(g, [[330, 126], [350, 126], [350, 262], [228, 262], [228, 300], [240, 300]], cT, 2);
          D.gate(g, 'NOT', 240, 288, 42, 24, {});
          K.line(g, [[282, 300], [298, 300], [298, 318]], cL, 2);
          K.line(g, [[164, 318], [386, 318]], cL, 2);
          K.line(g, [[164, 318], [164, 166], [200, 166]], cL, 2);
          K.line(g, [[386, 318], [386, 166], [430, 166]], cL, 2);
          D.dot(g, 298, 318, 3, cL);
          D.label(g, 'tens TC = 1 only at 99', 392, 272, { size: 9.5, color: T.muted }); // right of the LOAD wire
        }
        // chips (drawn after the wires so the pins end on their edges)
        chip(T, 200, 112, 130, 102, I.part, 'tens', tens, { preset: method === 'preset' && !I.full ? Math.floor(I.preset / 10) : null });
        chip(T, 430, 112, 130, 102, I.part, 'units', units, { preset: method === 'preset' && !I.full ? I.preset % 10 : null });
        // what happens at the end of the sequence
        let n1, n2;
        if (I.full) { n1 = 'N = 100: two decades'; n2 = 'wrap 99 → 00 by themselves'; }
        else if (method === 'sync') { n1 = '~CLR low during ' + (N - 1) + ':'; n2 = 'the next edge clears to 00'; }
        else if (method === 'preset') { n1 = '~LOAD low during 99:'; n2 = 'the next edge loads ' + two(I.preset); }
        else { n1 = '~CLR low as soon as ' + N + ' appears:'; n2 = 'clears at once, no clock needed'; }
        // the bar belongs over the pin name only, so the name and the rest of the line are drawn separately
        const bar = /^~[A-Z]+ /.exec(n1);
        if (bar) {
          const wPin = K.lbl(g, bar[0].trim(), 452, 300, { size: 10.5, bold: true, color: T.ink });
          D.label(g, n1.slice(bar[0].length), 452 + wPin + 3.5, 300, { size: 10.5, bold: true, color: T.ink });
        } else K.lbl(g, n1, 452, 300, { size: 10.5, bold: true, color: T.ink });
        D.label(g, n2, 452, 316, { size: 10.5, color: T.muted });
        g.restore();
      }
      function drawStrip(T, r) {
        const P = per();
        const t1 = Math.max(t, SPAN * P);
        const t0 = t1 - SPAN * P;
        const I = info();
        const ctlName = I.full ? '~CLR' : method === 'preset' ? '~LOAD' : '~CLR';
        const rows = [
          { name: 'CLK', color: T.trace1, fn: clkAt },
          { name: 'units TC', color: T.trace2, fn: (tt) => { const e = at(tt); return e ? (e.c % 10 === 9 ? 1 : 0) : 0; }, nameSize: 10.5 },
          { name: ctlName, color: T.trace3, fn: ctlAt, hl: method === 'async' ? (tt) => ctlAt(tt) === 0 : null },
          { name: 'count', color: T.ink, kind: 'a', fn: () => null },
        ];
        const out = K.rows(g, r, rows, { t0, t1, labelW: 78, grid: P, cursor: t, hlColor: T.bad });
        // the count as a bus
        const yc = out.rowY(3), hh = out.rh * 0.3;
        g.save();
        g.beginPath();
        g.rect(out.x0, r.y, out.w, r.h);
        g.clip();
        for (let i = 0; i < log.length; i++) {
          const e = log[i];
          const a = e.t, b = i + 1 < log.length ? log[i + 1].t : t;
          if (b < t0 || a > t1 || b <= a) continue;
          const xa = out.X(a), xb = out.X(Math.min(b, t));
          if (xb - xa < 2) continue;
          K.line(g, [[xa, yc], [xa + 3, yc - hh], [xb - 3, yc - hh], [xb, yc], [xb - 3, yc + hh], [xa + 3, yc + hh], [xa, yc]], T.ink, 1.3);
          if (e.g) {
            const xg = out.X(a + e.per * GW);
            g.fillStyle = K.alpha(T.bad, 0.4);
            g.fillRect(xa, yc - hh, Math.max(3, xg - xa), 2 * hh);
          }
          if (xb - xa > 20) D.label(g, two(e.c), (xa + xb) / 2, yc, { align: 'center', size: 10, mono: true, color: T.ink });
        }
        g.restore();
        if (method === 'async' && !I.full) D.label(g, 'red: the ' + N + ' glitch, drawn much wider than its ≈ 20 ns', r.x + r.w - 10, r.y + r.h + 12, { align: 'right', size: 10, color: T.bad });
        else D.label(g, 'one grid line per clock period', r.x + r.w - 10, r.y + r.h + 12, { align: 'right', size: 10, color: T.muted });
      }
      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        drawCircuit(T, { x: 0, y: 0, w: W, h: H - 168 });
        drawStrip(T, { x: 6, y: H - 160, w: W - 12, h: 138 });
        const I = info();
        roC.set(two(count));
        roS.set(two(I.lo) + ' → ' + two(I.hi));
        roF.set(K.fhz(fclk / N));
        roE.set(String(edges));
      }
      function narrate() {
        const I = info();
        let s;
        if (I.full) s = 'With N = 100 nothing needs decoding: two decade counters count 00 to 99 and wrap by themselves. The tens counter only advances when the units counter’s **TC** (high at 9) enables it, on the same clock edge as units 9 → 0.';
        else if (method === 'sync') s = '**Synchronous clear.** The NAND gate decodes ' + (N - 1) + ', the **last** state, and holds $\\overline{\\text{CLR}}$ low for a whole clock period; the 74HC162 clears only on the next clock edge. The display runs 00 to ' + two(N - 1) + ': ' + N + ' states, so the clear line pulses at $f_{CLK}/' + N + '$. Clean and glitch-free.';
        else if (method === 'preset') s = '**Preset load.** The counter runs up to 99, where the cascade’s TC goes high and $\\overline{\\text{LOAD}}$ low; the next edge loads ' + two(I.preset) + ' (100 − ' + N + '). The sequence ' + two(I.preset) + ' … 99 also has ' + N + ' states, so it divides by ' + N + ' just as well — but the display does not start at 00, so this suits frequency dividers rather than clocks.';
        else s = '**Asynchronous clear.** The gate decodes ' + N + ' **itself**, and the 74HC160’s $\\overline{\\text{CLR}}$ acts at once, without a clock edge. So the counter really does reach ' + N + ', for the few nanoseconds the gate and the clear take: a glitch that anything decoding the outputs can see. If one flip-flop clears faster than the others, $\\overline{\\text{CLR}}$ may be released too early and the counter can end in a wrong state. Prefer a synchronous clear.';
        say(s);
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          t += dt;
          let k = 0;
          while (t >= nextEdge && k++ < 50) edge();
          if (flash > 0) flash -= dt;
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { reset(); changed(); } });
      ctx.button('Clock once', () => {
        t = nextEdge;
        edge();
        flash = 0;
        loop.redraw();
      });
      const segQ = ctx.segmented({ label: 'Modulus', options: QUICK.map(([v, l]) => [String(v), l]), value: String(N), onChange: (v) => { N = Number(v); sN.set(N); restart(); } });
      const sN = ctx.slider({ label: 'N', min: 2, max: 100, step: 1, value: N, fmt: (v) => '÷' + v, onInput: (v) => { N = Math.round(v); segQ.set(String(N)); restart(); } });
      const segM = ctx.segmented({ label: 'Method', options: METHODS, value: method, onChange: (v) => { method = v; restart(); } });
      const sF = ctx.slider({ label: 'Clock', min: 0.5, max: 20, step: 0.5, value: fclk, fmt: (v) => K.num(v, 3) + ' Hz', onInput: (v) => { fclk = v; nextEdge = Math.min(nextEdge, t + per()); changed(); } });
      const roC = ctx.readout('Count', { color: 'var(--c-bad)' });
      const roS = ctx.readout('Sequence');
      const roF = ctx.readout('Output $f_{CLK}/N$');
      const roE = ctx.readout('Clock edges');
      function restart() {
        reset();
        changed();
      }
      function changed() {
        narrate();
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        const I = info();
        return {
          N, method, fclk, count, tens: Math.floor(count / 10), units: count % 10, lo: I.lo, hi: I.hi, states: I.hi - I.lo + 1,
          preset: I.preset, decode: I.dec, part: I.part, fout: fclk / N, edges, cycles, glitch: lastGlitch,
        };
      }
      reset();
      narrate();
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.N != null) { N = Math.round(K.clamp(Number(p.N), 2, 100)); sN.set(N); segQ.set(String(N)); }
          if (p.method && METHODS.some((m) => m[0] === p.method)) { method = p.method; segM.set(method); }
          if (p.fclk != null) { fclk = K.clamp(Number(p.fclk), 0.5, 20); sF.set(fclk); }
          if (p.N != null || p.method) reset();
          if (p.reset) reset();
          if (p.step) {
            const n = Math.max(1, Math.round(Number(p.step)) || 1);
            for (let k = 0; k < n; k++) { t = nextEdge; edge(); }
            flash = 0;
          }
          changed();
        },
        destroy() {},
      };
    },
  });

  /* ======================================================================= decoding-spikes */
  const P = 100; // clock period, ns
  const E0 = 40; // first clock edge, ns
  const SPANNS = 8 * P + 60;

  EL.sim('decoding-spikes', {
    title: 'Decoding spikes: ripple and synchronous counters',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'A 3-bit counter drives a 1-of-8 decoder through one full count. In a ripple counter each flip-flop waits for the one before it, so the outputs pass briefly through wrong counts and the decoder answers each one with a spike. A synchronous counter, or a strobe that enables the decoder only after the count has settled, removes them.',
    howto:
      '* **Counter**: in the ripple counter Q1 changes $t_{pd}$ after Q0 falls and Q2 another $t_{pd}$ after Q1 falls; in the synchronous one all bits change together, $t_{pd}$ after the clock edge.\n' +
      '* Red patches mark **decoding spikes**: decoder outputs that pulse for a count that is only passing through.\n' +
      '* **Strobe** enables the decoder only in the second half of each clock period. It works as long as the ripple has settled by then — try $t_{pd}$ = 25 ns.\n' +
      '* The panel on the right shows the decoder outputs at the cursor. Play slowly and watch the wrong output flash.',
    defaults: { mode: 'ripple', tpd: 15, strobe: false },
    create(root, params, ctx) {
      let mode = params.mode === 'sync' ? 'sync' : 'ripple';
      let tpd = K.clamp(Number(params.tpd) || 15, 5, 30);
      let strobe = !!params.strobe;
      let cur = 0;
      let res = null;
      const say = K.narrator(ctx);
      const c = ctx.canvas({ height: (w) => (w >= 640 ? 470 : 640) });
      const g = c.g;

      function compute() {
        // bit change events
        const bits = [[[-1e9, 0]], [[-1e9, 0]], [[-1e9, 0]]];
        let cnt = 0;
        const edges = [];
        for (let k = 0; k < 8; k++) {
          const e = E0 + k * P;
          edges.push(e);
          const nxt = (cnt + 1) % 8;
          for (let b = 0; b < 3; b++) {
            const old = (cnt >> b) & 1, nw = (nxt >> b) & 1;
            if (old === nw) continue;
            // ripple: bit b changes after b + 1 delays (it waits for every lower bit to fall)
            const when = mode === 'sync' ? e + tpd : e + (b + 1) * tpd;
            bits[b].push([when, nw]);
          }
          cnt = nxt;
        }
        const bitAt = (b, tt) => {
          const L = bits[b];
          let v = 0;
          for (let i = 0; i < L.length && L[i][0] <= tt; i++) v = L[i][1];
          return v;
        };
        const countAt = (tt) => bitAt(0, tt) | (bitAt(1, tt) << 1) | (bitAt(2, tt) << 2);
        const strobeAt = (tt) => {
          if (tt < E0) return 0;
          const ph = (tt - E0) % P;
          return ph >= P / 2 + 5 && ph < P - 5 ? 1 : 0;
        };
        const settledAt = (tt) => (tt < E0 ? 0 : (Math.floor((tt - E0) / P) + 1) % 8);
        const yAt = (k, tt) => (countAt(tt) === k && (!strobe || strobeAt(tt)) ? 1 : 0);
        // the high stretches of every decoder output, and which are spikes
        const spikes = [];
        const STEP = 0.25;
        for (let k = 0; k < 8; k++) {
          let a = null;
          for (let tt = 0; tt <= SPANNS + STEP; tt += STEP) {
            const v = tt <= SPANNS ? yAt(k, tt) : 0;
            if (v && a == null) a = tt;
            if (!v && a != null) {
              if (settledAt(a) !== k) spikes.push({ k, a, b: tt });
              a = null;
            }
          }
        }
        spikes.sort((p, q) => p.a - q.a);
        res = { bits, bitAt, countAt, strobeAt, yAt, spikes, edges, settle: mode === 'sync' ? tpd : 3 * tpd };
      }
      const clkAt = (tt) => (tt >= E0 && (tt - E0) % P < P / 2 ? 1 : 0);
      const inSpike = (k, tt) => res.spikes.some((s) => s.k === k && tt >= s.a && tt < s.b);

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 640) return { strip: { x: 6, y: 6, w: W - 160, h: H - 30 }, panel: { x: W - 146, y: 6, w: 140, h: H - 30 } };
        return { strip: { x: 6, y: 6, w: W - 12, h: H - 200 }, panel: { x: 6, y: H - 186, w: W - 12, h: 180 } };
      }
      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        const rows = [
          { name: 'CLK', color: T.trace1, fn: clkAt },
          { name: 'Q0', color: T.trace2, fn: (tt) => res.bitAt(0, tt) },
          { name: 'Q1', color: T.trace2, fn: (tt) => res.bitAt(1, tt) },
          { name: 'Q2', color: T.trace2, fn: (tt) => res.bitAt(2, tt) },
        ];
        if (strobe) rows.push({ name: 'STROBE', color: T.warn, fn: res.strobeAt, nameSize: 10.5 });
        for (let k = 0; k < 8; k++) rows.push({ name: 'Y' + k, color: T.trace3, fn: (tt) => res.yAt(k, tt), hl: (tt) => inSpike(k, tt), width: 1.8 });
        const out = K.rows(g, L.strip, rows, { t0: 0, t1: SPANNS, labelW: 64, grid: P / 2, cursor: cur, hlColor: T.bad });
        // the settled count in each period, above the clock row
        for (let k = 0; k < 8; k++) {
          const a = E0 + k * P;
          D.label(g, String((k + 1) % 8), out.X(a + P * 0.75), out.rowY(0), { align: 'center', size: 10, mono: true, color: T.muted });
        }
        // time axis
        for (let tt = 0; tt <= SPANNS; tt += 200) D.label(g, tt + ' ns', out.X(tt), L.strip.y + L.strip.h + 12, { align: 'center', size: 10, color: T.muted });
        drawPanel(T, L.panel);
        roS.set(String(res.spikes.length));
        roT.set(K.num(res.settle, 3) + ' ns');
      }
      function drawPanel(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { r: 8, fill: K.alpha(T.panel, 0.6) });
        const n = res.countAt(cur);
        D.label(g, 'at the cursor', b.x + b.w / 2, b.y + 18, { align: 'center', size: 11, bold: true, color: T.ink });
        D.label(g, 'Q2 Q1 Q0 = ' + ((n >> 2) & 1) + ' ' + ((n >> 1) & 1) + ' ' + (n & 1), b.x + b.w / 2, b.y + 38, { align: 'center', size: 11, mono: true, color: K.pen(T.trace2) });
        const settled = cur < E0 ? 0 : (Math.floor((cur - E0) / P) + 1) % 8;
        const wide = b.w > 200;
        const y0 = b.y + 62;
        for (let k = 0; k < 8; k++) {
          const on = res.yAt(k, cur) === 1;
          const bad = on && inSpike(k, cur);
          const xx = wide ? b.x + 30 + (k % 4) * ((b.w - 60) / 3) : b.x + 40;
          const yy = wide ? y0 + Math.floor(k / 4) * 34 : y0 + k * Math.min(34, (b.h - 120) / 7.5);
          D.led(g, xx, yy, 7, on, bad ? T.bad : T.good);
          D.label(g, 'Y' + k, xx + 14, yy, { size: 11, bold: true, color: bad ? T.bad : T.ink });
          if (bad) D.label(g, 'spike', xx + 38, yy, { size: 10, bold: true, color: T.bad });
        }
        const yb = b.y + b.h - 34;
        D.label(g, 'settles to ' + settled, b.x + b.w / 2, yb, { align: 'center', size: 10.5, color: T.muted });
        D.label(g, K.num(cur, 3) + ' ns', b.x + b.w / 2, yb + 16, { align: 'center', size: 10.5, mono: true, color: T.muted });
      }
      function narrate() {
        let s;
        const list = res.spikes.map((p) => 'Y' + p.k).join(', ');
        if (mode === 'sync') s = '**Synchronous counter.** All three flip-flops share the clock and change together, $t_{pd}$ after each edge, so the count jumps straight from one value to the next and the decoder never sees a wrong state. (Real flip-flops differ by a nanosecond or two, so fast decoders can still show tiny slivers; that is one reason designers strobe anyway.)';
        else if (!strobe) s = '**Ripple counter: ' + res.spikes.length + ' spikes per count cycle** (' + list + '). Each flip-flop is clocked by the one before it, so on 3 → 4 the outputs go 011 → 010 → 000 → 100, and the decoder briefly answers 2 and 0. A spike lasts about $t_{pd}$ = ' + tpd + ' ns — short, but long enough to clock a flip-flop or reset a register.';
        else if (res.spikes.length) s = '**The strobe is too early.** The last flip-flop changes ' + 3 * tpd + ' ns (3 × $t_{pd}$) after the edge, but the strobe opens at 55 ns, so wrong counts still get through (' + list + '). Slow the clock, use faster flip-flops, or use a synchronous counter.';
        else s = '**Strobed decoder.** The decoder is enabled only from 55 ns to 95 ns after each edge, when the ripple has finished (3 × $t_{pd}$ = ' + 3 * tpd + ' ns). Every output now gives one clean pulse per count and the spikes are gone — at the price of shorter output pulses.';
        say(s);
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          cur += dt * 70;
          if (cur > SPANNS) cur = 0;
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { cur = 0; } });
      const segM = ctx.segmented({ label: 'Counter', options: [['ripple', 'Ripple'], ['sync', 'Synchronous']], value: mode, onChange: (v) => { mode = v; changed(); } });
      const sT = ctx.slider({ label: 'Flip-flop delay $t_{pd}$', min: 5, max: 30, step: 1, value: tpd, fmt: (v) => v + ' ns', onInput: (v) => { tpd = v; changed(); } });
      const tS = ctx.toggle({ label: 'Strobe the decoder', value: strobe, onChange: (v) => { strobe = v; changed(); } });
      const roS = ctx.readout('Spikes per cycle', { color: 'var(--c-bad)' });
      const roT = ctx.readout('Count settles after');
      function changed() {
        compute();
        narrate();
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return { mode, tpd, strobe, period: P, spikes: res.spikes.length, spikeOutputs: res.spikes.map((p) => 'Y' + p.k).join(' '), settle: res.settle };
      }
      compute();
      narrate();
      cur = E0 + 3 * P + 1.6 * tpd;
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode === 'sync' ? 'sync' : 'ripple'; segM.set(mode); }
          if (p.tpd != null) { tpd = K.clamp(Number(p.tpd), 5, 30); sT.set(tpd); }
          if (p.strobe != null) { strobe = !!p.strobe; tS.input.checked = strobe; }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
