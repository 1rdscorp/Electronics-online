/* Sim: memory-array (animation, used as a lab bench) — an 8-word × 4-bit RAM at block level.
 * A read or write cycle is animated step by step: the address enters the decoder, one word line
 * lights, the cells drive the bit lines (read) or the write drivers overpower them (write), and the
 * data appears on (or comes from) the tri-state data bus. A switch rearranges the same 32 cells as a
 * 2-D array: a 2-to-4 row decoder plus a 2:1 column multiplexer per data bit.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const M = EL.memKit;

  const NW = 8; // words
  const NB = 4; // bits per word
  // design geometry: wide screens, and a compact variant for phones
  const GEO = {
    wide: { DW: 560, padX: 44, lineX0: 60, a0X: 88, decX0: 118, decX1: 166, X0: 206, wlX: 186, cw1: 48, cw2: 40, wB: 22 },
    narrow: { DW: 438, padX: 32, lineX0: 46, a0X: 58, decX0: 72, decX1: 102, X0: 134, wlX: 118, cw1: 44, cw2: 36, wB: 21 },
  };
  const DH = 506;
  // cycle timelines (animation seconds at speed 1×)
  const TR = { addr: 0.55, dec: 0.95, wl: 1.45, oe: 1.2, bl: 1.95, mux: 2.25, out: 2.6, oeOff: 3.5, csOff: 3.55, end: 3.7 };
  const TW = { addr: 0.55, din: 0.5, dec: 0.95, wl: 1.45, we: 1.2, drv: 1.45, bl: 1.95, flip: 1.95, flash: 2.35, weOff: 2.55, csOff: 2.75, end: 2.95 };
  const DEFAULT = [0x3, 0xa, 0x6, 0xf, 0x0, 0x9, 0xc, 0x5];

  EL.sim('memory-array', {
    title: 'Inside a RAM: reading and writing a word',
    kind: 'animation',
    category: 'digital',
    subcategory: 'memory',
    description: 'An 8 × 4 memory at block level: the address is decoded, one word line lights up, the cells drive the bit lines and the word appears on the tri-state data bus — or the write drivers force new data into the cells. Rearrange it as a 2-D array with a row decoder and column multiplexers.',
    howto:
      '* Choose an **address** (slider, or click the address bits $A_2A_1A_0$) and press **Read cycle**. Follow the address into the decoder, the selected **word line**, the **bit lines** and the **sense amplifiers**, and finally the data bus.\n' +
      '* Set the **data to write** (slider, or click the small bit boxes at the bottom left) and press **Write cycle**: the write drivers, enabled by $\\overline{WE}$, force the bit lines and the cells of the selected word flip.\n' +
      '* Switch **Chip selected** off ($\\overline{CS} = 1$): the decoder is disabled, no word line rises and the data pins stay in the high-impedance state **Z**.\n' +
      '* **2-D array**: the same 32 cells as 4 rows × 8 columns. $A_2A_1$ choose a row (a 2-to-4 decoder), and $A_0$ steers a 2:1 multiplexer in front of each data bit. A whole row is read; the multiplexers pick the word.\n' +
      '* The timing strip records the pins of the chip during the last cycle: ADDR, $\\overline{CS}$, $\\overline{OE}$, $\\overline{WE}$ and DATA (hatched = driven but not yet valid).',
    defaults: { mode: '1d', address: 5, dataIn: 11, demo: true },
    create(root, params, ctx) {
      let mode = params.mode === '2d' ? '2d' : '1d';
      let addr = Math.max(0, Math.min(NW - 1, Number(params.address) || 0));
      let dataIn = Math.max(0, Math.min(15, Number(params.dataIn) || 0));
      let cs = params.cs !== false;
      const mem = (Array.isArray(params.contents) && params.contents.length === NW ? params.contents : DEFAULT).map((v) => v & 15);
      let op = null; // {kind, t, addr, data, prevAddr, done, applied}
      let lastOp = null; // the finished cycle (kept for the timing strip)
      let prevAddr = addr;
      let lastRead = null;
      let lastReadAddr = null;
      let lastWriteAddr = null;
      let reads = 0;
      let writes = 0;
      let flashT = -1; // time since the cells flipped
      let demoT = params.demo ? 0 : -1;
      let hits = [];
      const say = K.narrator(ctx);

      const rows = () => (mode === '2d' ? 4 : 8);
      const cols = () => (mode === '2d' ? 8 : 4);
      const rowH = () => (mode === '2d' ? 40 : 30);
      const colW = () => (mode === '2d' ? G.cw2 : G.cw1);
      const Y0 = 64;
      let G = GEO.wide;
      const rowOf = (w) => (mode === '2d' ? w >> 1 : w);
      // column index of bit b (0 = LSB) of word w; MSB on the left
      const colOf = (w, b) => (mode === '2d' ? (NB - 1 - b) * 2 + (w & 1) : NB - 1 - b);
      const colX = (c) => G.X0 + (c + 0.5) * colW();
      const rowY = (r) => Y0 + (r + 0.5) * rowH();
      const yArrBot = () => Y0 + rows() * rowH();
      // x of the I/O column of bit b
      const bitX = (b) => (mode === '2d' ? (colX(colOf(0, b)) + colX(colOf(1, b))) / 2 : colX(colOf(0, b)));
      const lay = () => {
        const yb = yArrBot();
        const yMux = mode === '2d' ? yb + 22 : null;
        const yJ = mode === '2d' ? yb + 52 : yb + 12;
        const ySA = yJ + 18;
        const yR = ySA + 38;
        const yW = yR + 28;
        const yJ2 = yW + 22;
        const yD = yJ2 + 24;
        return { yb, yMux, yJ, ySA, yR, yW, yJ2, yD };
      };

      /* ---------------------------------------------------------------- timing of the current cycle */
      const prog = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
      const cur = () => op || lastOp;
      function pins(o, t) {
        // levels of CS̄, OE̅, WE̅ at time t of cycle o (1 = high = inactive)
        if (!o) return { CS: 1, OE: 1, WE: 1 };
        const sel = o.cs;
        if (o.kind === 'read') return { CS: sel && t >= 0.05 && t < TR.csOff ? 0 : 1, OE: t >= TR.oe && t < TR.oeOff ? 0 : 1, WE: 1 };
        return { CS: sel && t >= 0.05 && t < TW.csOff ? 0 : 1, OE: 1, WE: t >= TW.we && t < TW.weOff ? 0 : 1 };
      }
      function busAt(o, t) {
        // what the data pins carry: {kind:'z'|'bad'|'val', v}
        if (!o) return { kind: 'z' };
        if (o.kind === 'read') {
          if (!o.cs || t < TR.oe || t >= TR.oeOff) return { kind: 'z' };
          if (t < TR.out) return { kind: 'bad' };
          return { kind: 'val', v: o.data };
        }
        if (t >= 0.1 && t < TW.end - 0.05) return { kind: 'val', v: o.data, from: 'cpu' };
        return { kind: 'z' };
      }

      /* ---------------------------------------------------------------- operations */
      function start(kind) {
        if (op) finish();
        const o = { kind, t: 0, addr, prevAddr, cs, data: kind === 'write' ? dataIn : mem[addr], applied: false, mode };
        op = o;
        demoT = -1;
        if (!loop.running) {
          if (EL.settings.get('motion') === 'reduced') {
            op.t = (kind === 'read' ? TR.end : TW.end) + 0.01;
            advance(0);
            loop.redraw();
          } else loop.play();
        }
      }
      function finish() {
        if (!op) return;
        op.t = (op.kind === 'read' ? TR.end : TW.end) + 0.01;
        advance(0);
      }
      function advance(dt) {
        if (demoT >= 0) {
          demoT += dt;
          if (demoT > 0.7) start('read');
        }
        if (flashT >= 0) {
          flashT += dt;
          if (flashT > 1.2) flashT = -1;
        }
        if (!op) return;
        op.t += dt;
        const t = op.t;
        if (op.kind === 'write' && !op.applied && t >= TW.flip) {
          op.applied = true;
          if (op.cs) {
            mem[op.addr] = op.data;
            writes++;
            lastWriteAddr = op.addr;
            flashT = 0;
          }
        }
        if (op.kind === 'read' && !op.applied && t >= TR.out) {
          op.applied = true;
          if (op.cs) {
            lastRead = op.data;
            lastReadAddr = op.addr;
            reads++;
          } else {
            lastRead = null;
            lastReadAddr = op.addr;
          }
        }
        if (t >= (op.kind === 'read' ? TR.end : TW.end)) {
          lastOp = op;
          prevAddr = op.addr;
          op = null;
          ctx.emit(state());
        }
      }

      /* ---------------------------------------------------------------- layout */
      const wideFor = (W) => W >= 820;
      const geoFor = (W) => (W < 560 ? GEO.narrow : GEO.wide);
      const heightFor = (W) => {
        if (wideFor(W)) return Math.round(Math.min(1.25, (W * 0.64) / GEO.wide.DW) * DH) + 8;
        const s = Math.min(1.2, (W - 8) / geoFor(W).DW);
        return Math.round(s * DH) + 196;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        c.clear();
        hits = [];
        const W = c.W;
        const wide = wideFor(W);
        G = geoFor(W);
        const narrow = G === GEO.narrow;
        const X0 = G.X0;
        const F = wide ? K.fit(W * 0.64, c.H, G.DW, DH, { max: 1.25, top: 4 }) : K.fit(W, c.H - 196, G.DW, DH, { max: 1.2, top: 2 });
        const s = F.s;
        const P = (x, y) => [F.X(x), F.Y(y)];
        const fs = (v) => Math.max(9.5, v * Math.min(1.12, s));
        const lw = (v) => v * Math.min(1.1, Math.max(0.75, s));
        const L = lay();
        const o = cur();
        const tt = op ? op.t : o ? 99 : 0;
        const live = !!op;
        const kind = o ? o.kind : null;
        const sel = live ? op.addr : addr;
        const selRow = rowOf(sel);
        const csOn = o ? o.cs : cs;
        const nR = rows();
        const nC = cols();
        const pin = pins(o, live ? tt : 99);
        const showAddr = live ? op.addr : addr;
        // progress values
        const T = kind === 'write' ? TW : TR;
        const pA = live ? prog(tt, 0, T.addr) : 1;
        const decBusy = live && tt >= T.addr && tt < T.dec && csOn ? (tt - T.addr) / (T.dec - T.addr) : -1;
        const pWL = !o ? 0 : !csOn ? 0 : live ? prog(tt, T.dec, T.wl) : 0;
        const wlOn = csOn && o && live && tt >= T.dec;
        const pBL = live && csOn ? (kind === 'read' ? prog(tt, TR.wl, TR.bl) : prog(tt, TW.drv, TW.bl)) : 0;
        const pMux = live && csOn && kind === 'read' ? prog(tt, TR.bl, TR.mux) : 0;
        const pOut = live && csOn && kind === 'read' ? prog(tt, TR.mux, TR.out) : 0;
        const pDin = live && kind === 'write' ? prog(tt, 0.08, TW.din) : 0;
        const pDrv = live && kind === 'write' && csOn ? prog(tt, TW.we, TW.drv) : 0;
        const addrBits = (a) => [(a >> 2) & 1, (a >> 1) & 1, a & 1];
        const oldBits = addrBits(live ? op.prevAddr : addr);
        const newBits = addrBits(showAddr);

        /* ---------- background panels */
        K.panel(g, F.X(X0 - 14), F.Y(Y0 - 22), (nC * colW() + 28) * s, (nR * rowH() + 30) * s, { r: 10, fill: K.rgba(t.digital, t.dark ? 0.06 : 0.035), stroke: K.rgba(t.digital, 0.3), dash: [4, 4] });
        D.label(g, nR + ' × ' + nC + ' cell array', F.X(X0 + (nC * colW()) / 2), F.Y(Y0 - 33), { align: 'center', size: fs(11), bold: true, color: t.muted });

        /* ---------- address pads and lines */
        const yAd = [94, 134, 174];
        const decX0 = G.decX0, decX1 = G.decX1;
        const pX = G.padX, lx0 = G.lineX0;
        const decTop = Y0 - 16, decBot = Y0 + nR * rowH() + 8;
        const drawLine = (pts, vOld, vNew, p, o2 = {}) => {
          const Pp = pts.map(([x, y]) => P(x, y));
          const Lp = D.pathLength(Pp);
          const w = lw(o2.w || 2.2);
          if (p >= 1) D.wire(g, Pp, { color: o2.col1 || K.lc(vNew), width: vNew ? w * 1.2 : w });
          else if (p <= 0) D.wire(g, Pp, { color: o2.col0 || K.lc(vOld), width: vOld ? w * 1.2 : w });
          else {
            D.wire(g, Pp, { color: o2.col0 || K.lc(vOld), width: vOld ? w * 1.2 : w });
            D.wire(g, K.sub(Pp, 0, p * Lp), { color: o2.col1 || K.lc(vNew), width: (vNew ? w * 1.2 : w) + 0.6 });
            const [fx, fy] = D.pointAt(Pp, p * Lp);
            g.save();
            g.shadowColor = t.glow;
            g.shadowBlur = 10;
            D.dot(g, fx, fy, lw(3.6), t.glow);
            g.restore();
          }
        };
        const nAd = mode === '2d' ? 2 : 3;
        for (let i = 0; i < 3; i++) {
          const y = yAd[i];
          if (i < nAd) drawLine([[lx0, y], [decX0, y]], oldBits[i], newBits[i], pA);
          else {
            // A0 → column multiplexers (2-D)
            const yS = L.yMux + 13;
            drawLine([[lx0, y], [G.a0X, y], [G.a0X, yS], [X0 + nC * colW() + 6, yS]], oldBits[i], newBits[i], pA);
          }
          const lab = 'A_{' + (2 - i) + '}';
          M.pad(g, F.X(pX), F.Y(y), lab, newBits[i], { size: 22 * Math.min(1.05, s), fs: fs(12), labelSize: fs(12.5), ring: !live });
          hits.push({ x: F.X(pX) - 30, y: F.Y(y) - 16, w: 46, h: 32, kind: 'addr', bit: 2 - i });
        }
        D.label(g, 'address', F.X(pX), F.Y(yAd[0] - 26), { align: 'center', size: fs(10.5), color: t.muted, bold: true });
        // CS̄ → decoder enable
        const csLvl = pin.CS;
        const decMid = (decX0 + decX1) / 2;
        drawLine([[lx0, 30], [decMid, 30], [decMid, decTop]], 1, csLvl, 1);
        M.pad(g, F.X(pX), F.Y(30), '~CS', csLvl, { size: 22 * Math.min(1.05, s), fs: fs(12), labelSize: fs(12) });
        hits.push({ x: F.X(pX) - 34, y: F.Y(30) - 16, w: 50, h: 32, kind: 'cs' });

        /* ---------- decoder */
        g.save();
        D.roundRect(g, F.X(decX0), F.Y(decTop), (decX1 - decX0) * s, (decBot - decTop) * s, 7 * s);
        g.fillStyle = decBusy >= 0 ? K.rgba(t.glow, 0.25 + 0.3 * Math.sin(decBusy * Math.PI)) : t.panel;
        g.fill();
        g.strokeStyle = csOn && o ? t.digital : t.ink;
        g.lineWidth = 1.8;
        g.stroke();
        g.restore();
        const dName = mode === '2d' ? '2-to-4' : '3-to-8';
        if (narrow) {
          g.save();
          g.translate(F.X(decMid), F.Y((decTop + decBot) / 2));
          g.rotate(-Math.PI / 2);
          D.label(g, dName + (mode === '2d' ? ' row decoder' : ' decoder'), 0, 0, { align: 'center', size: fs(10.5), bold: true, color: t.digital });
          g.restore();
        } else {
          D.label(g, dName, F.X(decMid), F.Y((decTop + decBot) / 2 - 9), { align: 'center', size: fs(10.5), bold: true, color: t.digital });
          D.label(g, mode === '2d' ? 'row dec.' : 'decoder', F.X(decMid), F.Y((decTop + decBot) / 2 + 7), { align: 'center', size: fs(9.5), color: t.muted });
        }
        D.label(g, 'EN', F.X(decMid), F.Y(decTop + 9), { align: 'center', size: fs(9), bold: true, color: t.muted });
        if (decBusy >= 0) K.ring(g, F.X(decX1 - 8), F.Y(decTop + 10), 5.5 * Math.min(1, s), decBusy);
        if (!csOn && o && live) D.label(g, 'disabled', F.X((decX0 + decX1) / 2), F.Y(decBot - 12), { align: 'center', size: fs(9.5), bold: true, color: t.bad });

        /* ---------- word lines */
        for (let r = 0; r < nR; r++) {
          const y = rowY(r);
          const x1 = X0 + nC * colW() + 4;
          const isSel = r === selRow && wlOn;
          const pts = [P(decX1, y), P(x1, y)];
          D.wire(g, pts, { color: K.rgba(t.low, 0.9), width: lw(1.6) });
          if (isSel) {
            const Lp = D.pathLength(pts);
            const part = K.sub(pts, 0, pWL * Lp);
            g.save();
            g.shadowColor = t.high;
            g.shadowBlur = 12;
            D.wire(g, part, { color: t.high, width: lw(3.4) });
            g.restore();
          }
          D.label(g, mode === '2d' && !narrow ? 'row ' + r : String(r), F.X(G.wlX), F.Y(y - 8), { align: 'center', size: fs(9.5), bold: isSel, color: isSel ? t.high : t.muted });
        }
        if (!narrow) D.label(g, 'word lines', F.X(G.wlX), F.Y(Y0 - 12), { align: 'center', size: fs(9.5), color: t.muted });

        /* ---------- bit lines (drawn before the cells) */
        const blCol = (cIdx) => {
          // bit of the selected row carried by column cIdx during a read
          const r = selRow;
          let w, b;
          if (mode === '2d') {
            w = r * 2 + (cIdx & 1);
            b = NB - 1 - (cIdx >> 1);
          } else {
            w = r;
            b = NB - 1 - cIdx;
          }
          return (mem[w] >> b) & 1;
        };
        const selCol = (cIdx) => (mode === '2d' ? (cIdx & 1) === (sel & 1) : true);
        for (let cI = 0; cI < nC; cI++) {
          const x = colX(cI);
          const yEnd = mode === '2d' ? L.yMux : L.yJ;
          const pts = [P(x, Y0 - 6), P(x, yEnd)];
          D.wire(g, pts, { color: K.rgba(t.muted, 0.55), width: lw(1.5) });
          if (pBL > 0 && csOn) {
            if (kind === 'read') {
              const v = blCol(cI);
              const a = P(x, rowY(selRow));
              const b2 = P(x, yEnd);
              const yy = a[1] + (b2[1] - a[1]) * pBL;
              D.wire(g, [a, [a[0], yy]], { color: K.lc(v), width: lw(v ? 3 : 2.4) });
            } else if (selCol(cI)) {
              // write drivers push from the bottom up to the selected row
              const bitIdx = mode === '2d' ? NB - 1 - (cI >> 1) : NB - 1 - cI;
              const v = (op ? op.data : dataIn) >> bitIdx & 1;
              const a = P(x, yEnd);
              const b2 = P(x, rowY(selRow));
              const yy = a[1] + (b2[1] - a[1]) * pBL;
              g.save();
              g.shadowColor = t.warn;
              g.shadowBlur = 8;
              D.wire(g, [a, [a[0], yy]], { color: K.lc(v), width: lw(v ? 3.4 : 2.8) });
              g.restore();
            }
          }
        }

        /* ---------- cells */
        const cw = colW() - 12;
        const ch = rowH() - 10;
        for (let w = 0; w < NW; w++) {
          for (let b = 0; b < NB; b++) {
            const cI = colOf(w, b);
            const r = rowOf(w);
            const x = colX(cI);
            const y = rowY(r);
            const v = (mem[w] >> b) & 1;
            const isSelW = w === sel && (live ? csOn && tt >= T.dec + 0.2 : true);
            const inRow = r === selRow && o && csOn && live && tt >= T.wl - 0.2;
            const flash = flashT >= 0 && w === lastWriteAddr ? Math.max(0, 1 - flashT / 1.2) : 0;
            g.save();
            D.roundRect(g, F.X(x - cw / 2), F.Y(y - ch / 2), cw * s, ch * s, 5 * s);
            g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.3 : 0.18) : t.panel;
            g.fill();
            if (flash > 0) {
              g.fillStyle = K.rgba(t.warn, 0.55 * flash);
              g.fill();
            }
            g.strokeStyle = isSelW ? t.accent : inRow ? K.rgba(t.high, 0.8) : t.line;
            g.lineWidth = isSelW ? 2.4 : 1.2;
            if (isSelW) {
              g.shadowColor = t.accent;
              g.shadowBlur = 8;
            }
            g.stroke();
            g.restore();
            const two = mode === '2d';
            D.label(g, String(v), F.X(x + (two ? 2 : 0)), F.Y(y + (two ? 4 : 1)), { align: 'center', size: fs(two ? 12 : 13), bold: true, mono: true, color: v ? t.high : t.muted });
            if (two) D.label(g, 'w' + w, F.X(x - cw / 2 + 1.5), F.Y(y - ch / 2 + 5), { size: Math.max(7.5, 8.5 * Math.min(1.1, s)), color: t.muted });
          }
          if (mode === '1d') {
            const y = rowY(w);
            D.label(g, '= ' + M.hex(mem[w]) + 'h', F.X(X0 + nC * colW() + 12), F.Y(y), { size: fs(10.5), mono: true, bold: w === sel, color: w === sel ? t.accent : t.muted });
          }
        }
        // column labels
        for (let b = 0; b < NB; b++) {
          D.label(g, 'D_{' + b + '}', F.X(bitX(b)), F.Y(Y0 - 12), { align: 'center', size: fs(10), bold: true, color: t.muted });
        }

        /* ---------- column multiplexers (2-D) */
        if (mode === '2d') {
          for (let b = 0; b < NB; b++) {
            const xa = colX(colOf(0, b));
            const xb = colX(colOf(1, b));
            const yT = L.yMux, yB = L.yMux + 26;
            g.save();
            g.beginPath();
            g.moveTo(F.X(xa - 10), F.Y(yT));
            g.lineTo(F.X(xb + 10), F.Y(yT));
            g.lineTo(F.X(xb - 2), F.Y(yB));
            g.lineTo(F.X(xa + 2), F.Y(yB));
            g.closePath();
            g.fillStyle = pMux > 0 || (kind === 'write' && pBL > 0) ? K.rgba(t.accent, t.dark ? 0.22 : 0.12) : t.panel;
            g.fill();
            g.strokeStyle = t.ink;
            g.lineWidth = 1.4;
            g.stroke();
            g.restore();
            // the selected path inside the mux
            const which = (live ? op.addr : addr) & 1;
            const xs = which ? xb : xa;
            const xm = (xa + xb) / 2;
            const act = (kind === 'read' && pMux > 0) || (kind === 'write' && pDrv > 0);
            D.wire(g, [P(xs, yT + 2), P(xm, yB - 2)], { color: act ? t.accent : K.rgba(t.muted, 0.7), width: lw(act ? 2.4 : 1.3), dash: act ? null : [3, 3] });
          }
          D.label(g, narrow ? 'col. mux' : 'column muxes', F.X(X0 - 14), F.Y(L.yMux + 4), { align: 'right', size: fs(9.5), color: t.muted });
        }

        /* ---------- per-bit I/O: sense amp, output buffer (OE̅), write buffer (WE̅) */
        const readEn = pin.OE === 0 && pin.CS === 0;
        const writeEn = pin.WE === 0 && pin.CS === 0;
        // enable lines
        drawLine([[lx0, L.yR], [X0 + nC * colW() - 4, L.yR]], 1, pin.OE, 1, { w: 1.8 });
        drawLine([[lx0, L.yW], [X0 + nC * colW() - 4, L.yW]], 1, pin.WE, 1, { w: 1.8 });
        M.pad(g, F.X(pX), F.Y(L.yR), '~OE', pin.OE, { size: 22 * Math.min(1.05, s), fs: fs(12), labelSize: fs(12) });
        M.pad(g, F.X(pX), F.Y(L.yW), '~WE', pin.WE, { size: 22 * Math.min(1.05, s), fs: fs(12), labelSize: fs(12) });
        const bus = busAt(o, live ? tt : 99);
        for (let b = 0; b < NB; b++) {
          const bx = bitX(b);
          const xr = bx - 10, xw = bx + 10;
          const vR = o && kind === 'read' ? (o.data >> b) & 1 : null;
          const vW = kind === 'write' ? ((op ? op.data : o.data) >> b) & 1 : null;
          // vertical stubs: junction → SA → read buffer → join; join ← write buffer ← junction
          D.wire(g, [P(bx, L.yJ), P(bx, L.yJ + 6)], { color: K.rgba(t.muted, 0.7), width: lw(1.5) });
          D.wire(g, [P(xr, L.yJ + 6), P(xw, L.yJ + 6)], { color: K.rgba(t.muted, 0.7), width: lw(1.5) });
          const readCol = pOut > 0 ? K.lc(vR) : K.rgba(t.muted, 0.7);
          D.wire(g, [P(xr, L.yJ + 6), P(xr, L.ySA - 9)], { color: pMux > 0 || (mode === '1d' && pBL >= 1) ? K.lc(vR) : K.rgba(t.muted, 0.7), width: lw(1.6) });
          // sense amp (small triangle pointing down)
          g.save();
          g.beginPath();
          g.moveTo(F.X(xr - 8), F.Y(L.ySA - 9));
          g.lineTo(F.X(xr + 8), F.Y(L.ySA - 9));
          g.lineTo(F.X(xr), F.Y(L.ySA + 7));
          g.closePath();
          const saFire = kind === 'read' && live && tt >= TR.bl && tt < TR.out + 0.4;
          g.fillStyle = saFire ? K.rgba(t.glow, 0.45) : t.panel;
          g.fill();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.3;
          g.stroke();
          g.restore();
          // SA → read buffer
          const yRB = L.yR;
          const pSeg1 = prog(pOut, 0, 0.45);
          const pSeg2 = prog(pOut, 0.55, 1);
          D.wire(g, [P(xr, L.ySA + 7), P(xr, yRB - 8)], { color: pSeg1 > 0 ? readCol : K.rgba(t.muted, 0.7), width: lw(1.6) });
          D.wire(g, [P(xr, yRB + 8), P(xr, L.yJ2), P(bx, L.yJ2)], { color: pSeg2 > 0 && readEn ? readCol : K.rgba(t.muted, 0.7), width: lw(1.6) });
          M.tristate(g, F.X(xr), F.Y(yRB), 16 * Math.min(1.1, s), readEn, 'down');
          // write path: join → write buffer (up) → SA level → junction
          const wCol = (p) => (p > 0 ? K.lc(vW) : K.rgba(t.muted, 0.7));
          D.wire(g, [P(bx, L.yJ2), P(xw, L.yJ2), P(xw, L.yW + 8)], { color: wCol(pDin), width: lw(1.6) });
          D.wire(g, [P(xw, L.yW - 8), P(xw, L.yJ + 6)], { color: wCol(pDrv), width: lw(1.6) });
          M.tristate(g, F.X(xw), F.Y(L.yW), 16 * Math.min(1.1, s), writeEn, 'up');
          // data pin
          D.wire(g, [P(bx, L.yJ2), P(bx, L.yD - 12)], { color: bus.kind === 'val' ? K.lc((bus.v >> b) & 1) : K.rgba(t.muted, 0.7), width: lw(1.8) });
          D.dot(g, F.X(bx), F.Y(L.yJ2), 2.6 * Math.min(1, s), t.ink);
          const pv = bus.kind === 'val' ? (bus.v >> b) & 1 : null;
          if (bus.kind === 'bad') {
            K.panel(g, F.X(bx) - 11 * Math.min(1.05, s), F.Y(L.yD) - 11 * Math.min(1.05, s), 22 * Math.min(1.05, s), 22 * Math.min(1.05, s), { r: 5, fill: K.rgba(t.warn, 0.15), stroke: t.warn });
            D.label(g, '?', F.X(bx), F.Y(L.yD + 0.5), { align: 'center', size: fs(13), bold: true, mono: true, color: t.warn });
            D.label(g, 'D_{' + b + '}', F.X(bx), F.Y(L.yD + 21), { align: 'center', size: fs(11), bold: true });
          } else M.pad(g, F.X(bx), F.Y(L.yD), 'D_{' + b + '}', pv, { size: 22 * Math.min(1.05, s), fs: fs(12), labelSize: fs(11), side: 'below' });
        }
        D.label(g, 'sense amps', F.X(X0 - 16), F.Y(L.ySA), { align: 'right', size: fs(9.5), color: t.muted });
        // data-bus arrow and caption
        const dirTxt = bus.kind === 'z' ? 'data bus: Z (no driver)' : bus.from === 'cpu' ? 'processor drives the bus ↑' : bus.kind === 'bad' ? 'outputs on, data not valid yet' : 'memory drives the bus ↓';
        D.label(g, dirTxt, F.X(X0 + (nC * colW()) / 2), F.Y(L.yD + 40), { align: 'center', size: fs(10), bold: bus.kind !== 'z', color: bus.kind === 'z' ? t.muted : bus.kind === 'bad' ? t.warn : t.digital });

        /* ---------- processor side: data to write, last read */
        const yP = L.yD - 2;
        D.label(g, 'write data', F.X(narrow ? 6 : 14), F.Y(yP - 14), { size: fs(9.5), bold: true, color: t.muted });
        for (let b = 0; b < NB; b++) {
          const x = (narrow ? 6 : 14) + 6 + (NB - 1 - b) * G.wB;
          const v = (dataIn >> b) & 1;
          const sz = 18 * Math.min(1.05, s);
          K.pad(g, F.X(x + 3), F.Y(yP + 6), '', v, { size: sz, fs: fs(11), ring: true });
          hits.push({ x: F.X(x + 3) - 12, y: F.Y(yP + 6) - 14, w: 24, h: 28, kind: 'din', bit: b });
        }
        const rdTxt = lastRead == null ? (lastReadAddr != null ? 'read: Z (not selected)' : 'read: —') : 'read [' + lastReadAddr + '] = ' + M.bin(lastRead, 4);
        D.label(g, rdTxt, F.X(narrow ? 6 : 14), F.Y(yP + 30), { size: fs(9.5), mono: true, bold: lastRead != null, color: lastRead != null ? t.good : t.muted });

        /* ---------- timing strip */
        const strip = wide
          ? { x: W * 0.64 + 6, y: 10, w: W * 0.36 - 12, h: Math.min(260, c.H - 20) }
          : { x: 6, y: c.H - 190, w: W - 12, h: 184 };
        drawStrip(strip, o, live ? tt : null);
        if (wide && c.H - strip.h - 30 > 150) drawSteps({ x: strip.x, y: strip.y + strip.h + 10, w: strip.w, h: Math.min(230, c.H - strip.h - 30) }, o, live ? tt : null);
      }

      function drawSteps(r, o, now) {
        const t = ctx.theme();
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const kind = o ? o.kind : 'read';
        const T = kind === 'write' ? TW : TR;
        const twoD = (o ? o.mode : mode) === '2d';
        const list = kind === 'write'
          ? [['Address decoded', T.dec], ['Word line rises', T.wl], ['$\\overline{WE}$ = 0: drivers force the bit lines', T.bl], ['Cells of the word flip', T.flash], ['$\\overline{WE}$ = 1: write ends', T.weOff]]
          : [['Address decoded', T.dec], ['Word line rises', T.wl], ['Cells drive the bit lines', T.bl], [twoD ? 'Column muxes pick the word' : 'Sense amps resolve the bits', T.mux], ['Output buffers drive the bus', T.out]];
        D.label(g, (o ? (kind === 'read' ? 'Read' : 'Write') + ' cycle' : 'Read cycle') + ' step by step', r.x + 10, r.y + 14, { size: 11, bold: true, color: t.muted });
        const rh = Math.min(34, (r.h - 30) / list.length);
        list.forEach(([txt, tEnd], k) => {
          const y = r.y + 34 + k * rh;
          const tStart = k ? list[k - 1][1] : 0;
          const done = o && o.cs !== false && (now == null || now >= tEnd);
          const active = o && o.cs !== false && now != null && now >= tStart && now < tEnd;
          const col = done ? t.good : active ? t.accent : t.muted;
          g.save();
          g.beginPath();
          g.arc(r.x + 20, y, 8, 0, Math.PI * 2);
          g.fillStyle = done ? K.rgba(t.good, 0.18) : active ? K.rgba(t.accent, 0.18) : t.panel;
          g.fill();
          g.strokeStyle = col;
          g.lineWidth = 1.5;
          g.stroke();
          g.restore();
          D.label(g, done ? '✓' : String(k + 1), r.x + 20, y + 0.5, { align: 'center', size: 10, bold: true, color: col });
          const plain = txt.replace(/\$\\overline\{(\w+)\}\$/g, '~$1');
          const parts = plain.split(/(~\w+)/).filter(Boolean);
          let x = r.x + 36;
          parts.forEach((pt) => {
            x += (pt[0] === '~' ? K.lbl(g, pt, x, y, { size: 11, bold: active, color: active ? t.ink : done ? t.ink : t.muted }) : D.label(g, pt, x, y, { size: 11, bold: active, color: active ? t.ink : done ? t.ink : t.muted }));
          });
        });
        if (o && !o.cs) D.label(g, 'chip not selected: nothing happens', r.x + 10, r.y + r.h - 12, { size: 10.5, bold: true, color: t.bad });
      }

      function drawStrip(r, o, now) {
        const t = ctx.theme();
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const lw = 46;
        const x0 = r.x + lw, x1 = r.x + r.w - 8;
        const head = 20;
        D.label(g, o ? (o.kind === 'read' ? 'last cycle: read' : 'last cycle: write') + ' at address ' + o.addr : 'pins of the chip (no cycle yet)', r.x + 8, r.y + 12, { size: 10.5, bold: true, color: t.muted });
        const T = o && o.kind === 'write' ? TW : TR;
        const t0 = -0.3, t1 = (o ? T.end : TR.end) + 0.2;
        const X = (v) => x0 + ((v - t0) / (t1 - t0)) * (x1 - x0);
        const names = ['ADDR', '~CS', '~OE', '~WE', 'DATA'];
        const rh = (r.h - head - 22) / names.length;
        const top = (k) => r.y + head + k * rh + rh * 0.22;
        const bot = (k) => r.y + head + (k + 1) * rh - rh * 0.22;
        names.forEach((n, k) => K.lbl(g, n, r.x + 8, (top(k) + bot(k)) / 2, { size: 10.5, bold: true, mono: true, color: k === 4 ? t.digital : t.ink }));
        const tEnd = now == null ? t1 : Math.min(t1, now);
        g.save();
        g.beginPath();
        g.rect(x0 - 1, r.y, X(tEnd) - x0 + 2, r.h);
        g.clip();
        if (!o) {
          M.busSeg(g, X(t0) - 6, X(t1) + 6, top(0), bot(0), M.bin(addr, 3), t.ink, { size: 10 });
          [1, 2, 3].forEach((k) => M.logicRow(g, X, t0, t1, [[t0, 1]], top(k), bot(k), t.muted));
          M.zLine(g, X(t0), X(t1), top(4), bot(4), t.muted);
        } else {
          M.busSeg(g, X(t0) - 6, X(0), top(0), bot(0), M.bin(o.prevAddr, 3), t.muted, { size: 10 });
          M.busSeg(g, X(0), X(t1) + 6, top(0), bot(0), M.bin(o.addr, 3), t.ink, { size: 10, open: true });
          const csCh = o.cs ? [[t0, 1], [0.05, 0], [o.kind === 'read' ? TR.csOff : TW.csOff, 1]] : [[t0, 1]];
          const oeCh = o.kind === 'read' ? [[t0, 1], [TR.oe, 0], [TR.oeOff, 1]] : [[t0, 1]];
          const weCh = o.kind === 'write' ? [[t0, 1], [TW.we, 0], [TW.weOff, 1]] : [[t0, 1]];
          M.logicRow(g, X, t0, t1, csCh, top(1), bot(1), t.warn);
          M.logicRow(g, X, t0, t1, oeCh, top(2), bot(2), t.accent);
          M.logicRow(g, X, t0, t1, weCh, top(3), bot(3), t.bad);
          // data row
          if (o.kind === 'read') {
            if (o.cs) {
              M.zLine(g, X(t0), X(TR.oe), top(4), bot(4), t.muted);
              M.busSeg(g, X(TR.oe), X(TR.out), top(4), bot(4), '', t.warn, { hatch: t.warn });
              M.busSeg(g, X(TR.out), X(TR.oeOff), top(4), bot(4), M.bin(o.data, 4), t.digital, { size: 10 });
              M.zLine(g, X(TR.oeOff), X(t1), top(4), bot(4), t.muted);
            } else M.zLine(g, X(t0), X(t1), top(4), bot(4), t.muted);
          } else {
            M.zLine(g, X(t0), X(0.1), top(4), bot(4), t.muted);
            M.busSeg(g, X(0.1), X(TW.end - 0.05), top(4), bot(4), M.bin(o.data, 4), t.digital, { size: 10 });
            M.zLine(g, X(TW.end - 0.05), X(t1), top(4), bot(4), t.muted);
          }
        }
        g.restore();
        // annotations under the rows
        const yA = r.y + r.h - 12;
        if (o && o.kind === 'read' && o.cs) {
          const R2 = EL.regKit;
          if (R2 && (now == null || now >= TR.out)) R2.bracket(g, X(0), X(TR.out), yA, 'access time', { color: t.digital, size: 9.5 });
        } else if (o && o.kind === 'write' && o.cs && (now == null || now >= TW.weOff)) {
          const R2 = EL.regKit;
          if (R2) R2.bracket(g, X(TW.we), X(TW.weOff), yA, 'write pulse', { color: t.bad, size: 9.5 });
        }
        if (now != null) {
          g.strokeStyle = t.accent;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(X(now), r.y + head - 4);
          g.lineTo(X(now), r.y + r.h - 22);
          g.stroke();
        }
      }

      /* ---------------------------------------------------------------- narration */
      function narrate() {
        const o = cur();
        if (!o) {
          say('Each row of cells is one **word**. Choose an address and start a **read** or a **write** cycle; the decoder will light exactly one word line.');
          return;
        }
        const tt = op ? op.t : 99;
        const a = o.addr;
        const ab = M.bin(a, 3);
        if (!o.cs) {
          say('$\\overline{CS} = 1$: the chip is **not selected**. The decoder is disabled, so no word line rises, and the output buffers stay off — the data pins float in the high-impedance state **Z**, leaving the bus free for another chip.');
          return;
        }
        const T = o.kind === 'write' ? TW : TR;
        if (o.mode === '2d' && tt < T.dec) {
          say('Address ' + ab + ': $A_2A_1$ = ' + ab.slice(0, 2) + ' go to the **row decoder**, $A_0$ = ' + ab[2] + ' goes to the **column multiplexers**.');
          return;
        }
        if (tt < T.addr) return say('The address ' + ab + ' (= ' + a + ') travels to the decoder; $\\overline{CS} = 0$ enables it.');
        if (tt < T.dec) return say('The decoder works out which of its ' + (o.mode === '2d' ? 4 : 8) + ' outputs to raise — exactly one, number ' + (o.mode === '2d' ? a >> 1 : a) + '.');
        if (o.kind === 'read') {
          if (tt < TR.wl) return say('The **word line** of ' + (o.mode === '2d' ? 'row ' + (a >> 1) : 'word ' + a) + ' rises and connects every cell of that row to its **bit line**. $\\overline{OE} = 0$ has turned the output buffers on, but the data is not valid yet (hatched in the timing strip).');
          if (tt < TR.bl) return say('The selected cells drive their bit lines. All other rows stay disconnected because their word lines are low.');
          if (tt < TR.mux) return say(o.mode === '2d' ? 'The whole row has been read — ' + 8 + ' bits. The column multiplexers, steered by $A_0$ = ' + ab[2] + ', pass on only the 4 bits of word ' + a + '.' : 'The **sense amplifiers** turn the small bit-line signals into clean logic levels.');
          if (tt < TR.out) return say('The tri-state output buffers drive the data pins. The time from a new address to valid data is the **access time**.');
          return say('Read complete: word ' + a + ' = **' + M.bin(o.data, 4) + '** (' + M.hex(o.data) + 'h). Reading does not change the stored word. Then $\\overline{OE}$ and $\\overline{CS}$ return to 1 and the bus floats again.');
        }
        if (tt < TW.wl) return say('The processor puts the data ' + M.bin(o.data, 4) + ' on the bus; the **word line** of ' + (o.mode === '2d' ? 'row ' + (a >> 1) : 'word ' + a) + ' rises.');
        if (tt < TW.bl) return say('$\\overline{WE} = 0$ turns on the **write drivers**. They are much stronger than the cells and force the bit lines' + (o.mode === '2d' ? ' of the columns chosen by $A_0$' : '') + ' to the new values.');
        if (tt < TW.weOff) return say('The cells of word ' + a + ' are overpowered and flip to **' + M.bin(o.data, 4) + '**. The other words keep their bits.');
        return say('Write complete: word ' + a + ' now holds ' + M.bin(o.data, 4) + ' (' + M.hex(o.data) + 'h). The data must stay stable until $\\overline{WE}$ returns to 1.');
      }

      /* ---------------------------------------------------------------- controls */
      const roA = ctx.readout('Address');
      const roD = ctx.readout('Data bus', { color: 'var(--digital)' });
      const roO = ctx.readout('Cycle');
      const loop = ctx.loop((dt) => {
        advance(dt);
        draw();
        narrate();
        const st = state();
        roA.set(st.address + ' = ' + st.addressBin);
        roD.set(st.dataBus);
        const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
        roO.set(st.operation === 'idle' ? (reads + writes ? 'idle (' + pl(reads, 'read') + ', ' + pl(writes, 'write') + ')' : 'idle') : st.operation + ' …');
        if (op) ctx.emit(st);
      });
      ctx.playbar(loop, { reset: () => { op = null; lastOp = null; flashT = -1; } });
      const gA = ctx.group('Address and data');
      const slA = ctx.slider({ label: 'Address', min: 0, max: NW - 1, step: 1, value: addr, fmt: (v) => v + ' = ' + M.bin(v, 3), group: gA, onInput: (v) => setAddr(v) });
      const slD = ctx.slider({ label: 'Data to write', min: 0, max: 15, step: 1, value: dataIn, fmt: (v) => M.bin(v, 4) + ' = ' + M.hex(v) + 'h', group: gA, onInput: (v) => { dataIn = v; loop.redraw(); ctx.emit(state()); } });
      const gC = ctx.group('Cycle');
      ctx.button('Read cycle', () => start('read'), 'small', null, gC);
      ctx.button('Write cycle', () => start('write'), 'small', null, gC);
      const tgCS = ctx.toggle({ label: 'Chip selected ($\\overline{CS} = 0$)', value: cs, group: gC, onChange: (v) => { cs = v; loop.redraw(); ctx.emit(state()); } });
      const segM = ctx.segmented({ label: 'Organisation', options: [['1d', '1-D: 8 rows × 4'], ['2d', '2-D: 4 rows × 8']], value: mode, onChange: (v) => setMode(v) });

      function setAddr(v) {
        if (op) finish();
        prevAddr = addr;
        addr = Math.max(0, Math.min(NW - 1, v | 0));
        slA.set(addr);
        loop.redraw();
        ctx.emit(state());
      }
      function setMode(v) {
        if (op) finish();
        mode = v === '2d' ? '2d' : '1d';
        segM.set(mode);
        lastOp = null;
        loop.redraw();
        ctx.emit(state());
      }

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = EL.logic2Kit.hit(hits, p);
        if (!hh) return;
        if (hh.kind === 'addr') setAddr(addr ^ (1 << hh.bit));
        else if (hh.kind === 'din') {
          dataIn ^= 1 << hh.bit;
          slD.set(dataIn);
        } else if (hh.kind === 'cs') {
          cs = !cs;
          tgCS.input.checked = cs;
        }
        loop.redraw();
        ctx.emit(state());
      });
      EL.logic2Kit.hover(c, () => hits);
      ctx.onSettings(() => loop.redraw());

      function state() {
        const o = cur();
        const tt = op ? op.t : 99;
        const pin = pins(op, tt);
        const bus = op ? busAt(op, tt) : { kind: 'z' };
        const phase = !op ? 'idle' : op.t < (op.kind === 'write' ? TW.dec : TR.dec) ? 'decode' : op.kind === 'read' ? (op.t < TR.out ? 'access' : 'done') : op.t < TW.flip ? 'drive' : 'done';
        return {
          address: addr, addressBin: M.bin(addr, 3), dataIn, dataInBin: M.bin(dataIn, 4), mode, cs,
          operation: op ? op.kind : 'idle', busy: !!op, phase,
          CS: pin.CS, OE: pin.OE, WE: pin.WE,
          dataBus: bus.kind === 'z' ? 'Z' : bus.kind === 'bad' ? '????' : M.bin(bus.v, 4), data: bus.kind === 'val' ? bus.v : null,
          lastRead, lastReadAddr, lastWriteAddr, reads, writes,
          lastKind: o ? o.kind : null, lastCS: o ? o.cs : null,
          contents: mem.slice(), contentsHex: mem.map((v) => M.hex(v)).join(''),
          wordLines: rows(), decoderInputs: mode === '2d' ? 2 : 3, columns: cols(),
        };
      }

      return {
        state,
        set(p) {
          if (p.reset) {
            op = null;
            lastOp = null;
            reads = 0;
            writes = 0;
            lastRead = null;
            lastReadAddr = null;
            lastWriteAddr = null;
          }
          if (p.mode) setMode(p.mode);
          if (p.contents && p.contents.length === NW) p.contents.forEach((v, i) => (mem[i] = v & 15));
          if (p.cs != null) {
            if (op) finish();
            cs = !!p.cs;
            tgCS.input.checked = cs;
          }
          if (p.address != null) setAddr(p.address);
          if (p.dataIn != null) {
            dataIn = p.dataIn & 15;
            slD.set(dataIn);
          }
          if (p.op === 'read' || p.op === 'write') {
            start(p.op);
            if (p.instant) finish();
          }
          loop.redraw();
          ctx.emit(state());
        },
        destroy() {},
      };
    },
  });
})();
