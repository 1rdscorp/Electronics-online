/* Digital → Combinational building blocks: the magnitude comparator.
 * Uses EL.blocksKit (read-only) and EL.regKit (kit.js in this folder).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const sub = R.sub;

  /* geometry of the 4-bit view, in design units: left block (bits + XNOR gates), right block (output logic) */
  const LB = { W: 430, H: 410, cx: (i) => 104 + (3 - i) * 84, padY: 64, gateY: 118, xY: 160, tagY: 204 };
  const RB = { W: 470, H: 410, chipR: 262, gateX: 272, orX: 366, ledX: 448 };
  const GT_ROWS = [36, 64, 92, 120, 148], EQ_ROW = 214, LT_ROWS = [282, 310, 338, 366, 394];
  /* geometry of the 8-bit cascade view */
  const CB = { W: 470, H: 360, pitch: 50, x0: 52, aY: 52, bY: 98, boxY: 150, boxH: 120, hX: 18, lX: 254, boxW: 198, outY: 322, nib: 16 };
  const CBN = { W: 380, H: 384, pitch: 42, x0: 40, aY: 52, bY: 94, boxY: 146, boxH: 112, hX: 6, lX: 196, boxW: 156, outY: 300, sumY: 362, nib: 12, nar: true };

  EL.sim('magnitude-comparator', {
    title: 'The 4-bit magnitude comparator',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'combinational',
    description: 'Compare two 4-bit numbers with XNOR gates and product terms. See which bit pair decides, how the priority runs from the MSB down, and how cascade inputs chain two comparators into an 8-bit one.',
    howto:
      '* Click a bit of **A** or **B** (or use the sliders) to change the numbers. Each XNOR gate gives $x_i = 1$ when $a_i = b_i$.\n' +
      '* The highlight sweeps from the most significant bit down: equal bits pass the decision on, the **first** bit pair that differs decides. Its product term is the only one that is 1.\n' +
      '* With every bit equal the comparator copies its **cascade inputs** — the verdict of a less significant comparator. Set them with *Cascade in*.\n' +
      '* *8-bit cascade* chains two comparators: the low-nibble comparator feeds the cascade inputs of the high-nibble one.',
    defaults: { view: 'four', A: 11, B: 9 },
    create(root, params, ctx) {
      let view = params.view === 'eight' ? 'eight' : 'four';
      let a4 = (params.A == null ? 11 : params.A) & 15, b4 = (params.B == null ? 9 : params.B) & 15;
      let a8 = 0x6b, b8 = 0x63;
      let cascade = 'eq'; // lower-order verdict fed to the 4-bit comparator
      let scan = 9; // explanation sweep, in columns from the MSB
      const say = K.narrator(ctx);
      const hits = R.hits();

      /* -------- logic -------- */
      function compare(A, B, n, cin) {
        let dec = -1;
        for (let i = n - 1; i >= 0; i--) if (((A >> i) & 1) !== ((B >> i) & 1)) { dec = i; break; }
        const c = cin || 'eq';
        if (dec < 0) return { GT: c === 'gt' ? 1 : 0, EQ: c === 'eq' ? 1 : 0, LT: c === 'lt' ? 1 : 0, dec };
        const gt = (A >> dec) & 1;
        return { GT: gt, EQ: 0, LT: gt ? 0 : 1, dec };
      }
      const cur = () => (view === 'four' ? compare(a4, b4, 4, cascade) : compare(a8, b8, 8, 'eq'));

      /* -------- canvas + layout -------- */
      const narrow = (w) => w < 760;
      const heightFor = (w) => {
        if (view === 'eight') {
          const G = narrow(w) ? CBN : CB;
          return G.H * Math.min(1.45, (w - 12) / G.W) + 6;
        }
        if (narrow(w)) {
          const s = Math.min(1, (w - 12) / RB.W);
          return (LB.H - 60 + RB.H) * s + 22;
        }
        return LB.H * Math.min(1.12, (w - 16) / (LB.W + RB.W)) + 8;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      R.clickable(c, hits);

      function layout() {
        if (view === 'eight') {
          const G = narrow(c.W) ? CBN : CB;
          const s = Math.min(1.45, (c.W - 12) / G.W, (c.H - 6) / G.H);
          const ox = (c.W - G.W * s) / 2, oy = 2;
          return { s, G, C: (x, y) => [ox + x * s, oy + y * s] };
        }
        if (narrow(c.W)) {
          const s = Math.min(1, (c.W - 12) / RB.W);
          const oxL = (c.W - LB.W * s) / 2, oxR = (c.W - RB.W * s) / 2;
          const leftH = LB.H - 60; // the left block ends below the cascade pads
          return { s, nar: true, L: (x, y) => [oxL + x * s, 4 + y * s], Rt: (x, y) => [oxR + x * s, 4 + (leftH + 8) * s + y * s] };
        }
        const s = Math.min(1.12, (c.W - 16) / (LB.W + RB.W), (c.H - 8) / LB.H);
        const ox = (c.W - (LB.W + RB.W) * s) / 2;
        return { s, nar: false, L: (x, y) => [ox + x * s, 4 + y * s], Rt: (x, y) => [ox + (LB.W + x) * s, 4 + y * s] };
      }

      /* -------- drawing: 4-bit view -------- */
      function drawFour(t, Lo, res) {
        const { s, L, Rt, nar } = Lo;
        const ps = Math.max(20, 28 * Math.min(1, s * 1.05));
        const dec = res.dec;
        // column highlights from the explanation sweep
        for (let i = 3; i >= 0; i--) {
          const k = 3 - i;
          const seen = scan >= k + 0.5;
          if (!seen) continue;
          const isDec = i === dec;
          const [x0, y0] = L(LB.cx(i) - 40, 30);
          const [x1, y1] = L(LB.cx(i) + 40, LB.tagY + 22);
          g.save();
          D.roundRect(g, x0, y0, x1 - x0, y1 - y0, 10);
          g.fillStyle = isDec ? K.rgba(t.accent, t.dark ? 0.2 : 0.1) : K.rgba(t.good, t.dark ? 0.1 : 0.06);
          g.fill();
          if (isDec) {
            g.strokeStyle = t.accent;
            g.lineWidth = 1.6;
            g.stroke();
          }
          g.restore();
        }
        // wires and gates
        for (let i = 3; i >= 0; i--) {
          const ai = (a4 >> i) & 1, bi = (b4 >> i) & 1, xi = ai === bi ? 1 : 0;
          const cx = LB.cx(i);
          const [gx, gy] = L(cx, LB.gateY);
          const pins = R.gateRot(g, 'XNOR', gx, gy, 40 * s, 34 * s, { active: i === dec && scan >= 3 - i + 0.5 });
          const [pax, pay] = L(cx - 18, LB.padY);
          const [pbx, pby] = L(cx + 18, LB.padY);
          const jy = (pay + ps / 2 + pins.ins[1][1]) / 2;
          K.wire(g, [[pax, pay + ps / 2], [pax, jy], [pins.ins[1][0], jy], pins.ins[1]], ai);
          K.wire(g, [[pbx, pby + ps / 2], [pbx, jy + 4 * s], [pins.ins[0][0], jy + 4 * s], pins.ins[0]], bi);
          const [xx, xy] = L(cx, LB.xY);
          K.wire(g, [pins.out, [xx, xy - ps * 0.42]], xi);
          K.pad(g, pax, pay, '', ai, { size: ps, ring: true });
          K.pad(g, pbx, pby, '', bi, { size: ps, ring: true });
          hits.add(pax - ps / 2, pay - ps / 2, ps, ps, () => setAB(a4 ^ (1 << i), null));
          hits.add(pbx - ps / 2, pby - ps / 2, ps, ps, () => setAB(null, b4 ^ (1 << i)));
          D.label(g, 'a' + sub(i), pax, pay - ps / 2 - 9, { align: 'center', size: 12, bold: true, color: t.digital });
          D.label(g, 'b' + sub(i), pbx, pby - ps / 2 - 9, { align: 'center', size: 12, bold: true, color: t.analog });
          K.pad(g, xx, xy, '', xi, { size: ps * 0.86 });
          D.label(g, 'x' + sub(i), xx + ps * 0.43 + 5, xy, { size: 12, bold: true, color: t.muted });
          const [hx, hy] = L(cx, 14);
          D.label(g, 'bit ' + i, hx, hy, { align: 'center', size: 11.5, bold: true, color: i === dec ? t.accent : t.muted });
          // verdict tag per column
          const [tx, ty] = L(cx, LB.tagY);
          const seen = scan >= 3 - i + 0.5;
          const txt = xi ? 'equal' : ai ? 'a > b' : 'a < b';
          const col = !seen ? t.muted : xi ? t.good : t.accent;
          K.tag(g, txt, tx, ty, col, { align: 'center', size: s < 0.8 ? 9.5 : 10.5 });
        }
        // row names
        const [lx, ly] = L(18, LB.padY);
        D.label(g, 'A, B', lx, ly - 30, { size: 11, bold: true, color: t.muted });
        const [ex, ey] = L(18, LB.gateY);
        if (!nar || c.W > 420) D.label(g, 'XNOR', ex, ey, { size: 11, bold: true, color: t.muted });
        // the two numbers
        const [nx, ny] = L(LB.W / 2, LB.tagY + 46);
        D.label(g, 'A = ' + R.bin(a4, 4) + '₂ = ' + a4 + '     B = ' + R.bin(b4, 4) + '₂ = ' + b4, nx, ny, { align: 'center', size: 14, bold: true, mono: true, color: t.ink });
        // cascade inputs (wide: under the bit columns; narrow: same place, the right block follows)
        const cy0 = LB.tagY + 84;
        const [clx, cly] = L(LB.W / 2, cy0);
        D.label(g, 'Cascade inputs (verdict of a less significant stage)', clx, cly, { align: 'center', size: 11.5, bold: true, color: t.muted });
        const cin = { gt: cascade === 'gt' ? 1 : 0, eq: cascade === 'eq' ? 1 : 0, lt: cascade === 'lt' ? 1 : 0 };
        [['G', 'gt', 'A>B'], ['E', 'eq', 'A=B'], ['L', 'lt', 'A<B']].forEach(([nm, key, lab], k) => {
          const [px, py] = L(LB.W / 2 + (k - 1) * 110, cy0 + 34);
          K.pad(g, px, py, '', cin[key], { size: ps * 0.86, ring: dec < 0 });
          D.label(g, nm + 'ᵢₙ', px - ps * 0.43 - 6, py, { size: 12, bold: true, align: 'right', color: t.ink });
          if (s >= 0.85) D.label(g, '(' + lab + ')', px + ps * 0.43 + 6, py, { size: 10.5, color: t.muted });
          hits.add(px - ps / 2, py - ps / 2, ps, ps, () => setCascade(key));
        });

        /* right block: the product terms */
        const lit = (nm) => {
          const m = nm.match(/^([axbGEL])(\d|in)$/);
          if (m[1] === 'G') return cin.gt;
          if (m[1] === 'E') return cin.eq;
          if (m[1] === 'L') return cin.lt;
          const i = Number(m[2]);
          if (m[1] === 'a') return (a4 >> i) & 1;
          if (m[1] === 'b') return (b4 >> i) & 1;
          return ((a4 >> i) & 1) === ((b4 >> i) & 1) ? 1 : 0;
        };
        const cw = 34 * Math.max(0.86, Math.min(1, s)) , gap = 3;
        function termRow(y, lits, k, kind) {
          // lits: [[name, neg]], returns output value
          let v = 1;
          lits.forEach(([nm, neg]) => (v &= neg ? 1 - lit(nm) : lit(nm)));
          const [rx, ry] = Rt(RB.chipR, y);
          // row highlight
          const passed = kind === 'eq' ? scan >= 4 : k < 4 ? scan >= k + 0.5 : scan >= 4;
          if (v && passed) {
            const [hx0] = Rt(4, y);
            const [hx1] = Rt(RB.gateX + 44, y);
            g.save();
            D.roundRect(g, hx0, ry - 12 * s - 2, hx1 - hx0, 24 * s + 4, 7);
            g.fillStyle = K.rgba(t.accent, t.dark ? 0.2 : 0.1);
            g.fill();
            g.restore();
          }
          let x = rx;
          for (let j = lits.length - 1; j >= 0; j--) {
            const [nm, neg] = lits[j];
            x -= cw;
            const vv = neg ? 1 - lit(nm) : lit(nm);
            const label = nm.replace(/^([axbGEL])(\d)$/, '$1_{$2}').replace(/^([GEL])in$/, '$1ᵢₙ');
            R.chip(g, x, ry, label, vv, { neg, w: cw, size: s < 0.8 ? 10 : 11 });
            x -= gap;
          }
          const rowLab = s >= 0.85;
          if (rowLab && kind !== 'eq' && k < 4) D.label(g, 'bit ' + (3 - k), Rt(4, y)[0], ry, { size: 10.5, bold: true, color: (3 - k) === dec ? t.accent : t.muted });
          if (rowLab && kind !== 'eq' && k === 4) D.label(g, 'all =', Rt(4, y)[0], ry, { size: 10.5, bold: true, color: dec < 0 ? t.accent : t.muted });
          const [gx, gy] = Rt(RB.gateX, y);
          const gw = 36 * s, gh = 22 * s;
          const p = K.gate(g, 'AND', gx, gy - gh / 2, gw, gh, { inputs: Math.min(lits.length, 3), active: v && passed });
          K.wire(g, [[rx + 1, ry], [gx, gy]], v, { width: 2 });
          return { v, out: p.out };
        }
        function orBlock(rows, y0, y1, name, kind) {
          const outs = rows.map((r) => r);
          const any = outs.some((r) => r.v) ? 1 : 0;
          const [ox, oyTop] = Rt(RB.orX, y0 - 12);
          const [, oyBot] = Rt(RB.orX, y1 + 12);
          const ow = 48 * s, oh = oyBot - oyTop;
          const pins = K.pins('OR', ox, oyTop, ow, oh, outs.length);
          outs.forEach((r, k) => {
            const mx = (r.out[0] + ox) / 2 + (k - 2) * 3 * s;
            K.wire(g, [r.out, [mx, r.out[1]], [mx, pins.ins[k][1]], pins.ins[k]], r.v, { width: 2 });
          });
          const done = scan >= 4 || (dec >= 0 && scan >= 3 - dec + 0.5);
          K.gate(g, 'OR', ox, oyTop, ow, oh, { inputs: outs.length, active: any && done });
          const [lx2] = Rt(RB.ledX, 0);
          K.wire(g, [pins.out, [lx2 - 12, pins.out[1]]], any);
          D.led(g, lx2, pins.out[1], 10, !!any, kind === 'gt' ? t.good : t.analog);
          D.label(g, name, lx2, pins.out[1] - 22, { align: 'center', size: 12.5, bold: true, color: any ? t.ink : t.muted });
          return any;
        }
        const [hx, hy] = Rt(8, 14);
        D.label(g, 'A > B: the first unequal bit has a = 1, b = 0', hx, hy, { size: 11.5, bold: true, color: t.muted });
        const gtRows = [
          [['a3', 0], ['b3', 1]],
          [['x3', 0], ['a2', 0], ['b2', 1]],
          [['x3', 0], ['x2', 0], ['a1', 0], ['b1', 1]],
          [['x3', 0], ['x2', 0], ['x1', 0], ['a0', 0], ['b0', 1]],
          [['x3', 0], ['x2', 0], ['x1', 0], ['x0', 0], ['Gin', 0]],
        ].map((lits, k) => termRow(GT_ROWS[k], lits, k, 'gt'));
        orBlock(gtRows, GT_ROWS[0], GT_ROWS[4], 'A>B', 'gt');
        const [qx, qy] = Rt(8, EQ_ROW - 30);
        D.label(g, 'A = B: every bit equal (and the cascade says equal)', qx, qy, { size: 11.5, bold: true, color: t.muted });
        const eqr = termRow(EQ_ROW, [['x3', 0], ['x2', 0], ['x1', 0], ['x0', 0], ['Ein', 0]], 0, 'eq');
        const [lx2] = Rt(RB.ledX, 0);
        K.wire(g, [eqr.out, [lx2 - 12, eqr.out[1]]], eqr.v);
        D.led(g, lx2, eqr.out[1], 10, !!eqr.v, t.accent);
        D.label(g, 'A=B', lx2, eqr.out[1] - 22, { align: 'center', size: 12.5, bold: true, color: eqr.v ? t.ink : t.muted });
        const [wx, wy] = Rt(8, LT_ROWS[0] - 26);
        D.label(g, 'A < B: the first unequal bit has a = 0, b = 1', wx, wy, { size: 11.5, bold: true, color: t.muted });
        const ltRows = [
          [['a3', 1], ['b3', 0]],
          [['x3', 0], ['a2', 1], ['b2', 0]],
          [['x3', 0], ['x2', 0], ['a1', 1], ['b1', 0]],
          [['x3', 0], ['x2', 0], ['x1', 0], ['a0', 1], ['b0', 0]],
          [['x3', 0], ['x2', 0], ['x1', 0], ['x0', 0], ['Lin', 0]],
        ].map((lits, k) => termRow(LT_ROWS[k], lits, k, 'lt'));
        orBlock(ltRows, LT_ROWS[0], LT_ROWS[4], 'A<B', 'lt');
      }

      /* -------- drawing: 8-bit cascade view -------- */
      function drawEight(t, Lo) {
        const { s, C, G } = Lo;
        const ps = Math.max(19, 26 * Math.min(1.1, s));
        const hi = compare(a8 >> 4, b8 >> 4, 4, null);
        const lo = compare(a8 & 15, b8 & 15, 4, 'eq');
        const fin = compare(a8, b8, 8, 'eq');
        const bx = (k) => G.x0 + (7 - k) * G.pitch + (k < 4 ? G.nib : 0);
        // nibble frames
        [[7, 4, 'high nibble', hi.dec >= 0], [3, 0, 'low nibble', hi.dec < 0]].forEach(([k1, k0, nm, decides]) => {
          const [x0, y0] = C(bx(k1) - 24, 9);
          const [x1, y1] = C(bx(k0) + 24, G.bY + 22);
          K.panel(g, x0, y0, x1 - x0, y1 - y0, { r: 10, fill: decides ? K.rgba(t.accent, t.dark ? 0.14 : 0.07) : 'rgba(0,0,0,0)', stroke: decides ? t.accent : t.line, dash: decides ? null : [5, 4] });
          D.label(g, nm + (decides ? ' decides' : ''), (x0 + x1) / 2, y0 + 1, { align: 'center', size: 11, bold: true, color: decides ? t.accent : t.muted, bg: t.simBg });
        });
        for (let k = 7; k >= 0; k--) {
          const [x, ya] = C(bx(k), G.aY);
          const [, yb] = C(bx(k), G.bY);
          const av = (a8 >> k) & 1, bv = (b8 >> k) & 1;
          D.label(g, String(k), x, ya - ps / 2 - 9, { align: 'center', size: 10.5, bold: true, color: k === fin.dec ? t.accent : t.muted });
          K.pad(g, x, ya, '', av, { size: ps, ring: k === fin.dec });
          K.pad(g, x, yb, '', bv, { size: ps, ring: k === fin.dec });
          hits.add(x - ps / 2, ya - ps / 2, ps, ps, () => setAB8(a8 ^ (1 << k), null));
          hits.add(x - ps / 2, yb - ps / 2, ps, ps, () => setAB8(null, b8 ^ (1 << k)));
        }
        const [ax, ay] = C(G.x0 - 30, G.aY);
        D.label(g, 'A', ax, ay, { align: 'center', size: 14, bold: true, color: t.digital });
        const [bxx, byy] = C(G.x0 - 30, G.bY);
        D.label(g, 'B', bxx, byy, { align: 'center', size: 14, bold: true, color: t.analog });
        // buses from the nibbles into the comparators
        const busTo = (k1, k0, boxX) => {
          const [x0] = C(bx(k1), 0);
          const [x1] = C(bx(k0), 0);
          const [, yTop] = C(0, G.bY + ps / 2 / s + 4);
          const [, yBox] = C(0, G.boxY);
          const [mx] = C(boxX + G.boxW / 2, 0);
          g.save();
          g.fillStyle = K.rgba(t.muted, t.dark ? 0.25 : 0.18);
          g.beginPath();
          g.moveTo(x0 - 8, yTop);
          g.lineTo(x1 + 8, yTop);
          g.lineTo(mx + 14, yBox);
          g.lineTo(mx - 14, yBox);
          g.closePath();
          g.fill();
          g.restore();
        };
        busTo(7, 4, G.hX);
        busTo(3, 0, G.lX);
        // comparator boxes
        const box = (bxX, title, r, used, aN, bN) => {
          const [x, y] = C(bxX, G.boxY);
          const w = G.boxW * s, h = G.boxH * s;
          K.panel(g, x, y, w, h, { r: 10, fill: t.panel, stroke: used ? t.accent : t.ink, lw: 2 });
          D.label(g, title, x + w / 2, y + 14 * s, { align: 'center', size: 11.5, bold: true, color: t.muted });
          D.label(g, R.bin(aN, 4) + ' vs ' + R.bin(bN, 4), x + w / 2, y + h * 0.42, { align: 'center', size: 13, bold: true, mono: true, color: t.ink });
          const txt = r.dec < 0 ? 'nibbles equal' : r.GT ? 'A nibble larger' : 'B nibble larger';
          K.tag(g, txt, x + w / 2, y + h * 0.66, r.dec < 0 ? t.good : t.accent, { align: 'center', size: 10.5 });
          return { x, y, w, h };
        };
        const H = box(G.hX, (G.nar ? 'comparator: ' : '4-bit comparator (') + 'bits 7–4' + (G.nar ? '' : ')'), hi, true, a8 >> 4, b8 >> 4);
        const Lb = box(G.lX, (G.nar ? 'comparator: ' : '4-bit comparator (') + 'bits 3–0' + (G.nar ? '' : ')'), lo, hi.dec < 0, a8 & 15, b8 & 15);
        // low comparator outputs → high comparator cascade inputs
        const names = ['>', '=', '<'];
        const lv = [lo.GT, lo.EQ, lo.LT];
        names.forEach((nm, k) => {
          const yy = Lb.y + Lb.h * (0.3 + 0.2 * k) + (k - 1) * 0;
          K.wire(g, [[Lb.x, yy], [H.x + H.w, yy]], lv[k], { width: 2.6 });
          D.label(g, nm, (Lb.x + H.x + H.w) / 2, yy - 8, { align: 'center', size: 11, bold: true, color: hi.dec < 0 ? t.accent : t.muted });
        });
        // low comparator's own cascade inputs: tied to "equal"
        [0, 1, 0].forEach((v, k) => {
          const yy = Lb.y + Lb.h * (0.3 + 0.2 * k);
          const x2 = Lb.x + Lb.w + (G.nar ? 10 : 18) * s;
          K.wire(g, [[x2 - 6, yy], [Lb.x + Lb.w, yy]], v, { width: 2 });
          D.label(g, String(v), x2, yy, { size: 11, bold: true, mono: true, color: v ? t.high : t.muted });
        });
        if (!G.nar) D.label(g, 'tied to “=”', Lb.x + Lb.w + 4 * s, Lb.y + Lb.h * 0.3 - 22 * s, { size: 10, color: t.muted });
        if (hi.dec >= 0) {
          D.label(g, 'cascade inputs ignored', (Lb.x + H.x + H.w) / 2, Lb.y + Lb.h + 12 * s, { align: 'center', size: 10.5, color: t.muted });
        }
        // final outputs from the high comparator
        const fv = [fin.GT, fin.EQ, fin.LT];
        ['A>B', 'A=B', 'A<B'].forEach((nm, k) => {
          const xx = H.x + H.w * (0.25 + 0.25 * k);
          const [, oy] = C(0, G.outY);
          K.wire(g, [[xx, H.y + H.h], [xx, oy - 12]], fv[k], { width: 2.6 });
          D.led(g, xx, oy, 9, !!fv[k], k === 0 ? t.good : k === 1 ? t.accent : t.analog);
          if (G.nar) D.label(g, nm, xx, oy + 20, { align: 'center', size: 11.5, bold: true, color: fv[k] ? t.ink : t.muted });
          else D.label(g, nm, xx + 14, oy, { size: 12, bold: true, color: fv[k] ? t.ink : t.muted });
        });
        const [tx, ty] = G.nar ? C(G.W / 2, G.sumY) : C(G.lX + G.boxW / 2, G.outY);
        D.label(g, 'A = ' + a8 + ', B = ' + b8, tx, ty, { align: 'center', size: 14, bold: true, mono: true, color: t.ink });
      }

      /* -------- main loop -------- */
      let lastKey = '', Lo = null;
      const loop = ctx.loop((dt) => {
        if (scan < 5) scan = Math.min(5, scan + dt * 2.4);
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H + view;
        if (key !== lastKey || !Lo) {
          lastKey = key;
          Lo = layout();
        }
        hits.reset();
        const res = cur();
        if (view === 'four') drawFour(t, Lo, res);
        else drawEight(t, Lo);
        if (scan >= 5 && loop.running) loop.pause();
        narrate(res);
        const st = state();
        ro1.set(view === 'four' ? a4 + ' and ' + b4 : a8 + ' and ' + b8);
        ro2.set(res.GT ? 'A > B' : res.EQ ? 'A = B' : 'A < B');
        ro3.set(res.dec < 0 ? 'none (all equal)' : 'bit ' + res.dec);
        ctx.emit(st);
      }, { autoplay: false });

      function narrate(res) {
        let md;
        if (view === 'four') {
          const cin = cascade === 'gt' ? 'A > B' : cascade === 'lt' ? 'A < B' : 'A = B';
          if (res.dec < 0) md = 'All four bit pairs are equal, so every $x_i = 1$. The 4-bit comparator cannot decide by itself and passes on its **cascade inputs** (' + cin + '). On its own, tie them to “equal” so that equal numbers give **A = B**.';
          else {
            const ai = (a4 >> res.dec) & 1;
            const above = res.dec === 3 ? 'The most significant bits already differ, so nothing has to be passed down.'
              : res.dec === 2 ? 'Bit 3 is the same in both numbers ($x_3 = 1$), so it passes the decision down.'
              : 'The bits above bit ' + res.dec + ' are equal (their $x_i = 1$), so they pass the decision down.';
            md = above + ' At **bit ' + res.dec + '**, $a_' + res.dec + ' = ' + ai + '$ and $b_' + res.dec + ' = ' + (1 - ai) + '$, so **' + (ai ? 'A > B' : 'A < B') + '**' + (res.dec > 0 ? ' — whatever the lower bits are' : '') + '. Only the product term for bit ' + res.dec + ' is 1.';
          }
        } else {
          const hi = compare(a8 >> 4, b8 >> 4, 4, null);
          md = hi.dec >= 0
            ? 'The high nibbles differ, so the high comparator decides on its own and ignores the verdict arriving on its cascade inputs. The low comparator still works, but its answer is not needed.'
            : a8 === b8
              ? 'All eight bit pairs are equal. The low comparator finds no difference and passes on its own cascade inputs, which are tied to “equal”; the high comparator finds no difference either and copies that verdict: **A = B**. Tie the lowest stage any other way and equal numbers would be reported as different.'
              : 'The high nibbles are equal, so the high comparator copies its cascade inputs — the verdict of the **low** comparator. That is how comparators chain into wider words: the more significant stage always has priority.';
        }
        say(md);
      }

      function restartScan() {
        scan = EL.settings.get('motion') === 'reduced' ? 5 : 0;
        if (scan < 5) loop.play();
        else loop.redraw();
      }
      function setAB(A, B) {
        if (A != null) a4 = A & 15;
        if (B != null) b4 = B & 15;
        slA.set(a4);
        slB.set(b4);
        restartScan();
      }
      function setAB8(A, B) {
        if (A != null) a8 = A & 255;
        if (B != null) b8 = B & 255;
        slA8.set(a8);
        slB8.set(b8);
        restartScan();
      }
      function setCascade(v) {
        cascade = v;
        segC.set(v);
        restartScan();
      }
      function state() {
        const res = cur();
        return {
          view, A: view === 'four' ? a4 : a8, B: view === 'four' ? b4 : b8, GT: res.GT, EQ: res.EQ, LT: res.LT,
          decider: res.dec, cascade,
        };
      }

      /* -------- controls -------- */
      const ro1 = ctx.readout('A and B');
      const ro2 = ctx.readout('Result', { color: 'var(--good)' });
      const ro3 = ctx.readout('Deciding bit');
      const segV = ctx.segmented({
        label: 'View',
        options: [['four', '4-bit comparator (gates)'], ['eight', '8-bit cascade']],
        value: view,
        onChange: (v) => {
          view = v;
          sync();
          lastKey = '';
          c.fit();
          restartScan();
        },
      });
      const gA = ctx.group('Numbers');
      const slA = EL.ui.slider({ label: 'A', min: 0, max: 15, step: 1, value: a4, fmt: (v) => v + ' = ' + R.bin(v, 4), onInput: (v) => setAB(v, null) });
      const slB = EL.ui.slider({ label: 'B', min: 0, max: 15, step: 1, value: b4, fmt: (v) => v + ' = ' + R.bin(v, 4), onInput: (v) => setAB(null, v) });
      const slA8 = EL.ui.slider({ label: 'A', min: 0, max: 255, step: 1, value: a8, fmt: (v) => String(v), onInput: (v) => setAB8(v, null) });
      const slB8 = EL.ui.slider({ label: 'B', min: 0, max: 255, step: 1, value: b8, fmt: (v) => String(v), onInput: (v) => setAB8(null, v) });
      [slA, slB, slA8, slB8].forEach((el) => gA.appendChild(el));
      const segC = EL.ui.segmented({
        label: 'Cascade in',
        options: [['gt', 'A > B'], ['eq', 'A = B'], ['lt', 'A < B']],
        value: cascade,
        onChange: (v) => setCascade(v),
      });
      gA.appendChild(segC);
      const mkPre = (options, apply) => {
        const sel = EL.ui.select({
          label: 'Try',
          options: [['', 'Presets…']].concat(options),
          value: '',
          onChange: (v) => {
            if (!v) return;
            const [x, y] = v.split(',').map(Number);
            apply(x, y);
            sel.input.value = '';
          },
        });
        gA.appendChild(sel);
        return sel;
      };
      const pre = mkPre([['11,9', '11 vs 9 (bit 1 decides)'], ['8,7', '8 vs 7 (MSB decides)'], ['6,7', '6 vs 7 (LSB decides)'], ['5,5', '5 vs 5 (cascade decides)'], ['0,15', '0 vs 15']], setAB);
      const pre8 = mkPre([['200,55', '200 vs 55 (high nibbles differ)'], ['107,99', '107 vs 99 (high nibbles equal)'], ['90,91', '90 vs 91 (only bit 0 differs)'], ['150,150', '150 vs 150 (equal)'], ['0,255', '0 vs 255']], setAB8);
      function sync() {
        K.show(pre, view === 'four');
        K.show(pre8, view === 'eight');
        K.show(slA, view === 'four');
        K.show(slB, view === 'four');
        K.show(segC, view === 'four');
        K.show(slA8, view === 'eight');
        K.show(slB8, view === 'eight');
      }
      sync();
      if (EL.settings.get('motion') !== 'reduced') {
        scan = 0;
        setTimeout(() => wrapPlay(), 30);
      }
      function wrapPlay() {
        if (root.isConnected) loop.play();
      }

      return {
        state,
        set(p) {
          if (p.view && p.view !== view) {
            view = p.view === 'eight' ? 'eight' : 'four';
            segV.set(view);
            sync();
            lastKey = '';
            c.fit();
          }
          if (p.cascade) {
            cascade = p.cascade;
            segC.set(cascade);
          }
          if (p.A != null || p.B != null) {
            if (view === 'eight') setAB8(p.A, p.B);
            else setAB(p.A, p.B);
          } else restartScan();
        },
      };
    },
  });
})();
