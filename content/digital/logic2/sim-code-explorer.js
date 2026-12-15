/* Sim: code-explorer (interactive) — one number in binary, Gray code, BCD, excess-3 and ASCII,
 * a parity bit that catches a flipped bit, and a two-digit BCD adder with the +6 correction.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const L2 = EL.logic2Kit;

  EL.sim('code-explorer', {
    title: 'Code explorer: binary, Gray, BCD, excess-3, ASCII and parity',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'numbers',
    description: 'See one number written in five different codes, add a parity bit and corrupt bits on the way, or add two BCD numbers and watch the +6 correction fix every digit that goes past 9.',
    howto:
      '* **Codes**: pick a number from 0 to 99. Each Gray bit is the XOR of two neighbouring binary bits (the lines show which). BCD and excess-3 code each decimal digit separately; ASCII stores the *characters* “4”, “7”.\n' +
      '* **Parity**: choose even or odd parity, then flip one or two bits “in transit”. One flipped bit is always caught; two cancel out.\n' +
      '* **BCD addition**: each digit goes through a 4-bit binary adder. If the result Z is more than 9, the circuit adds 6 (0110) and passes a carry to the next digit.',
    defaults: { mode: 'codes', value: 47, X: 47, Y: 38, parity: 'even' },
    create(root, params, ctx) {
      let mode = params.mode === 'bcd' ? 'bcd' : 'codes';
      let value = Math.max(0, Math.min(99, Math.round(params.value == null ? 47 : params.value)));
      let X = Math.max(0, Math.min(99, Math.round(params.X == null ? 47 : params.X)));
      let Y = Math.max(0, Math.min(99, Math.round(params.Y == null ? 38 : params.Y)));
      let pk = params.parity === 'odd' ? 'odd' : 'even';
      let flips = []; // bit positions flipped in the received word (0 = parity bit … 7 = MSB)
      const say = K.narrator(ctx);

      const narrow = (w) => w < 560;
      const SW = 300;
      const bcdScale = (w) => (narrow(w) ? Math.min(1.1, (w - 16) / SW) : Math.min(1.15, (w - 40) / (2 * SW + 30)));
      const heightFor = (w) => {
        if (mode === 'codes') return narrow(w) ? 466 : 440;
        const s = bcdScale(w);
        return narrow(w) ? 8 + 2 * 290 * s + 112 : 8 + 286 * s + 112;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      /* ------------------------------------------------------- codes view */
      function sent() {
        // 7 data bits + parity bit in the least significant place: d6 … d0 p
        return (value << 1) | L2.parityBit(value, pk);
      }
      function received() {
        let w = sent();
        flips.forEach((b) => (w ^= 1 << b));
        return w;
      }

      function drawCodes() {
        const t = ctx.theme();
        const W = c.W;
        const nar = narrow(W);
        const lw = nar ? 86 : 150;
        const s = nar ? 19 : 24;
        const x0 = lw + (nar ? 4 : 20);
        // side notes: the first wording that fits between the bits and the right edge (none on a narrow canvas)
        const side = (texts, x, y) => {
          if (nar) return;
          g.save();
          g.font = '12px ' + t.font;
          const fit = texts.find((txt) => g.measureText(txt).width <= W - x - 8);
          g.restore();
          if (fit) D.label(g, fit, x, y, { size: 12, color: t.muted });
        };
        const rowLabel = (txt, sub, y) => {
          D.label(g, txt, 12, y - (sub ? 7 : 0), { size: nar ? 12 : 13.5, bold: true, color: t.ink });
          if (sub) D.label(g, sub, 12, y + 9, { size: nar ? 10 : 11, color: t.muted });
        };
        const d = L2.digits(value, 2);
        let y = 30;
        // decimal
        rowLabel('Decimal', null, y);
        D.label(g, String(value), x0, y, { size: 26, bold: true, mono: true, color: t.accent });
        D.label(g, 'digits ' + d[0] + ' and ' + d[1], x0 + 50, y + 2, { size: 12, color: t.muted });
        // binary + parity
        y += nar ? 52 : 54;
        const b7 = L2.bits(value, 7);
        rowLabel('Binary', nar ? '7 bits' : '7 bits, place values', y);
        const rb = L2.bitRow(g, x0, y, b7, { size: s });
        if (!nar) {
          [64, 32, 16, 8, 4, 2, 1].forEach((pv, i) => D.label(g, String(pv), rb.centers[i][0], y - s / 2 - 8, { align: 'center', size: 9.5, color: t.muted, mono: true }));
        }
        const pb = L2.parityBit(value, pk);
        const px = x0 + rb.w + (nar ? 10 : 16);
        L2.bitRow(g, px, y, String(pb), { size: s, color: () => t.warn, fill: () => L2.rgba(t.warn, t.dark ? 0.2 : 0.12) });
        D.label(g, 'P', px + s / 2, y - s / 2 - 8, { align: 'center', size: 10.5, bold: true, color: t.warn });
        side([pk + ' parity: ' + L2.popcount(value) + ' ones in the data → P = ' + pb, pk + ' parity: P = ' + pb], px + s + 12, y);
        // gray with XOR connectors
        const yg = y + (nar ? 52 : 58);
        const gr = L2.bits(L2.gray(value), 7);
        rowLabel('Gray code', nar ? 'XOR pairs' : 'XOR of neighbours', yg);
        const rg = L2.bitRow(g, x0, yg, gr, { size: s, color: (k, bit) => (bit ? t.field : t.muted), fill: (k, bit) => (bit ? L2.rgba(t.field, t.dark ? 0.22 : 0.12) : t.panel) });
        g.save();
        g.strokeStyle = L2.rgba(t.field, 0.55);
        g.lineWidth = 1.3;
        for (let i = 0; i < 7; i++) {
          const [gx] = rg.centers[i];
          const top = y + s / 2 + 1;
          const bot = yg - s / 2 - 1;
          const mid = (top + bot) / 2 + 3;
          g.beginPath();
          g.moveTo(rb.centers[i][0], top);
          g.lineTo(gx, mid);
          if (i > 0) {
            g.moveTo(rb.centers[i - 1][0], top);
            g.lineTo(gx, mid);
          }
          g.lineTo(gx, bot);
          g.stroke();
          if (i > 0) {
            g.fillStyle = t.simBg;
            g.beginPath();
            g.arc(gx, mid, 4.5, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.beginPath();
            g.moveTo(gx - 4.5, mid);
            g.lineTo(gx + 4.5, mid);
            g.moveTo(gx, mid - 4.5);
            g.lineTo(gx, mid + 4.5);
            g.stroke();
          }
        }
        g.restore();
        side(['the MSB is copied; every other bit is the XOR of two neighbours', 'MSB copied; the rest: XOR of two neighbours', 'XOR of neighbouring bits'], x0 + rg.w + 16, yg);
        // BCD and excess-3
        const yb = yg + (nar ? 50 : 52);
        const bcd = L2.bcd(value, 2);
        rowLabel('BCD (8421)', nar ? 'per digit' : 'one nibble per digit', yb);
        const rbcd = L2.bitRow(g, x0, yb, bcd, { size: s });
        d.forEach((dg, k) => D.label(g, String(dg), (rbcd.centers[k * 4][0] + rbcd.centers[k * 4 + 3][0]) / 2, yb - s / 2 - 8, { align: 'center', size: 11, bold: true, color: t.accent }));
        side(['unused codes 1010 … 1111 never appear', '1010 … 1111 are never used'], x0 + rbcd.w + 16, yb);
        const yx = yb + (nar ? 44 : 46);
        const x3 = L2.xs3(value, 2);
        rowLabel('Excess-3', 'digit + 3', yx);
        const rx = L2.bitRow(g, x0, yx, x3, { size: s, color: (k, bit) => (bit ? t.analog : t.muted), fill: (k, bit) => (bit ? L2.rgba(t.analog, t.dark ? 0.22 : 0.12) : t.panel) });
        side(['9’s complement = invert every bit', 'inverted = 9’s complement'], x0 + rx.w + 16, yx);
        // ASCII
        const ya = yx + (nar ? 50 : 52);
        rowLabel('ASCII text', nar ? 'P + 7 bits' : 'two characters, P + 7 bits', ya);
        const ss = nar ? Math.max(11, Math.min(20, (W - x0 - 8 - 40) / 17.8)) : 20;
        let ax = x0;
        d.forEach((dg, k) => {
          const code = 48 + dg;
          const p = L2.parityBit(code, pk);
          const txt = String(p) + ' ' + L2.bits(code, 7).replace(/^(\d{3})/, '$1 ');
          const r = L2.bitRow(g, ax, ya, txt, { size: ss, gap: 2, color: (i, bit) => (i === 0 ? t.warn : bit ? t.high : t.muted), fill: (i, bit) => (i === 0 ? L2.rgba(t.warn, 0.12) : bit ? L2.rgba(t.high, t.dark ? 0.2 : 0.12) : t.panel) });
          D.label(g, '‘' + dg + '’ = 0x' + code.toString(16).toUpperCase(), ax + r.w / 2, ya - ss / 2 - 9, { align: 'center', size: 11, bold: true, color: t.accent, mono: true });
          ax += r.w + (nar ? 10 : 18);
        });
        // parity transmission panel
        const py = ya + (nar ? 40 : 44);
        const ph = c.H - py - 8;
        K.panel(g, 8, py, W - 16, ph, { r: 9 });
        D.label(g, 'Send the binary word with its parity bit', 18, py + 15, { size: 12, bold: true, color: t.ink });
        const sw = L2.bits(sent(), 8);
        const rw = L2.bits(received(), 8);
        const s2 = nar ? 17 : 20;
        const lx = nar ? 18 : 24;
        const bx = lx + (nar ? 70 : 86);
        const y1 = py + 42, y2 = py + 42 + s2 + 14;
        D.label(g, 'Sent', lx, y1, { size: 12, color: t.muted, bold: true });
        D.label(g, 'Received', lx, y2, { size: 12, color: t.muted, bold: true });
        const sp = sw.slice(0, 7) + ' ' + sw.slice(7);
        const rp = rw.slice(0, 7) + ' ' + rw.slice(7);
        L2.bitRow(g, bx, y1, sp, { size: s2, color: (i, bit) => (i === 7 ? t.warn : bit ? t.high : t.muted) });
        const flippedIdx = flips.map((b) => 7 - b);
        L2.bitRow(g, bx, y2, rp, {
          size: s2,
          hi: flippedIdx,
          hiColor: t.bad,
          color: (i, bit) => (flippedIdx.includes(i) ? t.bad : i === 7 ? t.warn : bit ? t.high : t.muted),
          fill: (i, bit) => (flippedIdx.includes(i) ? L2.rgba(t.bad, 0.16) : bit ? L2.rgba(t.high, t.dark ? 0.2 : 0.12) : t.panel),
        });
        const ones = L2.popcount(received());
        const okPar = pk === 'even' ? ones % 2 === 0 : ones % 2 === 1;
        let verdict, vcol;
        if (okPar && flips.length === 0) [verdict, vcol] = ['parity OK — no error', t.good];
        else if (!okPar) [verdict, vcol] = ['ERROR DETECTED', t.bad];
        else [verdict, vcol] = ['parity OK — but the word is WRONG!', t.warn];
        const vx = nar ? lx : bx + L2.bitRowWidth(sp, { size: s2 }) + 24;
        const vy = nar ? y2 + 34 : (y1 + y2) / 2;
        D.label(g, ones + ' ones received (' + pk + ' parity expected)', vx, vy - (nar ? 0 : 10), { size: 12, color: t.muted });
        K.tag(g, verdict, vx, vy + (nar ? 20 : 12), vcol, { size: 12 });
        return { okPar, ones };
      }

      /* ------------------------------------------------------- BCD adder view */
      function stage(ox, oy, s, xd, yd, cin, title) {
        const t = ctx.theme();
        const P = (x, y) => [ox + x * s, oy + y * s];
        const L = (txt, x, y, o) => D.label(g, txt, ...P(x, y), Object.assign({ size: 12 }, o || {}));
        const box = (x, y, w, h, fill, stroke) => {
          const [bx, by] = P(x, y);
          g.save();
          D.roundRect(g, bx, by, w * s, h * s, 8);
          g.fillStyle = fill;
          g.fill();
          g.strokeStyle = stroke;
          g.lineWidth = 1.6;
          g.stroke();
          g.restore();
        };
        const arrow = (x1, y1, x2, y2, col) => D.arrow(g, ...P(x1, y1), ...P(x2, y2), { color: col || t.ink, width: 1.8, head: 7 });
        const Z = xd + yd + cin;
        const corr = Z > 9;
        const S = corr ? (Z + 6) & 15 : Z;
        const bs = 19 * Math.min(1, s * 1.05);
        L(title, SW / 2, 8, { align: 'center', bold: true, color: t.muted, size: 12 });
        // inputs
        L('X: ' + xd, 78, 26, { align: 'center', bold: true, color: t.accent });
        L('Y: ' + yd, 222, 26, { align: 'center', bold: true, color: t.accent });
        L2.bitRow(g, ...P(78, 46), L2.bits(xd, 4), { size: bs, align: 'center' });
        L2.bitRow(g, ...P(222, 46), L2.bits(yd, 4), { size: bs, align: 'center' });
        arrow(78, 58, 78, 76);
        arrow(222, 58, 222, 76);
        // carry in
        D.wire(g, [P(SW - 2, 92), P(SW - 28, 92)], { color: cin ? t.high : t.low, width: 2.2 });
        arrow(SW - 26, 92, SW - 32, 92, cin ? t.high : t.low);
        box(24, 76, SW - 56, 34, t.panel, t.ink);
        L('c_{in} = ' + cin, SW - 2, 66, { align: 'right', size: 11, mono: true, color: cin ? t.high : t.muted });
        L('4-bit binary adder', (24 + SW - 32) / 2, 93, { align: 'center', bold: true, size: 12.5 });
        arrow(SW / 2, 110, SW / 2, 124);
        // Z
        const zb = L2.bits(Z, 5);
        L2.bitRow(g, ...P(SW / 2 - 14, 138), zb[0] + ' ' + zb.slice(1), { size: bs, align: 'center', color: (i, bit) => (corr ? t.bad : bit ? t.high : t.muted), fill: (i, bit) => (corr ? L2.rgba(t.bad, 0.12) : bit ? L2.rgba(t.high, 0.12) : t.panel) });
        L('Z', 54, 138, { bold: true, align: 'right', size: 13 });
        L('= ' + Z + (corr ? '  > 9 !' : ''), SW / 2 + 52, 138, { bold: true, mono: true, color: corr ? t.bad : t.ink, size: 12.5 });
        arrow(SW / 2, 150, SW / 2, 164);
        // detector
        box(SW / 2 - 70, 164, 140, 30, corr ? L2.rgba(t.warn, t.dark ? 0.25 : 0.16) : t.panel, corr ? t.warn : t.line);
        L('Z > 9 ?  →  ' + (corr ? 'yes' : 'no'), SW / 2, 179, { align: 'center', bold: true, size: 12, color: corr ? t.warn : t.ink });
        // carry out to the left
        D.wire(g, [P(SW / 2 - 70, 179), P(10, 179)], { color: corr ? t.high : t.low, width: corr ? 3 : 2.2 });
        arrow(14, 179, 2, 179, corr ? t.high : t.low);
        L('c_{out} = ' + (corr ? 1 : 0), 6, 167, { size: 11, mono: true, color: corr ? t.high : t.muted });
        arrow(SW / 2, 194, SW / 2, 208);
        // correction adder
        box(SW / 2 - 92, 208, 184, 32, corr ? L2.rgba(t.warn, t.dark ? 0.25 : 0.16) : t.panel, corr ? t.warn : t.line);
        L(corr ? 'add 0110 (six)' : 'add 0000 (no correction)', SW / 2, 224, { align: 'center', bold: true, size: 12, color: corr ? t.warn : t.muted });
        arrow(SW / 2, 240, SW / 2, 254);
        L2.bitRow(g, ...P(SW / 2, 268), L2.bits(S, 4), { size: bs, align: 'center' });
        L('S', SW / 2 - 50, 268, { bold: true, align: 'right', size: 13 });
        L('= ' + S, SW / 2 + 48, 268, { bold: true, mono: true, size: 13, color: t.good });
        return { Z, S, corr };
      }

      function drawBcd() {
        const t = ctx.theme();
        const W = c.W;
        const nar = narrow(W);
        const xd = L2.digits(X, 2), yd = L2.digits(Y, 2);
        let u, tn;
        const s = bcdScale(W);
        if (nar) {
          const ox = (W - SW * s) / 2;
          u = stage(ox, 8, s, xd[1], yd[1], 0, 'UNITS DIGIT');
          tn = stage(ox, 8 + 290 * s, s, xd[0], yd[0], u.corr ? 1 : 0, 'TENS DIGIT (carry in from units)');
        } else {
          const ox = (W - (2 * SW + 30) * s) / 2;
          u = stage(ox + (SW + 30) * s, 8, s, xd[1], yd[1], 0, 'UNITS DIGIT');
          tn = stage(ox, 8, s, xd[0], yd[0], u.corr ? 1 : 0, 'TENS DIGIT');
        }
        // result on seven-segment digits
        const sum = X + Y;
        const hund = tn.corr ? 1 : 0;
        const by = c.H - 98;
        K.panel(g, 8, by, W - 16, 90, { r: 9 });
        const dh = 58;
        const dx = nar ? 20 : W / 2 - 150;
        const digs = [hund ? 1 : null, tn.S, u.S];
        digs.forEach((dg, k) => {
          const lit = dg == null ? '' : K.SEG[dg];
          K.seg7(g, dx + k * 40, by + 16, dh, lit, { color: t.bad });
        });
        const tx = dx + 3 * 40 + 18;
        D.label(g, X + ' + ' + Y + ' = ' + sum, tx, by + 30, { size: nar ? 15 : 18, bold: true, mono: true, color: t.ink });
        D.label(g, 'BCD: ' + (hund ? '0001 ' : '') + L2.bits(tn.S, 4) + ' ' + L2.bits(u.S, 4), tx, by + 58, { size: nar ? 11.5 : 13, mono: true, color: t.muted });
        return { u, tn, sum, hund };
      }

      const loop = ctx.loop(() => {
        c.clear();
        const fix = heightFor(c.W);
        if (Math.abs(fix - c.H) > 1) c.fit();
        let md;
        if (mode === 'codes') {
          const r = drawCodes();
          const d = L2.digits(value, 2);
          if (flips.length === 0) md = 'The number **' + value + '** in five codes. Binary stores the whole value; BCD and excess-3 code each decimal digit ' + d[0] + ' and ' + d[1] + ' separately; ASCII stores the *characters* “' + d[0] + '” and “' + d[1] + '” (0x' + (48 + d[0]).toString(16).toUpperCase() + ', 0x' + (48 + d[1]).toString(16).toUpperCase() + '). The **' + pk + '** parity bit makes the total number of 1s ' + pk + '. Try *Flip 1 bit in transit*.';
          else if (!r.okPar) md = 'One bit was flipped on the way (red). The receiver counts **' + r.ones + '** ones — not ' + pk + ' — so it knows the word is damaged and can ask for it again. It cannot tell *which* bit is wrong: that needs more check bits (a Hamming code).';
          else md = '**Two** bits were flipped. The number of 1s is ' + pk + ' again, so the parity check passes — but the received data is ' + ((received() >> 1) & 127) + ' instead of ' + value + '. A single parity bit detects any *odd* number of errors and misses every even number.';
          ro1.set(L2.group4(L2.bits(value, 7)) + ' / ' + L2.group4(L2.bits(L2.gray(value), 7)));
          ro2.set(L2.bcd(value, 2));
          ro3.set(flips.length ? (r.okPar ? 'passed (missed)' : 'error detected') : 'OK');
          ctx.emit(api.state());
        } else {
          const r = drawBcd();
          const parts = [];
          if (r.u.corr) parts.push('units: ' + L2.digits(X, 2)[1] + ' + ' + L2.digits(Y, 2)[1] + ' = ' + r.u.Z + ', more than 9 → add 6 → digit **' + r.u.S + '**, carry 1');
          else parts.push('units: ' + r.u.Z + ' ≤ 9, no correction');
          if (r.tn.corr) parts.push('tens: ' + r.tn.Z + ' > 9 → add 6 → digit **' + r.tn.S + '**, carry 1 into the hundreds');
          else parts.push('tens: ' + r.tn.Z + ' ≤ 9, no correction');
          md = 'A BCD adder works digit by digit. A 4-bit adder counts to 15, decimal digits only to 9, so whenever the binary sum Z of a digit exceeds 9 the circuit adds **6** (the six unused codes) to skip past 1010…1111 and passes a carry on. Here: ' + parts.join('; ') + '.';
          ro1.set(X + ' + ' + Y + ' = ' + r.sum);
          ro2.set((r.hund ? '0001 ' : '') + L2.bits(r.tn.S, 4) + ' ' + L2.bits(r.u.S, 4));
          ro3.set((r.u.corr ? 'units' : '') + (r.u.corr && r.tn.corr ? ' + ' : '') + (r.tn.corr ? 'tens' : '') || 'none');
          ctx.emit(api.state());
        }
        say(md);
      }, { autoplay: false });

      /* ---------- controls */
      const ro1 = ctx.readout('Binary / Gray');
      const ro2 = ctx.readout('BCD', { color: 'var(--accent)' });
      const ro3 = ctx.readout('Parity check', { color: 'var(--warn)' });
      const relabel = () => {
        ro1.querySelector('span').textContent = mode === 'codes' ? 'Binary / Gray' : 'Sum';
        ro2.querySelector('span').textContent = mode === 'codes' ? 'BCD' : 'BCD result';
        ro3.querySelector('span').textContent = mode === 'codes' ? 'Parity check' : '+6 correction in';
      };
      const modeSeg = ctx.segmented({ label: 'Show', options: [['codes', 'Codes and parity'], ['bcd', 'BCD addition']], value: mode, onChange: (v) => setMode(v) });
      const gCodes = ctx.group('');
      const vSl = EL.ui.slider({ label: 'Number', min: 0, max: 99, step: 1, value, fmt: (v) => String(v), onInput: (v) => { value = v; flips = []; loop.redraw(); } });
      gCodes.appendChild(vSl);
      const parSeg = EL.ui.segmented({ label: 'Parity', options: [['even', 'Even'], ['odd', 'Odd']], value: pk, onChange: (v) => { pk = v; flips = []; loop.redraw(); } });
      gCodes.appendChild(parSeg);
      const flip = (n) => {
        flips = [];
        const pool = [0, 1, 2, 3, 4, 5, 6, 7];
        for (let i = 0; i < n; i++) flips.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        loop.redraw();
      };
      gCodes.appendChild(EL.ui.button('Flip 1 bit in transit', () => flip(1), 'small'));
      gCodes.appendChild(EL.ui.button('Flip 2 bits', () => flip(2), 'small'));
      gCodes.appendChild(EL.ui.button('Clean channel', () => { flips = []; loop.redraw(); }, 'small'));
      const gBcd = ctx.group('');
      const xSl = EL.ui.slider({ label: 'X', min: 0, max: 99, step: 1, value: X, fmt: (v) => String(v), onInput: (v) => { X = v; loop.redraw(); } });
      const ySl = EL.ui.slider({ label: 'Y', min: 0, max: 99, step: 1, value: Y, fmt: (v) => String(v), onInput: (v) => { Y = v; loop.redraw(); } });
      gBcd.append(xSl, ySl);
      function setMode(v) {
        mode = v === 'bcd' ? 'bcd' : 'codes';
        modeSeg.set(mode);
        K.show(gCodes, mode === 'codes');
        K.show(gBcd, mode === 'bcd');
        relabel();
        c.fit();
        loop.redraw();
      }

      const api = {
        state: () => {
          const ones = L2.popcount(received());
          const xd = L2.digits(X, 2), yd = L2.digits(Y, 2);
          const zu = xd[1] + yd[1];
          const cu = zu > 9 ? 1 : 0;
          const zt = xd[0] + yd[0] + cu;
          return {
            mode, value, bin: L2.bits(value, 7), gray: L2.bits(L2.gray(value), 7), bcd: L2.bcd(value, 2), xs3: L2.xs3(value, 2),
            parity: pk, parityBit: L2.parityBit(value, pk), flips: flips.length,
            detected: flips.length > 0 && (pk === 'even' ? ones % 2 === 1 : ones % 2 === 0),
            X, Y, sum: X + Y, zUnits: zu, zTens: zt, corrUnits: cu === 1, corrTens: zt > 9,
          };
        },
        set: (p) => {
          if (p.mode) setMode(p.mode);
          if (p.value != null) {
            value = Math.max(0, Math.min(99, Math.round(p.value)));
            vSl.set(value);
            flips = [];
          }
          if (p.parity) {
            pk = p.parity === 'odd' ? 'odd' : 'even';
            parSeg.set(pk);
          }
          if (p.flips != null) flip(Number(p.flips));
          if (p.X != null) {
            X = Math.max(0, Math.min(99, Math.round(p.X)));
            xSl.set(X);
          }
          if (p.Y != null) {
            Y = Math.max(0, Math.min(99, Math.round(p.Y)));
            ySl.set(Y);
          }
          loop.redraw();
        },
        destroy: () => {},
      };
      setMode(mode);
      return api;
    },
  });
})();
