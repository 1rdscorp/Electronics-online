/* Data conversion — sim: r2r-ladder (animation)
 * A 4-bit current-steering R-2R ladder DAC with an op-amp current-to-voltage stage. Every node of the
 * ladder sees 2R to the left-over ladder and 2R down its own leg, so the current halves at each node.
 * The bit switches only steer each leg's current — to ground or to the op-amp's virtual-ground summing
 * bus — and the summed current through R_f sets V_out. The staircase of all 16 outputs sits below.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;
  const N = 4;
  const R = 10000;

  EL.sim('r2r-ladder', {
    title: 'Inside an R-2R ladder DAC',
    kind: 'animation',
    category: 'analog',
    subcategory: 'conversion',
    description: 'Watch the reference current halve at every node of an R-2R ladder, see the bit switches steer each share to ground or to the op-amp’s virtual ground, and read the output on the staircase of all 16 codes.',
    howto:
      '* Click a **switch** in the ladder (or a **bit box** below it) to flip that bit. A switch to the right sends its leg current to the op-amp’s summing bus; to the left, it goes to ground.\n' +
      '* Notice that the currents in the legs **never change** — the switches only decide where each one goes. Both switch positions sit at 0 V (ground or virtual ground), so the ladder always sees the same load.\n' +
      '* **Count up** steps through all 16 codes so you can watch the staircase being built.\n' +
      '* Try the **−10 V reference**: the currents reverse and the inverting op-amp gives a positive output.',
    defaults: { code: 10, vref: 10, count: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 640 : w < 700 ? 580 : 480) });
      const g = c.g;
      let code = K.clamp(Math.round(Number(params.code) || 0), 0, 15);
      let vref = Number(params.vref) < 0 ? -10 : 10;
      let count = !!params.count;
      let ph = 0;
      let tick = 0;
      let hits = [];
      let lastNote = '';

      const iref = () => vref / R;
      const legI = (k) => iref() / Math.pow(2, k + 1); // k = 0 is the MSB leg
      const bitsArr = () => K.bits(code, N);
      const iout = () => (iref() * code) / 16;
      const vout = () => -iout() * R;

      /* ------------------------------------------------------------ layout */
      // wide and medium: one row, op-amp to the right of the ladder; narrow (phones): the op-amp sits
      // in a second row under the ladder and the summing bus drops down to it.
      function layout() {
        const W = c.W;
        const mode = W < 560 ? 'narrow' : W < 700 ? 'medium' : 'wide';
        const narrow = mode === 'narrow';
        const yRail = narrow ? 52 : 62;
        const ySw = yRail + (narrow ? 92 : 98);
        const dx = narrow ? 11 : 13;
        const dy = 18;
        const yBus = ySw + dy + 38;
        if (narrow) {
          const xs = 22;
          const x0 = 84;
          const xT = W - 24;
          const sp = (xT - x0) / (N - 1 + 0.72);
          const xn = Array.from({ length: N }, (_, k) => x0 + k * sp);
          const ow = 60, oh = 58;
          const yIn = yBus + 64;
          const oy = yIn + oh / 4;
          const ox = 70;
          return { W, mode, narrow, xs, xn, xT, ox, ow, oh, oy, sp, yRail, ySw, dx, dy, yBus, yIn, xDrop: 34, xNode: 50, yF: yIn - 30, xFo: ox + ow + 14, xOut: ox + ow + 34, schH: oy + oh / 2 + 26 };
        }
        const ow = 70, oh = 66;
        const wide = mode === 'wide';
        let xs = wide ? 70 : 26;
        let sp, a;
        if (wide) {
          sp = Math.min(112, (W - xs - ow - 110) / 5.4);
          a = 0.85 * sp;
        } else {
          a = 72;
          sp = (W - xs - a - ow - 110) / 4.55;
        }
        const off = Math.max(0, (W - xs - (a + 4.55 * sp + ow + 110)) / 2);
        xs += off;
        const x0 = xs + a;
        const xn = Array.from({ length: N }, (_, k) => x0 + k * sp);
        const xT = xn[N - 1] + sp * 0.75;
        const ox = xT + sp * 0.8 + 10;
        const oy = yBus + oh / 4;
        return { W, mode, narrow, xs, xn, xT, ox, ow, oh, oy, sp, yRail, ySw, dx, dy, yBus, yIn: yBus, xNode: ox - 20, yF: oy - oh / 2 - 26, xFo: ox + ow + 14, xOut: ox + ow + 30, schH: oy + oh / 2 + 28 };
      }

      /* ------------------------------------------------------------ schematic */
      function drawLadder(T, L) {
        const bits = bitsArr();
        const dir = Math.sign(vref);
        const speed = 70; // px/s for the full reference current
        const fl = (pts, I, col) => {
          if (Math.abs(I) < 1e-12) return;
          D.flow(g, pts, ph * speed * Math.abs(I / iref()), { dir, spacing: 17, r: 3.1, color: col });
        };
        const wc = T.wire;
        const { xs, xn, xT, ox, ow, oh, oy, yRail, ySw, dx, dy, yBus, yIn, narrow, xNode, yF, xFo } = L;
        const fs = narrow ? 11 : 12;

        // for the multimeter: node k of the ladder sits at V_ref / 2^k; every leg ends at 0 V (ground or the
        // virtual ground), so leg k carries legI(k) and the rail resistor after node k the same
        const vNode = (k) => vref / Math.pow(2, k);
        // reference source
        const yb1 = yRail + 26, yb2 = yRail + 80;
        D.wire(g, [[xs, yb1], [xs, yRail], [xn[0], yRail]], { color: wc, v: vref });
        D.battery(g, xs, yb1, xs, yb2, { color: wc, flip: vref < 0, volts: Math.abs(vref), i: -iref() });
        D.ground(g, xs, yb2 + 8);
        D.wire(g, [[xs, yb2], [xs, yb2 + 1]], { color: wc });
        if (L.mode !== 'wide') {
          D.label(g, 'V_{ref}', xs + 19, yRail + 52, { size: 11.5, bold: true, color: T.accent });
          D.label(g, (vref > 0 ? '+' : '−') + '10 V', xs + 19, yRail + 68, { size: 10.5, mono: true, color: T.muted });
        } else {
          D.label(g, 'V_{ref}', xs - 22, yRail + 44, { align: 'right', size: 12.5, bold: true, color: T.accent });
          D.label(g, (vref > 0 ? '+' : '−') + '10 V', xs - 22, yRail + 61, { align: 'right', size: 11.5, mono: true, color: T.muted });
        }

        // rail resistors R between the nodes, then a plain wire to the 2R terminator
        for (let k = 0; k < N - 1; k++) {
          D.resistor(g, xn[k], yRail, xn[k + 1], yRail, { len: Math.min(46, L.sp * 0.6), color: T.analog, ohms: R, v: vNode(k) - vNode(k + 1), i: legI(k) });
          D.label(g, 'R', (xn[k] + xn[k + 1]) / 2, yRail - 17, { align: 'center', size: fs, bold: true, color: T.analog });
        }
        D.wire(g, [[xn[N - 1], yRail], [xT, yRail]], { color: wc, v: vNode(N - 1) });
        const legLen = Math.min(48, (ySw - yRail) * 0.55);
        D.resistor(g, xT, yRail, xT, ySw + dy, { len: legLen, color: T.analog, ohms: 2 * R, v: vNode(N - 1), i: legI(N - 1) });
        if (narrow) D.label(g, '2R', xT - 7, ySw + 6, { align: 'right', size: fs, bold: true, color: T.analog });
        else D.label(g, '2R', xT + 9, (yRail + ySw + dy) / 2 - 8, { size: fs, bold: true, color: T.analog });
        D.ground(g, xT, ySw + dy + 14);
        D.wire(g, [[xT, ySw + dy], [xT, ySw + dy + 6]], { color: wc });

        // the legs: 2R down to a switch that goes to ground (0) or to the summing bus (1)
        const showNodeV = L.sp >= 58;
        hits = [];
        for (let k = 0; k < N; k++) {
          const x = xn[k];
          D.dot(g, x, yRail, 3.4, wc);
          D.resistor(g, x, yRail, x, ySw, { len: legLen, color: T.analog, ohms: 2 * R, v: vNode(k), i: legI(k) });
          D.label(g, '2R', x + 9, (yRail + ySw) / 2 - 8, { size: fs, bold: true, color: T.analog });
          const sw = K.spdt(g, x, ySw, bits[k], { dx, dy, i: legI(k), vOpen: 0 });
          D.wire(g, [sw.c0, [sw.c0[0], sw.c0[1] + 6]], { color: wc });
          D.ground(g, sw.c0[0], sw.c0[1] + 14);
          D.wire(g, [sw.c1, [sw.c1[0], yBus]], { color: wc, v: 0 });
          D.dot(g, sw.c1[0], yBus, 3.2, wc);
          if (showNodeV) K.tag(g, K.num(vref / Math.pow(2, k), 3) + ' V', x, yRail - (narrow ? 30 : 34), { align: 'center', size: 10.5, mono: true, color: T.muted });
          D.label(g, 'b_{' + (N - 1 - k) + '}', x - dx - 5, ySw - 3, { align: 'right', size: fs, bold: true, color: bits[k] ? T.high : T.muted });
          if (L.mode === 'wide') {
            K.tag(g, ctx.fmt(Math.abs(legI(k)), 'A'), x + 9, (yRail + ySw) / 2 + 12, { size: 10.5, mono: true, color: bits[k] ? T.accent : T.muted, bold: !!bits[k] });
          }
          hits.push({ x: x - dx - 10, y: ySw - 12, w: 2 * dx + 20, h: dy + 26, k });
        }

        // summing bus and the op-amp
        const pins = D.opamp(g, ox, oy, { w: ow, h: oh, vcc: narrow ? null : 15, supplies: true });
        if (narrow) {
          D.wire(g, [[xn[N - 1] + dx, yBus], [L.xDrop, yBus], [L.xDrop, yIn], [ox, yIn]], { color: wc, v: 0 });
        } else {
          D.wire(g, [[xn[0] + dx, yBus], [ox, yBus]], { color: wc, v: 0 });
        }
        D.dot(g, xNode, yIn, 3.4, wc);
        D.wire(g, [pins.inP, [ox - 12, pins.inP[1]], [ox - 12, pins.inP[1] + 6]], { color: wc });
        D.ground(g, ox - 12, pins.inP[1] + 14);
        D.wire(g, [[xNode, yIn], [xNode, yF], [xFo, yF], [xFo, oy]], { color: wc });
        D.resistor(g, xNode + 4, yF, xFo - 4, yF, { len: Math.min(44, (xFo - xNode) * 0.5), color: T.analog, ohms: R, v: -vout(), i: iout() });
        if (narrow) D.label(g, 'R_f = R', xFo + 8, yF, { size: fs, bold: true, color: T.analog });
        else D.label(g, 'R_f = R', (xNode + xFo) / 2, yF - 16, { align: 'center', size: fs, bold: true, color: T.analog });
        D.wire(g, [pins.out, [L.xOut, oy]], { color: wc, v: vout() });
        D.dot(g, xFo, oy, 3.4, wc);
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = wc;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(L.xOut, oy, 4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, 'V_{out}', L.xOut + 8, oy - 11, { size: fs + 0.5, bold: true, color: T.accent });
        D.label(g, K.v(vout(), 3), L.xOut + 8, oy + 7, { size: fs, mono: true, bold: true, color: T.accent });
        if (narrow) {
          K.tag(g, 'I_{out} = ' + ctx.fmt(Math.abs(iout()), 'A'), L.W - 8, oy + oh / 2 - 6, { align: 'right', size: 11, mono: true, bold: true, color: T.accent });
        } else {
          K.tag(g, 'I_{out} = ' + ctx.fmt(Math.abs(iout()), 'A'), xNode - 8, yBus + 16, { align: 'right', size: 11, mono: true, bold: true, color: T.accent });
          K.tag(g, 'virtual ground (0 V)', xNode - 8, yBus + 33, { align: 'right', size: 10, color: T.muted });
        }

        // moving charges: conventional current leaves +V_ref and splits at every node
        fl([[xs, yb1 - 2], [xs, yRail], [xn[0], yRail]], iref());
        for (let k = 0; k < N - 1; k++) fl([[xn[k], yRail], [xn[k + 1], yRail]], legI(k));
        fl([[xn[N - 1], yRail], [xT, yRail], [xT, ySw + dy + 6]], legI(N - 1), T.muted);
        let acc = 0;
        for (let k = 0; k < N; k++) {
          const x = xn[k];
          const on = bits[k];
          const end = on ? [[x + dx, ySw + dy], [x + dx, yBus]] : [[x - dx, ySw + dy], [x - dx, ySw + dy + 6]];
          fl([[x, yRail], [x, ySw]].concat(end), legI(k), on ? T.analog : T.muted);
        }
        if (narrow) {
          // the bus runs right-to-left towards the drop at its left end
          for (let k = N - 1; k >= 0; k--) {
            if (bits[k]) acc += legI(k);
            const xEnd = k > 0 ? xn[k - 1] + dx : L.xDrop;
            fl([[xn[k] + dx, yBus], [xEnd, yBus]], acc, T.analog);
          }
          fl([[L.xDrop, yBus], [L.xDrop, yIn], [xNode, yIn]], iout(), T.analog);
        } else {
          for (let k = 0; k < N; k++) {
            if (bits[k]) acc += legI(k);
            const xEnd = k < N - 1 ? xn[k + 1] + dx : xNode;
            fl([[xn[k] + dx, yBus], [xEnd, yBus]], acc, T.analog);
          }
        }
        fl([[xNode, yIn], [xNode, yF], [xFo, yF], [xFo, oy], [pins.out[0] + 2, oy]], iout(), T.analog);
      }

      /* ------------------------------------------------------------ bits and staircase */
      function drawBottom(T, L) {
        const top = L.schH + 4;
        const H = c.H;
        const W = L.W;
        const bits = bitsArr();
        const wide = L.mode === 'wide';
        const bp = wide ? { x: 8, y: top, w: 270, h: H - top - 8 } : { x: 6, y: top, w: W - 12, h: 96 };
        const pp = wide ? { x: 288, y: top, w: W - 296, h: H - top - 8 } : { x: 6, y: top + 104, w: W - 12, h: H - top - 112 };
        // bit register
        K.panel(g, bp.x, bp.y, bp.w, bp.h, { title: 'INPUT CODE (click a bit)' });
        const bw = L.narrow ? 32 : 34;
        const bx = bp.x + 14, by = bp.y + 40;
        const rects = K.bitRow(g, bx, by, bits, { w: bw, h: 32, gap: 8, weights: ['I/2', 'I/4', 'I/8', 'I/16'] });
        rects.forEach((r) => hits.push(r));
        const rx = bx + 4 * (bw + 8) + 6;
        D.label(g, '= ' + code, rx, by + 16, { size: 18, bold: true, mono: true, color: T.ink });
        const info = ['I_{ref} = V_{ref}/R = ' + ctx.fmt(Math.abs(iref()), 'A'), 'I_{out} = I_{ref} × ' + code + '/16', '1 LSB = ' + ctx.fmt(Math.abs(iref()) / 16, 'A') + ' → ' + K.v(Math.abs(vref) / 16, 4)];
        if (wide) info.forEach((s, i) => D.label(g, s, bx, by + 66 + i * 18, { size: 11.5, mono: true, color: T.muted }));
        else if (!L.narrow) info.forEach((s, i) => D.label(g, s, rx + 64, by + 2 + i * 17, { size: 11, mono: true, color: T.muted }));

        // staircase: the output for every code, this code highlighted
        K.panel(g, pp.x, pp.y, pp.w, pp.h, { title: 'OUTPUT FOR EVERY CODE, V_{out} in volts' });
        const r = { x: pp.x + 44, y: pp.y + 30, w: pp.w - 56, h: pp.h - 56 };
        const lo = vref > 0 ? -10 : 0, hi = vref > 0 ? 0 : 10;
        const ax = D.axes(g, r, { x: [-0.5, 15.5], y: [lo, hi], ticksX: 4, ticksY: 4, tickLabels: false, grid: true, crossX: -0.5 });
        for (let j = 0; j <= 4; j++) {
          const v = lo + (j * (hi - lo)) / 4;
          D.label(g, K.num(v, 3), r.x - 5, ax.Y(v), { align: 'right', size: 10, mono: true, color: T.muted });
        }
        const bwid = r.w / 16;
        for (let k = 0; k < 16; k++) {
          const v = (-vref * k) / 16;
          const x = ax.X(k);
          const y0 = ax.Y(0), y1 = ax.Y(v);
          g.save();
          g.fillStyle = k === code ? T.accent : K.alpha(T.accent, T.dark ? 0.22 : 0.16);
          g.fillRect(x - bwid * 0.38, Math.min(y0, y1), bwid * 0.76, Math.abs(y1 - y0) || 1);
          g.restore();
          if (k % (bwid < 22 ? 3 : 1) === 0 || k === 15) D.label(g, String(k), x, r.y + r.h + 10, { align: 'center', size: 9.5, mono: true, color: k === code ? T.accent : T.muted });
        }
        g.save();
        g.strokeStyle = K.alpha(T.ink, 0.45);
        g.lineWidth = 1.3;
        g.beginPath();
        for (let k = 0; k < 16; k++) {
          const y = ax.Y((-vref * k) / 16);
          const xa = ax.X(k - 0.5), xb = ax.X(k + 0.5);
          if (k === 0) g.moveTo(xa, y);
          else g.lineTo(xa, y);
          g.lineTo(xb, y);
        }
        g.stroke();
        g.restore();
        D.label(g, 'code', r.x + r.w, r.y + r.h + 22, { align: 'right', size: 10.5, color: T.muted });
        const yv = ax.Y(vout());
        K.tag(g, K.v(vout(), 3), ax.X(code) + (code > 9 ? -bwid * 0.5 - 4 : bwid * 0.5 + 4), yv + (vref > 0 ? -10 : 10) * (code === 0 ? -1 : 1), { align: code > 9 ? 'right' : 'left', size: 11, mono: true, bold: true, color: T.accent });
      }

      function narrate() {
        const bits = bitsArr();
        const on = bits.map((b, k) => (b ? k : -1)).filter((k) => k >= 0);
        let s;
        if (!on.length) s = '**Code 0000.** Every switch points to ground, so all the leg currents go to ground and none reaches the op-amp. $I_{out}$ = 0 and $V_{out}$ = 0 V — yet the ladder still draws its full ' + ctx.fmt(Math.abs(iref()), 'A') + ' from the reference.';
        else {
          const parts = on.map((k) => ctx.fmt(Math.abs(legI(k)), 'A'));
          s = '**Code ' + K.bin(code, N) + ' = ' + code + '.** ' + (on.length === 1 ? 'One leg (' + parts[0] + ') is' : on.length + ' legs (' + parts.join(' + ') + ') are') + ' steered to the summing bus: $I_{out}$ = ' + ctx.fmt(Math.abs(iout()), 'A') + '. No current enters the op-amp, so all of it flows through $R_f$, and $V_{out} = -I_{out}R_f$ = **' + K.v(vout(), 3) + '**.';
          if (code === 15) s += ' That is full scale: one step (1 LSB = ' + K.v(Math.abs(vref) / 16, 3) + ') short of the reference.';
          else if (vref > 0) s += ' The output is negative because the op-amp inverts; switch the reference to −10 V for a positive output.';
        }
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawLadder(T, L);
        drawBottom(T, L);
        roCode.set(K.bin(code, N) + ' = ' + code);
        roI.set(ctx.fmt(Math.abs(iout()), 'A'));
        roV.set(K.v(vout(), 3));
        roL.set(K.v(Math.abs(vref) / 16, 4));
        narrate();
      }

      const loop = ctx.loop((dt) => {
        ph += dt;
        if (count && dt > 0) {
          tick += dt;
          if (tick >= 0.9) {
            tick = 0;
            code = (code + 1) % 16;
            ctx.emit(state());
          }
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { ph = 0; tick = 0; } });
      const tCount = ctx.toggle({ label: 'Count up automatically', value: count, onChange: (v) => { count = v; tick = 0; if (v && !loop.running) loop.play(); changed(); } });
      const segRef = ctx.segmented({ label: 'Reference', options: [[10, '+10 V'], [-10, '−10 V']], value: vref, onChange: (v) => { vref = Number(v); changed(); } });
      ctx.button('All 0', () => { code = 0; changed(); });
      ctx.button('All 1', () => { code = 15; changed(); });
      const roCode = ctx.readout('Code');
      const roI = ctx.readout('$I_{out}$', { color: 'var(--c-analog)' });
      const roV = ctx.readout('$V_{out}$', { color: 'var(--c-accent)' });
      const roL = ctx.readout('Step (1 LSB)');

      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const h = hits.find((r) => K.hit(p, r, 2));
        if (!h) return;
        code ^= 1 << (N - 1 - h.k);
        count = false;
        tCount.input.checked = false;
        changed();
      });
      c.cv.style.cursor = 'pointer';

      function state() {
        return { code, bits: K.bin(code, N), n: N, vref, R, Rf: R, iref: iref(), iout: iout(), vout: vout(), lsb: Math.abs(vref) / 16, count };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.bits != null) code = parseInt(String(p.bits), 2) & 15;
          if (p.code != null) code = K.clamp(Math.round(Number(p.code)), 0, 15);
          if (p.vref != null) { vref = Number(p.vref) < 0 ? -10 : 10; segRef.set(vref); }
          if (p.count != null) { count = !!p.count; tCount.input.checked = count; }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
