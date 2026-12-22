/* Digital → Computer design: alu-explorer — the 8-bit ALU of this course, opened up.
 * Block diagram (function-select decoder, B-input logic, adder, logic unit, output multiplexer, flags)
 * with the active path lit, beside a bit-by-bit view of the operands, the adder's carries and the result.
 * Uses EL.rtlKit, EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = EL.rtlKit;

  const DW = 420, DH = 372; // block-diagram design box

  EL.sim('alu-explorer', {
    title: 'Inside an 8-bit ALU',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'computer',
    description: 'Set A, B and the 4-bit function select and watch which path through the ALU is used: B-input logic and adder, or logic unit. The bit view shows the carries; the result is read as unsigned and signed, with the flags Z, N, C and V.',
    howto:
      '* **FN** is the function select. Its top bit chooses the adder (0) or the logic unit (1). For the adder, the other three bits are **E** (pass B), **I** (invert) and the carry in $C_{in}$: the B-input logic makes $Y_i = (B_i \\cdot E) \\oplus I$ and the adder computes $A + Y + C_{in}$.\n' +
      '* Drag the sliders or click the bits of A and B in the bit view.\n' +
      '* **C** is the carry out of bit 7 ($c_8$). **V** (signed overflow) is $c_8 \\oplus c_7$: the carry into the sign bit differs from the carry out of it. Logic operations clear C and V.\n' +
      '* The buttons under *Try* load cases where C and V disagree.',
    defaults: { a: 100, b: 50, fn: 4 },
    create(root, params, ctx) {
      let a = X.u8(params.a), b = X.u8(params.b), fn = Number(params.fn) & 15;
      let rects = [];
      const say = K.narrator(ctx);

      function geo(W) {
        const nar = W < 760;
        const G = { nar };
        if (nar) {
          G.dg = { x: 4, y: 6, w: W - 8, h: Math.min((W - 8) * (DH / DW), 420) };
          G.tb = { x: 4, y: G.dg.y + G.dg.h + 14, w: W - 8 };
        } else {
          const dw = Math.min(W * 0.48, 500);
          G.dg = { x: 4, y: 8, w: dw, h: dw * (DH / DW) };
          G.tb = { x: dw + 26, y: 14, w: W - dw - 34 };
        }
        G.rowH = nar ? 28 : 30;
        G.lw = nar ? 30 : 74;
        G.tbH = G.rowH * 7 + 26 + 64 + 12;
        G.H = nar ? G.tb.y + G.tbH + 6 : Math.max(G.dg.y + G.dg.h + 10, G.tb.y + G.tbH + 6);
        return G;
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        const r = X.alu(fn, a, b);
        const op = r.op;
        const arith = r.group === 'arith';
        const F = K.fit(G.dg.w, G.dg.h, DW, DH);
        const P = (x, y) => [G.dg.x + F.X(x), G.dg.y + F.Y(y)];
        const s = F.s;
        const fs = (v) => v * Math.max(0.82, Math.min(1.1, s));
        const live = t.accent, dim = K.rgba(t.muted, 0.55);
        const tag = (x, y, v, on) => X.token(g, x, y, String(v), on ? t.digital : t.muted, { size: fs(10.5), glow: on ? 6 : 0 });
        const box = (x0, y0, w0, h0, title, sub, on) => {
          const p = P(x0, y0);
          g.save();
          if (!on) g.globalAlpha = 0.5;
          K.panel(g, p[0], p[1], w0 * s, h0 * s, { r: 7, fill: on ? K.rgba(t.accent, t.dark ? 0.13 : 0.06) : t.panel, stroke: on ? live : t.ink, lw: on ? 2 : 1.4 });
          D.label(g, title, p[0] + (w0 * s) / 2, p[1] + h0 * s * (sub ? 0.36 : 0.5), { align: 'center', size: fs(12), bold: true, color: t.ink });
          if (sub) D.label(g, sub, p[0] + (w0 * s) / 2, p[1] + h0 * s * 0.72, { align: 'center', size: fs(10.5), mono: true, color: on ? t.accent : t.muted });
          g.restore();
        };
        const wire = (pts, on, o = {}) => X.wire(g, pts.map((q) => P(q[0], q[1])), { col: on ? (o.col || live) : dim, w: on ? (o.w || 2.6) : 1.5, arrow: o.arrow, head: 7 });

        // ---------- function select and decoder
        const fb = X.fnBits(fn);
        box(20, 6, 380, 40, '', '', true);
        D.label(g, 'FN = ' + fb, ...P(32, 26), { size: fs(14), bold: true, mono: true, color: t.ink });
        const dec = arith ? 'adder:  E = ' + op.E + '   I = ' + op.I + '   Cin = ' + op.C : 'logic unit:  op = ' + fb.slice(1) + ' (' + op.mn + ')';
        D.label(g, dec, ...P(392, 26), { align: 'right', size: fs(11.5), bold: true, mono: true, color: t.accent });

        // ---------- inputs
        const AX = 120, BX = 330;
        D.label(g, 'A', ...P(AX - 14, 62), { size: fs(13), bold: true, color: t.ink });
        D.label(g, 'B', ...P(BX - 14, 62), { size: fs(13), bold: true, color: t.ink });
        tag(...P(AX + 28, 62), a, true);
        tag(...P(BX + 28, 62), b, true);
        // A → adder and logic unit; B → B logic and logic unit
        wire([[AX, 54], [AX, 150]], true, { arrow: true, col: t.digital });
        wire([[AX, 96], [250, 96], [250, 150]], arith, { arrow: true, col: t.digital });
        D.dot(g, ...P(AX, 96), 3.5, arith ? t.digital : t.muted);
        wire([[BX, 54], [BX, 80]], arith, { arrow: true, col: t.digital });
        wire([[BX, 66], [392, 66], [392, 136], [180, 136], [180, 150]], !arith, { arrow: true, col: t.digital });
        D.dot(g, ...P(BX, 66), 3.5, t.digital);

        // ---------- B-input logic
        box(282, 80, 96, 46, 'B logic', 'Y=(B·E)⊕I', arith);
        wire([[330, 126], [330, 150]], arith, { arrow: true });
        if (arith) tag(...P(354, 140), r.y, true);

        // ---------- logic unit (left) and adder (right)
        box(30, 150, 172, 52, 'Logic unit', arith ? 'AND OR XOR NOT…' : op.rtl, !arith);
        box(222, 150, 158, 52, 'Adder', arith ? 'A + Y + Cin' : '', arith);
        // carry in
        wire([[414, 176], [380, 176]], arith, { arrow: true });
        D.label(g, 'Cin=' + (arith ? r.cin : 0), ...P(416, 190), { align: 'right', size: fs(10), bold: true, mono: true, color: arith ? t.accent : t.muted });

        // ---------- output multiplexer
        const m0 = P(140, 236), mw = 140 * s, mh = 38 * s;
        wire([[116, 202], [116, 222], [175, 222], [175, 236]], !arith, { arrow: true });
        wire([[308, 202], [308, 222], [245, 222], [245, 236]], arith, { arrow: true });
        const mx = X.mux(g, m0[0], m0[1], mw, mh, { dir: 'down', n: 2, sel: arith ? 1 : 0, label: 'MUX', labelSize: fs(10.5), labelDy: -3, slope: 0.18 });
        D.label(g, '1', mx.ins[0][0], mx.ins[0][1] + 10 * s, { align: 'center', size: fs(9), color: !arith ? t.accent : t.muted });
        D.label(g, '0', mx.ins[1][0], mx.ins[1][1] + 10 * s, { align: 'center', size: fs(9), color: arith ? t.accent : t.muted });
        // select from FN bit 3
        wire([[300, 255], [268, 255]], true, { arrow: true, w: 1.8 });
        D.label(g, 'f₃=' + fb[0], ...P(302, 255), { size: fs(10), bold: true, mono: true, color: t.accent });
        if (!arith) tag(...P(82, 222), r.f, true);
        else tag(...P(352, 222), r.f, true);

        // ---------- output F and flags
        wire([[210, 274], [210, 318]], true, { arrow: true, col: t.digital });
        D.label(g, 'F', ...P(196, 304), { align: 'right', size: fs(13), bold: true, color: t.ink });
        tag(...P(240, 304), r.f, true);
        // flags
        const fx = 30, fy = 326;
        const flags = [['Z', r.z, 'F = 0'], ['N', r.n, 'bit 7'], ['C', r.c, 'c₈'], ['V', r.v, 'c₈ ⊕ c₇']];
        flags.forEach(([nm, v, why], k) => {
          const p = P(fx + k * 96, fy);
          const col = v ? (nm === 'V' ? t.bad : t.high) : t.muted;
          K.panel(g, p[0], p[1], 86 * s, 36 * s, { r: 6, fill: v ? K.rgba(col, t.dark ? 0.2 : 0.1) : t.panel, stroke: v ? col : t.line, lw: v ? 1.8 : 1 });
          D.label(g, nm + ' = ' + v, p[0] + 8 * s, p[1] + 13 * s, { size: fs(13), bold: true, mono: true, color: v ? col : t.muted });
          D.label(g, why, p[0] + 8 * s, p[1] + 28 * s, { size: fs(9.5), color: t.muted });
        });
        // carry-out wire from the adder to the flags (dashed)
        wire([[380, 198], [404, 198], [404, 316]], arith, { w: 1.6, col: t.warn });
        D.label(g, 'c₈, c₇', ...P(402, 300), { align: 'right', size: fs(9.5), color: arith ? t.warn : t.muted });

        // ---------- bit view
        const T = G.tb;
        const nb = 8;
        const cw = Math.min(46, (T.w - G.lw - 10) / nb);
        const x0 = T.x + G.lw;
        const colX = (i) => x0 + (nb - 1 - i) * cw; // left edge of bit i
        const rowY = (k) => T.y + 18 + k * G.rowH + (k > 3 ? 12 : 0);
        rects = [];
        D.label(g, 'bit', T.x + 2, T.y + 4, { size: 10, color: t.muted });
        for (let i = 0; i < nb; i++) D.label(g, String(i), colX(i) + cw / 2, T.y + 4, { align: 'center', size: 10, mono: true, color: t.muted });
        const cell = (k, i, v, o = {}) => {
          const x = colX(i) + 2, y = rowY(k) + 2, w = cw - 4, h = G.rowH - 4;
          g.save();
          D.roundRect(g, x, y, w, h, 5);
          g.fillStyle = o.fill || (v ? K.rgba(o.col || t.high, t.dark ? 0.24 : 0.13) : t.bg);
          g.fill();
          g.strokeStyle = o.ring ? t.accent : v ? o.col || t.high : t.line;
          g.lineWidth = o.ring ? 2 : 1.2;
          if (o.dim) g.globalAlpha = 0.45;
          g.stroke();
          g.restore();
          D.label(g, String(v), x + w / 2, y + h / 2 + 0.5, { align: 'center', size: Math.min(14, h * 0.6), bold: true, mono: true, color: o.dim ? t.muted : v ? o.col || t.high : t.muted });
          return { x, y, w, h };
        };
        const rowLbl = (k, txt, val, col) => {
          D.label(g, txt, T.x + 2, rowY(k) + G.rowH / 2, { size: G.nar ? 11.5 : 12, bold: true, color: col || t.ink });
          if (!G.nar && val != null) D.label(g, val, T.x + G.lw - 8, rowY(k) + G.rowH / 2, { align: 'right', size: 10.5, mono: true, color: t.muted });
        };
        const bits = (v, i) => (v >> i) & 1;
        rowLbl(0, 'A', String(a));
        rowLbl(1, 'B', String(b));
        for (let i = 0; i < nb; i++) {
          rects.push({ row: 0, i, r: cell(0, i, bits(a, i), { col: t.digital }) });
          rects.push({ row: 1, i, r: cell(1, i, bits(b, i), { col: t.digital }) });
        }
        // Y row
        rowLbl(2, 'Y', arith ? String(r.y) : '–', arith ? t.ink : t.muted);
        for (let i = 0; i < nb; i++) cell(2, i, arith ? bits(r.y, i) : 0, { dim: !arith });
        // carries between the columns (row 3): c_i enters bit i from the right
        rowLbl(3, G.nar ? 'c' : 'carries', null, arith ? t.ink : t.muted);
        for (let i = 0; i <= nb; i++) {
          const v = arith ? r.carries[i] : 0;
          const cx = i === nb ? colX(nb - 1) - 4 : colX(i) + cw - 2;
          const cy = rowY(3) + G.rowH / 2;
          const hot = arith && (i === 7 || i === 8);
          g.save();
          g.beginPath();
          g.arc(cx, cy, G.nar ? 8 : 9, 0, Math.PI * 2);
          g.fillStyle = v ? K.rgba(hot ? t.warn : t.high, t.dark ? 0.3 : 0.18) : t.bg;
          g.fill();
          g.strokeStyle = hot ? t.warn : v ? t.high : t.line;
          g.lineWidth = hot ? 1.8 : 1.1;
          if (!arith) g.globalAlpha = 0.4;
          g.stroke();
          g.restore();
          D.label(g, String(v), cx, cy + 0.5, { align: 'center', size: 10.5, bold: true, mono: true, color: v ? (hot ? t.warn : t.high) : t.muted });
          if (!G.nar || i === 0 || i >= 7) D.label(g, 'c' + X.sub(i), cx, cy + (G.nar ? 14 : 16), { align: 'center', size: 9, color: hot ? t.warn : t.muted });
        }
        // F row
        rowLbl(4, 'F', String(r.f), t.accent);
        for (let i = 0; i < nb; i++) cell(4, i, bits(r.f, i), { col: t.accent });
        // interpretation
        const iy = rowY(5) + 10;
        const sA = X.s8(a), sB = X.s8(b), sF = X.s8(r.f);
        let exactU = null, exactS = null;
        if (arith) {
          exactU = [a, a + 1, a - 1, a, a + b, a + b + 1, a - b - 1, a - b][op.code];
          exactS = [sA, sA + 1, sA - 1, sA, sA + sB, sA + sB + 1, sA - sB - 1, sA - sB][op.code];
        }
        const okU = exactU == null || exactU === r.f, okS = exactS == null || exactS === sF;
        // After A − B, A − B − 1 and A − 1 the carry is the inverted borrow: a wrong unsigned result shows as C = 0.
        const borrowOp = op.code === 7 || op.code === 6 || op.code === 2;
        const lineU = 'unsigned:  A = ' + a + ', B = ' + b + ',  F = ' + r.f + (arith ? (okU ? ' ✓' : ' ✗ (true ' + exactU + ')') : '');
        const lineS = 'signed:    A = ' + sA + ', B = ' + sB + ',  F = ' + sF + (arith ? (okS ? ' ✓' : ' ✗ (true ' + exactS + ')') : '');
        const ls = Math.min(X.fitSize(g, lineU, T.w - 6, G.nar ? 11.5 : 12.5, { mono: true }), X.fitSize(g, lineS, T.w - 6, G.nar ? 11.5 : 12.5, { mono: true }));
        D.label(g, lineU, T.x + 2, iy, { size: ls, mono: true, color: okU ? t.ink : t.bad });
        D.label(g, lineS, T.x + 2, iy + 19, { size: ls, mono: true, color: okS ? t.ink : t.bad });
        const verdict = !arith ? 'bitwise: each bit of F depends only on the same bit of A and B' : !okU && !okS ? (borrowOp ? 'wrong both ways: borrow (C = ' + r.c + ') and V = 1' : 'wrong both ways: C = 1 and V = 1') : !okU ? (borrowOp ? 'unsigned borrow (C = ' + r.c + '); the signed result is right' : 'unsigned overflow (C = 1); the signed result is right') : !okS ? 'signed overflow (V = 1); the unsigned result is right' : 'right both as unsigned and as signed numbers';
        D.label(g, verdict, T.x + 2, iy + 40, { size: X.fitSize(g, verdict, T.w - 6, G.nar ? 11 : 12, { bold: true }), bold: true, color: okU && okS ? t.good : t.bad });

        // ---------- readouts and narration
        roF.set(r.f + ' / ' + sF + ' (' + X.bin8(r.f) + ')');
        roFl.set('Z' + r.z + ' N' + r.n + ' C' + r.c + ' V' + r.v);
        let md = '**FN = ' + fb + '**: $F = ' + op.tex + '$ — ' + op.desc + '. ';
        if (arith) {
          if (op.code === 7 || op.code === 6) md += 'Subtraction is addition: the B-input logic inverts every bit of B (I = 1) and, for $A - B$, the carry in adds the 1 that completes the two’s complement. ';
          if (op.code === 7) md += r.c ? 'C = 1 here means **no borrow**: as unsigned numbers A ≥ B. ' : 'C = 0 here means a **borrow**: as unsigned numbers A < B. ';
          else if (op.code === 6) md += r.c ? 'C = 1 here means **no borrow**: as unsigned numbers A > B, so $A - B - 1$ is not negative. ' : 'C = 0 here means a **borrow**: as unsigned numbers A ≤ B, so $A - B - 1$ is negative. ';
          else if (op.code === 2) md += r.c ? 'Y is 1111 1111, which is −1. C = 1 here means **no borrow**: A was not 0. ' : 'Y is 1111 1111, which is −1. C = 0 here means a **borrow**: 0 − 1 wraps around to 255. ';
          else if (op.code === 3) md += 'Y = 1111 1111 and $C_{in} = 1$ add 256 in all, so F = A and the carry out is always 1. ';
          else if (r.c) md += 'C = 1: the unsigned sum needs a ninth bit, so the 8-bit result is too small by 256. ';
          if (r.v) md += 'V = 1: the carry into bit 7 ($c_7 = ' + r.carries[7] + '$) differs from the carry out ($c_8 = ' + r.carries[8] + '$), so the **signed** result is wrong — the adder inputs A and Y have the same sign, but F has the other sign.';
          else if (!okU) md += 'V = 0, so read as signed numbers the result is right: C and V answer different questions.';
        } else md += 'The logic unit works on each bit position separately; there is no carry, so C = V = 0.';
        say(md);
      }

      const loop = ctx.loop(() => draw(), { autoplay: false });

      /* ---------------- controls */
      const fmtV = (v) => v + ' = ' + X.hex(v) + 'h (signed ' + X.s8(v) + ')';
      const gOp = ctx.group('Operands');
      const slA = ctx.slider({ label: 'A', min: 0, max: 255, step: 1, value: a, group: gOp, fmt: fmtV, onInput: (v) => { a = v; changed(); } });
      const slB = ctx.slider({ label: 'B', min: 0, max: 255, step: 1, value: b, group: gOp, fmt: fmtV, onInput: (v) => { b = v; changed(); } });
      const gFn = ctx.group('Function');
      const selF = ctx.select({ label: 'Function select FN', options: X.FN.map((o) => [o.code, X.fnBits(o.code) + '  F = ' + o.rtl + (o.code === 3 ? ' (C = 1)' : '') + '  — ' + o.desc]), value: fn, group: gFn, onChange: (v) => { fn = Number(v); changed(); } });
      const gTry = ctx.group('Try');
      const preset = (A, B, f) => { a = A; b = B; fn = f; sync(); changed(); };
      ctx.button('C = 1, V = 0', () => preset(200, 100, 4), '', null, gTry);
      ctx.button('C = 0, V = 1', () => preset(100, 50, 4), '', null, gTry);
      ctx.button('C = 1, V = 1', () => preset(156, 156, 4), '', null, gTry);
      ctx.button('Borrow', () => preset(50, 80, 7), '', null, gTry);
      const roF = ctx.readout('F (unsigned / signed)');
      const roFl = ctx.readout('Flags');
      function sync() {
        slA.set(a);
        slB.set(b);
        selF.input.value = String(fn);
      }
      function changed() {
        loop.redraw();
        ctx.emit(api.state());
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = rects.find((q) => p.x >= q.r.x - 2 && p.x <= q.r.x + q.r.w + 2 && p.y >= q.r.y - 2 && p.y <= q.r.y + q.r.h + 2);
        if (!hit) return;
        if (hit.row === 0) a ^= 1 << hit.i;
        else b ^= 1 << hit.i;
        sync();
        changed();
      });

      const api = {
        state() {
          const r = X.alu(fn, a, b);
          return { a, b, fn, fnBits: X.fnBits(fn), f: r.f, z: r.z, n: r.n, c: r.c, v: r.v, flags: X.flagStr(r), unit: r.group === 'arith' ? 'adder' : 'logic', y: r.y, cin: r.cin, c7: r.carries ? r.carries[7] : 0, sa: X.s8(a), sb: X.s8(b), sf: X.s8(r.f) };
        },
        set(p) {
          if (p.a != null) a = X.u8(Number(p.a));
          if (p.b != null) b = X.u8(Number(p.b));
          if (p.fn != null) fn = Number(p.fn) & 15;
          sync();
          changed();
        },
        destroy() {},
      };
      return api;
    },
  });
})();
