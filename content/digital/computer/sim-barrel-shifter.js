/* Digital → Computer design: barrel-shifter — an 8-bit shifter built from three columns of 2-to-1
 * multiplexers. Stage k shifts by 2^k places when select bit s_k is 1, so any amount 0–7 takes three
 * multiplexer delays. Logical, arithmetic and rotate modes differ only in what enters at the edge.
 * Uses EL.rtlKit, EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = EL.rtlKit;

  EL.sim('barrel-shifter', {
    title: 'A barrel shifter: shift by any amount in one go',
    kind: 'animation',
    category: 'digital',
    subcategory: 'computer',
    description: 'Three columns of 2-to-1 multiplexers shift a byte by 1, 2 and 4 places; the three bits of the shift amount switch the columns on. Watch the bits flow down stage by stage for logical, arithmetic and rotate shifts.',
    howto:
      '* The shift amount is a 3-bit number $s_2s_1s_0$. The top stage shifts by 1 place if $s_0 = 1$, the middle one by 2 places if $s_1 = 1$, the bottom one by 4 places if $s_2 = 1$: stage $k$ shifts by $2^k$ places when $s_k = 1$. Shifting by 5 = 101₂ is a shift by 4 plus a shift by 1.\n' +
      '* Every multiplexer chooses between the bit straight above it (stage off) and the bit $2^k$ places away (stage on). Lit wires show the choices.\n' +
      '* At the edge, a **logical** shift brings in 0s, an **arithmetic** right shift copies the sign bit, a **rotate** brings in the bits that fell out at the other end.\n' +
      '* Click the input bits to change them.',
    defaults: { x: 0xb5, amt: 3, mode: 'lsl' },
    create(root, params, ctx) {
      let x = X.u8(params.x), amt = Number(params.amt) & 7;
      let mode = X.BMODES.some((m) => m.id === params.mode) ? params.mode : 'lsl';
      let wave = EL.settings.get('motion') === 'reduced' ? 9 : 0; // how far the front has traveled (stages)
      let rects = [];
      const say = K.narrator(ctx);
      const reduced = () => EL.settings.get('motion') === 'reduced';

      function geo(W) {
        const nar = W < 640;
        const G = { nar };
        G.lw = nar ? 46 : 112;
        G.infoW = nar ? 0 : Math.min(300, W * 0.3);
        const avail = W - G.lw - G.infoW - (nar ? 10 : 40);
        G.cw = Math.min(64, avail / 8);
        G.x0 = G.lw + (avail - G.cw * 8) / 2 + 4;
        G.cellH = nar ? 26 : 30;
        G.stageH = nar ? 74 : 84;
        G.top = 30;
        G.H = G.top + 4 * G.cellH + 3 * G.stageH + 34;
        return G;
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        const B = X.barrel(x, amt, mode);
        const left = mode === 'lsl' || mode === 'rol';
        const colC = (i) => G.x0 + (7 - i) * G.cw + G.cw / 2;
        const rowTop = (k) => G.top + k * (G.cellH + G.stageH);
        rects = [];
        // ---------- cell rows
        for (let k = 0; k <= 3; k++) {
          const y = rowTop(k);
          const shown = k === 0 || wave >= k;
          const lbl = k === 0 ? (G.nar ? 'in' : 'input') : k === 3 ? (G.nar ? 'out' : 'output') : G.nar ? '' : 'after ' + k;
          D.label(g, lbl, G.lw - 6, y + G.cellH / 2, { align: 'right', size: G.nar ? 11 : 12, bold: k === 0 || k === 3, color: k === 3 ? t.accent : t.ink });
          for (let i = 0; i < 8; i++) {
            const v = (B.stages[k] >> i) & 1;
            const cx = colC(i), w = G.cw - (G.nar ? 6 : 10);
            const r = { x: cx - w / 2, y, w, h: G.cellH };
            g.save();
            D.roundRect(g, r.x, r.y, r.w, r.h, 5);
            g.fillStyle = shown && v ? K.rgba(k === 3 ? t.accent : t.high, t.dark ? 0.26 : 0.14) : t.bg;
            g.fill();
            g.strokeStyle = shown ? (v ? (k === 3 ? t.accent : t.high) : t.line) : K.rgba(t.line, 0.5);
            g.lineWidth = 1.3;
            g.stroke();
            g.restore();
            D.label(g, shown ? String(v) : '·', cx, y + G.cellH / 2 + 0.5, { align: 'center', size: Math.min(15, G.cellH * 0.56), bold: true, mono: true, color: shown && v ? (k === 3 ? t.accent : t.high) : t.muted });
            if (k === 0) {
              rects.push({ i, r });
              D.label(g, String(i), cx, y - 9, { align: 'center', size: 9.5, mono: true, color: t.muted });
            }
          }
        }
        // ---------- multiplexer stages
        for (let k = 0; k < 3; k++) {
          const d = 1 << k;
          const on = (amt >> k) & 1;
          const yIn = rowTop(k) + G.cellH;
          const yM = yIn + G.stageH * 0.56;
          const mh = G.nar ? 14 : 17, mw = Math.min(G.cw * 0.62, 30);
          const yOut = rowTop(k + 1);
          const passed = wave >= k + 0.5;
          const flowCol = t.digital;
          // stage label
          const sl = G.nar ? 's' + X.sub(k) + '=' + on : 'shift ' + d + '  s' + X.sub(k) + ' = ' + on;
          D.label(g, sl, G.lw - 6, yM + mh / 2, { align: 'right', size: G.nar ? 10.5 : 11.5, bold: !!on, mono: true, color: on ? t.accent : t.muted });
          for (let i = 0; i < 8; i++) {
            const cx = colC(i);
            const src = X.barrelSrc(i, d, mode, B.stages[k]);
            const shiftSideRight = left; // shifted input comes from the right for left shifts
            const in0 = [cx + (shiftSideRight ? -mw * 0.25 : mw * 0.25), yM];
            const in1 = [cx + (shiftSideRight ? mw * 0.25 : -mw * 0.25), yM];
            // straight wire
            X.wire(g, [[cx + (shiftSideRight ? -mw * 0.25 : mw * 0.25), yIn], in0], { col: !on ? (passed ? flowCol : t.ink) : K.rgba(t.muted, 0.35), w: !on ? 2.2 : 1.1 });
            // shifted wire or fill stub
            if (src.fill || src.wrap) {
              const sx = in1[0] + (left ? 1 : -1) * G.cw * 0.42, sy = yM - G.stageH * 0.3;
              X.wire(g, [[sx, sy], in1], { col: on ? (passed ? t.warn : t.ink) : K.rgba(t.muted, 0.35), w: on ? 2.2 : 1.1, dash: src.wrap ? null : [3, 2] });
              const txt = src.wrap ? 'b' + X.sub(src.j) : src.sign ? 's' : '0';
              D.label(g, txt, sx, sy - 7, { align: 'center', size: G.nar ? 9 : 10, bold: true, mono: true, color: on ? t.warn : t.muted });
            } else {
              const jc = colC(src.j);
              const from = [jc + (shiftSideRight ? -mw * 0.25 : mw * 0.25) + (left ? -3 : 3), yIn];
              X.wire(g, [from, [from[0], yIn + 6], in1], { col: on ? (passed ? flowCol : t.ink) : K.rgba(t.muted, 0.3), w: on ? 2.2 : 1.0 });
            }
            const m = X.mux(g, cx - mw / 2, yM, mw, mh, { dir: 'down', n: 2, slope: 0.2, sel: null, col: on ? t.accent : t.ink });
            void m;
            X.wire(g, [[cx, yM + mh], [cx, yOut]], { col: passed ? flowCol : t.ink, w: 1.8, arrow: true, head: 6 });
          }
          // select line across the stage
          X.wire(g, [[G.x0 - 4, yM + mh / 2], [G.x0 + 8 * G.cw + 4, yM + mh / 2]], { col: on ? K.rgba(t.accent, 0.5) : K.rgba(t.muted, 0.25), w: 1, dash: [2, 3] });
        }
        // front
        if (wave < 3.5) {
          const k = Math.min(2, Math.floor(wave));
          const y = rowTop(k) + G.cellH + (wave - k) * G.stageH;
          X.wire(g, [[G.x0 - 6, y], [G.x0 + 8 * G.cw + 6, y]], { col: K.rgba(t.accent, 0.6), w: 2, dash: [6, 4] });
        }
        // ---------- info panel (wide) / readouts
        const md0 = X.BMODES.find((m) => m.id === mode);
        const ref = X.shiftRef(x, amt, mode);
        if (!G.nar) {
          const ix = c.W - G.infoW - 6, iy = G.top;
          K.panel(g, ix, iy - 6, G.infoW, 196, { r: 8, fill: K.rgba(t.panel, 0.7) });
          const L = (txt, k, o = {}) => D.label(g, txt, ix + 12, iy + 12 + k * 21, Object.assign({ size: 12, color: t.ink }, o));
          L(md0.name + ' by ' + amt, 0, { bold: true, size: 13 });
          L('amount = ' + amt + ' = ' + X.bin(amt, 3) + '₂', 1, { mono: true });
          L('stages on: ' + ([1, 2, 4].filter((d, k) => (amt >> k) & 1).join(' + ') || 'none'), 2, { mono: true });
          L('in  = ' + X.bin8(x) + ' = ' + x + (mode === 'asr' ? ' (' + X.s8(x) + ')' : ''), 3, { mono: true });
          L('out = ' + X.bin8(B.out) + ' = ' + B.out + (mode === 'asr' ? ' (' + X.s8(B.out) + ')' : ''), 4, { mono: true, bold: true, color: t.accent });
          L('delay: 3 multiplexers', 6, { color: t.good, bold: true });
          L('shift register: ' + amt + ' clock' + (amt === 1 ? '' : 's'), 7, { color: t.muted });
        }
        roOut.set(X.bin8(B.out) + ' = ' + B.out + (mode === 'asr' ? ' (signed ' + X.s8(B.out) + ')' : ''));
        let md = '**' + md0.name.replace(/^./, (s) => s.toUpperCase()) + ' by ' + amt + '** = ' + ([1, 2, 4].filter((d, k) => (amt >> k) & 1).join(' + ') || '0') + '. ';
        if (!amt) md += 'With amount 0 all three stages pass their bits straight down, so the output equals the input.';
        else if (mode === 'lsl') md += 'Each place to the left doubles an unsigned number; bits pushed out of bit 7 are lost and 0s enter at bit 0. ' + x + ' × $2^{' + amt + '}$ mod 256 = ' + ref + '.';
        else if (mode === 'lsr') md += '0s enter at bit 7, so this divides an **unsigned** number by $2^{' + amt + '}$, rounding down: ' + x + ' → ' + ref + '.';
        else if (mode === 'asr') md += 'The sign bit is copied into bit 7, so a **signed** number keeps its sign and is divided by $2^{' + amt + '}$, rounding toward −∞: ' + X.s8(x) + ' → ' + X.s8(ref) + '.';
        else md += 'Nothing is lost: the bits leaving one end come back in at the other (labels like b₆ show where a wrapped bit comes from). Rotating by 8 would give the input back.';
        say(md);
      }

      const loop = ctx.loop((dt) => {
        if (wave < 3.6) wave = Math.min(9, wave + dt * 1.6);
        draw();
        if (wave >= 3.6) loop.pause();
      });

      const gIn = ctx.group('Input');
      const slX = ctx.slider({ label: 'Input byte', min: 0, max: 255, step: 1, value: x, group: gIn, fmt: (v) => X.bin8(v) + ' = ' + v, onInput: (v) => { x = v; restart(); } });
      ctx.button('Random byte', () => { x = Math.floor(Math.random() * 256); slX.set(x); restart(); }, '', null, gIn);
      const gS = ctx.group('Shift');
      const segM = ctx.segmented({ label: 'Mode', options: X.BMODES.map((m) => [m.id, m.short]), value: mode, group: gS, onChange: (v) => { mode = v; restart(); } });
      const segA = ctx.segmented({ label: 'Amount $s_2s_1s_0$', options: [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n, String(n)]), value: amt, group: gS, onChange: (v) => { amt = Number(v); restart(); } });
      const roOut = ctx.readout('Output');

      function restart() {
        wave = reduced() ? 9 : 0;
        if (reduced()) loop.redraw();
        else if (!loop.running) loop.play();
        ctx.emit(api.state());
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = rects.find((q) => p.x >= q.r.x - 3 && p.x <= q.r.x + q.r.w + 3 && p.y >= q.r.y - 4 && p.y <= q.r.y + q.r.h + 4);
        if (!hit) return;
        x ^= 1 << hit.i;
        slX.set(x);
        restart();
      });

      const api = {
        state() {
          const B = X.barrel(x, amt, mode);
          return { x, amt, mode, out: B.out, s1: B.stages[1], s2: B.stages[2], outSigned: X.s8(B.out), stagesOn: [amt & 1, (amt >> 1) & 1, (amt >> 2) & 1] };
        },
        set(p) {
          if (p.x != null) x = X.u8(Number(p.x));
          if (p.amt != null) amt = Number(p.amt) & 7;
          if (p.mode && X.BMODES.some((m) => m.id === p.mode)) mode = p.mode;
          slX.set(x);
          segM.set(mode);
          segA.set(amt);
          wave = 9;
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      return api;
    },
  });
})();
