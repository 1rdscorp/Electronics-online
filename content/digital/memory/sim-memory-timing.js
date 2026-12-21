/* Sim: memory-timing (bench) — when may a processor take the data of an asynchronous SRAM read?
 * The address changes at t = 0 (the chip is already selected), the processor pulls ~OE low a little later.
 * The data bus floats (Z) until the output drivers turn on, then shows whatever the sense amplifiers
 * hold — first still parts of the OLD word, bit by bit changing to the new word. The new word is only
 * guaranteed from t_valid = max(t_AA, t_OEfall + t_OE). The processor latches the bus at the sample
 * moment and needs the data stable for its setup time t_su before that moment.
 * Mode "free": drag the sample moment. Mode "clock": the processor samples on a clock edge, after
 * 1 + (wait states) clock periods.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const M = EL.memKit;

  const OLD = 0xc3, NEW = 0x5e;
  const ADDR_OLD = 0x1a3, ADDR_NEW = 0x1a4;
  const T_OEF = 10; // the processor pulls ~OE low 10 ns after the address changes
  const T_LZ = 3; // the outputs leave Z 3 ns after ~OE falls (but are not yet valid)
  const T_SU = 5; // processor setup time
  // each output bit reaches its new value at its own fraction of t_AA (bit 7 … bit 0); the slowest is exactly t_AA
  const FRAC = { 7: 0.7, 6: 0.6, 5: 0.8, 4: 0.88, 3: 1.0, 2: 0.76, 1: 0.66, 0: 0.93 };
  const FREQS = [20, 25, 40, 50, 80, 100];
  const MAXW = 6; // most wait states the control offers (enough for the default 55 ns memory at every clock)

  EL.sim('memory-timing', {
    title: 'Memory read timing: when is the data valid?',
    kind: 'bench',
    category: 'digital',
    subcategory: 'memory',
    description: 'A read cycle of an asynchronous SRAM as a timing diagram. Move the moment the processor latches the data bus: too early and it takes a floating bus or a mix of the old and the new word.',
    howto:
      '* The address changes at $t = 0$; the processor pulls $\\overline{OE}$ low 10 ns later. Each data bit reaches its new value at its own moment — the datasheet only promises that **all** are valid by the **access time** $t_{AA}$ after the address, and $t_{OE}$ after $\\overline{OE}$ falls.\n' +
      '* **Drag** the sample line (or use the slider). The processor needs the data stable for its setup time $t_{su}$ = 5 ns before the sample moment (shaded).\n' +
      '* Too early: you latch **Z** (nobody drives the bus), unknown levels, or a **mix of the old and the new word**.\n' +
      '* In **Clocked processor** mode the processor samples on a clock edge, $1 + w$ clock periods after the address ($w$ = wait states). Find the fewest wait states that still give a positive margin.',
    defaults: { mode: 'free', tAA: 55, tOE: 20, tSample: 40, f: 50, waits: 0 },
    create(root, params, ctx) {
      let mode = params.mode === 'clock' ? 'clock' : 'free';
      let tAA = Number(params.tAA) || 55;
      let tOE = Number(params.tOE) || 20;
      let tFree = params.tSample == null ? 40 : Number(params.tSample);
      let f = FREQS.includes(Number(params.f)) ? Number(params.f) : 50;
      let waits = Math.max(0, Math.min(MAXW, Number(params.waits) || 0));
      let drag = false;
      const say = K.narrator(ctx);

      const T = () => 1000 / f;
      const tOn = () => T_OEF + tOE; // outputs valid (enable path)
      const tValid = () => Math.max(tAA, tOn());
      const tS = () => (mode === 'clock' ? (1 + waits) * T() : tFree);
      const tBit = (b) => FRAC[b] * tAA;
      // value of bit b on the bus at time t: 0/1, 'Z' (floating) or 'X' (drivers turning on)
      function busBit(b, t) {
        if (t < T_OEF + T_LZ) return 'Z';
        if (t < tOn()) return 'X';
        return t < tBit(b) ? (OLD >> b) & 1 : (NEW >> b) & 1;
      }
      function sample() {
        const t = tS();
        const bits = [];
        for (let b = 7; b >= 0; b--) bits.push(busBit(b, t));
        return bits;
      }
      function verdict() {
        const t = tS();
        if (t < T_OEF + T_LZ) return 'float';
        if (t < tOn()) return 'unknown';
        if (t < tValid()) return 'early';
        if (t - T_SU < tValid()) return 'setup';
        return 'ok';
      }
      const span = () => {
        if (mode === 'free') return 160;
        return Math.max(100, Math.ceil((Math.max(tS(), tValid() + T_SU) + 15) / 20) * 20);
      };
      const minWaits = () => Math.max(0, Math.ceil((tValid() + T_SU) / T() - 1e-9) - 1);

      /* ---------------------------------------------------------------- drawing */
      const narrowFor = (W) => W < 560;
      const rowsFor = () => (mode === 'clock' ? ['CLK', 'ADDR', '~CS', '~OE', 'DATA'] : ['ADDR', '~CS', '~OE', 'DATA']);
      const heightFor = (W) => {
        const n = narrowFor(W);
        return 30 + rowsFor().length * (n ? 30 : 32) + 8 * 15 + 6 + 44 + 22 + 8 + (n ? 120 : 84);
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      c.cv.style.touchAction = 'pan-y';
      let geo = null;

      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const nar = narrowFor(W);
        const LW = nar ? 44 : 62;
        const x0 = 8 + LW, x1 = W - (nar ? 12 : 22);
        const t1 = span();
        const TM = -10; // the diagram starts 10 ns before the address changes
        const X = (tt) => x0 + ((tt - TM) / (t1 - TM)) * (x1 - x0);
        geo = { x0, x1, t1, TM };
        const rh = nar ? 30 : 32;
        let y = 30;
        D.label(g, nar ? 'Read ' + M.hex(ADDR_NEW, 3) + 'h (holds ' + M.hex(NEW, 2) + 'h); previous word ' + M.hex(OLD, 2) + 'h' : 'Read of address ' + M.hex(ADDR_NEW, 3) + 'h (holds ' + M.hex(NEW, 2) + 'h) — the previous read returned ' + M.hex(OLD, 2) + 'h', 10, 13, { size: nar ? 10.5 : 11.5, bold: true, color: t.muted });
        const rows = rowsFor();
        const top0 = y;
        // shaded setup window and valid region
        const ts = tS();
        const yEnd = top0 + rows.length * rh + 8 * 15 + 6;
        g.save();
        g.fillStyle = K.rgba(t.good, t.dark ? 0.1 : 0.07);
        g.fillRect(X(tValid()), top0, x1 - X(tValid()), yEnd - top0);
        g.fillStyle = K.rgba(t.warn, t.dark ? 0.2 : 0.14);
        g.fillRect(X(Math.max(0, ts - T_SU)), top0, X(ts) - X(Math.max(0, ts - T_SU)), yEnd - top0);
        // grid
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        g.beginPath();
        const step = t1 > 200 ? 20 : 10;
        for (let k = 0; k <= t1; k += step) {
          const xx = Math.round(X(k)) + 0.5;
          g.moveTo(xx, top0);
          g.lineTo(xx, yEnd);
        }
        g.stroke();
        g.restore();
        rows.forEach((name) => {
          const top = y + 6, bot = y + rh - 6;
          K.lbl(g, name, 10, y + rh / 2, { size: nar ? 11 : 12, bold: true, mono: true, color: name === 'DATA' ? t.digital : t.ink });
          if (name === 'CLK') {
            const ch = [];
            const half = T() / 2;
            for (let k = -1; k * half < t1 + half; k++) ch.push([k * half, k % 2 === 0 ? 1 : 0]);
            M.logicRow(g, X, TM, t1, ch, top, bot, t.accent);
            for (let k = 1; k * T() <= t1 && X(k * T()) < x1 - 10; k++) D.label(g, String(k), X(k * T()) + 3, top - 1, { size: 9, color: t.muted, baseline: 'top' });
          } else if (name === 'ADDR') {
            M.busSeg(g, X(TM) - 4, X(0), top, bot, M.hex(ADDR_OLD, 3) + 'h', t.muted, { open: false, size: 10 });
            M.busSeg(g, X(0), x1 + 4, top, bot, M.hex(ADDR_NEW, 3) + 'h', t.ink, { open: true });
          } else if (name === '~CS') {
            M.logicRow(g, X, TM, t1, [[TM, 0]], top, bot, t.ink);
            D.label(g, 'chip already selected', X(t1) - 4, top + 1, { align: 'right', size: 9.5, color: t.muted, baseline: 'top' });
          } else if (name === '~OE') {
            M.logicRow(g, X, TM, t1, [[TM, 1], [T_OEF, 0]], top, bot, t.ink);
          } else if (name === 'DATA') {
            drawDataRow(X, top, bot, t1);
          }
          y += rh;
        });
        // the individual bits
        for (let b = 7; b >= 0; b--) {
          const top = y + 3, bot = y + 12;
          K.lbl(g, 'D' + b, 22, y + 7.5, { size: 9.5, mono: true, color: t.muted });
          const zEnd = X(T_OEF + T_LZ), xEnd = X(tOn());
          M.zLine(g, X(TM), zEnd, top, bot, t.muted);
          if (xEnd > zEnd) M.hatch(g, zEnd, top, xEnd - zEnd, bot - top, t.warn, { step: 4 });
          const o = (OLD >> b) & 1, n = (NEW >> b) & 1;
          const ch = [[tOn(), tOn() < tBit(b) ? o : n]];
          if (tBit(b) > tOn() && o !== n) ch.push([tBit(b), n]);
          M.logicRow(g, (tt) => X(tt), tOn(), t1, ch, top, bot, o !== n ? t.digital : K.rgba(t.digital, 0.55), { lw: 1.5 });
          y += 15;
        }
        y += 6;
        // dimension arrows
        const R = EL.regKit;
        R.bracket(g, X(0), X(tAA), y + 14, 't_{AA} = ' + tAA + ' ns', { color: t.accent, size: nar ? 10 : 11 });
        R.bracket(g, X(T_OEF), X(tOn()), y + 34, 't_{OE} = ' + tOE + ' ns', { color: t.digital, size: nar ? 10 : 11 });
        y += 44;
        // time axis
        for (let k = 0; k <= t1; k += step * (nar && t1 > 120 ? 2 : 1)) {
          if (X(k) > x1 - 36) continue;
          D.label(g, String(k), X(k), y + 6, { align: 'center', size: 9.5, mono: true, color: t.muted });
        }
        D.label(g, 't (ns)', x1, y + 6, { align: 'right', size: 9.5, color: t.muted });
        y += 22;
        // the sample line
        const xs = X(ts);
        const v = verdict();
        const col = v === 'ok' ? t.good : v === 'setup' ? t.warn : t.bad;
        g.save();
        g.strokeStyle = col;
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(xs, top0 - 4);
        g.lineTo(xs, yEnd);
        g.stroke();
        g.fillStyle = col;
        g.beginPath();
        g.arc(xs, top0 - 4, mode === 'free' ? 6 : 4, 0, Math.PI * 2);
        g.fill();
        g.restore();
        // name the shaded window in front of the sample line
        D.label(g, 't_{su}', xs - 9, top0 - 5, { align: 'right', size: 9.5, bold: true, color: t.warn });
        geo.yTop = top0 - 14;
        geo.yBot = yEnd;
        // result panel
        drawResult(y + 4, W, nar, col, v);
      }

      function drawDataRow(X, top, bot, t1) {
        const t = ctx.theme();
        const zEnd = T_OEF + T_LZ;
        M.zLine(g, X(-10), X(zEnd), top, bot, t.muted);
        D.label(g, 'Z', X((zEnd - 10) / 2), top - 1, { align: 'center', size: 9.5, bold: true, color: t.muted, baseline: 'top' });
        // drivers turning on: unknown
        M.busSeg(g, X(zEnd), X(tOn()), top, bot, '', t.warn, { hatch: t.warn });
        // after that: the actual bus value, which changes whenever a differing bit changes
        const times = [tOn()];
        for (let b = 7; b >= 0; b--) if (((OLD ^ NEW) >> b) & 1 && tBit(b) > tOn()) times.push(tBit(b));
        times.sort((a, b) => a - b);
        const valAt = (tt) => {
          let v = 0;
          for (let b = 7; b >= 0; b--) v |= (tt < tBit(b) ? (OLD >> b) & 1 : (NEW >> b) & 1) << b;
          return v;
        };
        for (let i = 0; i < times.length; i++) {
          const a = times[i], b = i + 1 < times.length ? times[i + 1] : t1;
          const last = i === times.length - 1;
          const val = valAt(a + 1e-6);
          if (last) M.busSeg(g, X(a), X(b) + 4, top, bot, M.hex(val, 2) + 'h valid', t.good, { open: true, fill: K.rgba(t.good, 0.12) });
          else M.busSeg(g, X(a), X(b), top, bot, M.hex(val, 2), t.bad, { fill: K.rgba(t.bad, 0.08), size: 10 });
        }
      }

      function drawResult(y, W, nar, col, v) {
        const t = ctx.theme();
        const bits = sample();
        const ts = tS();
        K.panel(g, 8, y, W - 16, nar ? 112 : 76, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        D.label(g, 'Processor latches the bus at t = ' + fmtNs(ts) + ' ns', 18, y + 14, { size: nar ? 10.5 : 11.5, bold: true, color: t.ink });
        const bx = 18 + (nar ? 34 : 70), by = y + 44;
        D.label(g, 'read', bx - 18, by, { align: 'right', size: 10.5, bold: true, color: t.muted });
        D.label(g, 'stored', bx - 18, by + 24, { align: 'right', size: 10, color: t.muted });
        bits.forEach((bv, i) => {
          const x = bx + i * 26 + (i >= 4 ? 6 : 0);
          const want = (NEW >> (7 - i)) & 1;
          if (bv === 'Z') M.pad(g, x, by, null, null, { size: 22 });
          else if (bv === 'X') {
            K.pad(g, x, by, null, null, { size: 22 });
            D.label(g, '?', x, by + 0.5, { align: 'center', size: 13, bold: true, color: t.warn });
          } else {
            K.pad(g, x, by, null, bv, { size: 22 });
            if (bv !== want) {
              g.save();
              D.roundRect(g, x - 13, by - 13, 26, 26, 6);
              g.strokeStyle = t.bad;
              g.lineWidth = 2;
              g.stroke();
              g.restore();
            }
          }
          D.label(g, String(want), x, by + 24, { align: 'center', size: 10.5, mono: true, color: t.muted });
        });
        const txt = {
          ok: 'correct — margin ' + fmtNs(ts - T_SU - tValid()) + ' ns',
          setup: 'setup time violated — unreliable',
          early: 'too early — mix of old and new bits',
          unknown: 'too early — outputs not yet valid',
          float: 'too early — the bus is still floating (Z)',
        }[v];
        const rx = nar ? 18 : bx + 8 * 26 + 30;
        const ry = nar ? y + 92 : by;
        K.tag(g, txt, rx, ry, col, { size: nar ? 10.5 : 11.5 });
      }
      const fmtNs = (v) => (Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : v.toFixed(1));

      function narrate() {
        const v = verdict();
        const ts = tS();
        const head = 'The data is valid from max($t_{AA}$, ' + T_OEF + ' ns + $t_{OE}$) = max(' + tAA + ', ' + (T_OEF + tOE) + ') = **' + tValid() + ' ns**' + (tOn() > tAA ? ' — here the **output-enable path** is the slow one.' : '.');
        let tail;
        if (v === 'ok') tail = 'Sampling at ' + fmtNs(ts) + ' ns leaves ' + fmtNs(ts - T_SU - tValid()) + ' ns of margin after the 5 ns setup time: the processor reads ' + M.hex(NEW, 2) + 'h every time.';
        else if (v === 'setup') tail = 'The data is valid, but not for the full 5 ns setup time before the sample moment — the latch may take the old or the new level. Move later.';
        else if (v === 'early') {
          const s = sample().join('');
          tail = 'At ' + fmtNs(ts) + ' ns some bits still show the **old word**: the processor reads ' + s.slice(0, 4) + ' ' + s.slice(4) + ' = ' + M.hex(parseInt(s, 2), 2) + 'h instead of ' + M.hex(NEW, 2) + 'h.';
        } else if (v === 'unknown') tail = 'The output drivers are switching on but their levels are not yet valid.';
        else tail = 'Nobody drives the data bus yet ($\\overline{OE}$ is high or has only just fallen): the processor reads whatever the floating lines happen to hold.';
        let clk = '';
        if (mode === 'clock') {
          clk = ' Clock ' + f + ' MHz ⇒ $T$ = ' + fmtNs(T()) + ' ns; it needs at least **' + minWaits() + '** wait state' + (minWaits() === 1 ? '' : 's') + '.';
          if (minWaits() > MAXW) clk += ' That is more than the ' + MAXW + ' this control offers: a memory this slow calls for a slower clock.';
        }
        say(head + ' ' + tail + clk);
      }

      const loop = ctx.loop(() => {
        draw();
        narrate();
        const st = state();
        roV.set(fmtNs(st.tValid) + ' ns');
        roS.set(fmtNs(st.tSample) + ' ns');
        roM.set((st.margin >= 0 ? '+' : '') + fmtNs(st.margin) + ' ns');
        roR.set(st.sampledHex ? st.sampledHex + 'h' : st.sampled);
        ctx.emit(st);
      }, { autoplay: false });
      const roV = ctx.readout('Data valid at');
      const roS = ctx.readout('Sample at');
      const roM = ctx.readout('Margin', { color: 'var(--good)' });
      const roR = ctx.readout('Processor reads');
      const segMode = ctx.segmented({ label: 'Mode', options: [['free', 'Move the sample'], ['clock', 'Clocked processor']], value: mode, onChange: (v) => { mode = v; showCtl(); c.fit(); loop.redraw(); } });
      const gM = ctx.group('Memory chip');
      const slAA = ctx.slider({ label: 'Access time $t_{AA}$', min: 10, max: 120, step: 5, value: tAA, fmt: (v) => v + ' ns', group: gM, onInput: (v) => { tAA = v; loop.redraw(); } });
      const slOE = ctx.slider({ label: '$t_{OE}$', min: 5, max: 60, step: 5, value: tOE, fmt: (v) => v + ' ns', group: gM, onInput: (v) => { tOE = v; loop.redraw(); } });
      const gF = ctx.group('Sample moment');
      const slS = ctx.slider({ label: 'Latch data at', min: 0, max: 155, step: 1, value: tFree, fmt: (v) => v + ' ns', group: gF, onInput: (v) => { tFree = v; loop.redraw(); } });
      const gC = ctx.group('Processor clock');
      const segF = ctx.segmented({ label: 'Clock (MHz)', options: FREQS.map((v) => [v, String(v)]), value: f, group: gC, onChange: (v) => { f = Number(v); loop.redraw(); } });
      const segW = ctx.segmented({ label: 'Wait states', options: Array.from({ length: MAXW + 1 }, (_, v) => [v, String(v)]), value: waits, group: gC, onChange: (v) => { waits = Number(v); loop.redraw(); } });
      function showCtl() {
        K.show(gF, mode === 'free');
        K.show(gC, mode === 'clock');
      }
      showCtl();

      const tAt = (x) => Math.max(0, Math.min(155, Math.round(geo.TM + ((x - geo.x0) / (geo.x1 - geo.x0)) * (geo.t1 - geo.TM))));
      c.cv.addEventListener('pointerdown', (e) => {
        if (mode !== 'free' || !geo) return;
        const p = c.pos(e);
        if (p.x < geo.x0 - 10 || p.y < geo.yTop || p.y > geo.yBot) return;
        drag = true;
        try { c.cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        tFree = tAt(p.x);
        slS.set(tFree);
        loop.redraw();
      });
      c.cv.addEventListener('pointermove', (e) => {
        if (!geo) return;
        const p = c.pos(e);
        if (drag) {
          tFree = tAt(p.x);
          slS.set(tFree);
          loop.redraw();
        } else c.cv.style.cursor = mode === 'free' && p.x >= geo.x0 - 10 && p.y >= geo.yTop && p.y <= geo.yBot ? 'ew-resize' : '';
      });
      const end = () => (drag = false);
      c.cv.addEventListener('pointerup', end);
      c.cv.addEventListener('pointercancel', end);
      ctx.onSettings(() => loop.redraw());

      function state() {
        const bits = sample();
        const s = bits.join('');
        const known = !/[ZX]/.test(s);
        const v = verdict();
        return {
          mode, tAA, tOE, tOEfall: T_OEF, tSu: T_SU, tSample: tS(), tValid: tValid(), tOutputs: tOn(),
          margin: tS() - T_SU - tValid(), verdict: v, correct: v === 'ok',
          sampled: s, sampledHex: known ? M.hex(parseInt(s, 2), 2) : null, sampledValue: known ? parseInt(s, 2) : null,
          expectedHex: M.hex(NEW, 2), oldHex: M.hex(OLD, 2),
          f, T: T(), waits, cycles: 1 + waits, minWaits: minWaits(), slowPath: tOn() > tAA ? 'OE' : 'address',
        };
      }
      loop.redraw();
      return {
        state,
        set(p) {
          if (p.mode) {
            mode = p.mode === 'clock' ? 'clock' : 'free';
            segMode.set(mode);
            showCtl();
            c.fit();
          }
          if (p.tAA != null) {
            tAA = p.tAA;
            slAA.set(tAA);
          }
          if (p.tOE != null) {
            tOE = p.tOE;
            slOE.set(tOE);
          }
          if (p.tSample != null) {
            tFree = Math.max(0, Math.min(155, p.tSample));
            slS.set(tFree);
          }
          if (p.f != null && FREQS.includes(Number(p.f))) {
            f = Number(p.f);
            segF.set(f);
          }
          if (p.waits != null) {
            waits = Math.max(0, Math.min(MAXW, p.waits | 0));
            segW.set(waits);
          }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
