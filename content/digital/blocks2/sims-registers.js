/* Digital → Sequential logic: a serial link (PISO → wire → SIPO), ring and Johnson counters, the LFSR. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const sub = R.sub;

  /** A register drawn as a row of bit cells. cells: [{v, dim, hi, meta}], returns centers. */
  function cellRow(g, x, y, n, cw, ch, cells, o = {}) {
    const t = EL.theme();
    const centres = [];
    K.panel(g, x - 6, y - 6, n * cw + 12, ch + 12, { r: 9, fill: o.fill || K.rgba(t.panel, 0.85), stroke: o.stroke || t.ink, lw: 1.6 });
    for (let k = 0; k < n; k++) {
      const cx = x + k * cw + cw / 2, cy = y + ch / 2;
      const c = cells[k] || {};
      const s = Math.min(cw, ch) - 6;
      g.save();
      D.roundRect(g, cx - s / 2, cy - s / 2, s, s, 5);
      g.fillStyle = c.hi ? K.rgba(t.accent, t.dark ? 0.3 : 0.16) : c.v ? K.rgba(t.high, t.dark ? 0.24 : 0.15) : t.bg;
      g.fill();
      g.strokeStyle = c.hi ? t.accent : c.v ? t.high : t.line;
      g.lineWidth = c.hi ? 2 : 1.3;
      if (c.dim) g.globalAlpha = 0.45;
      g.stroke();
      g.restore();
      if (c.v != null) D.label(g, String(c.v), cx, cy + 0.5, { align: 'center', size: Math.min(15, s * 0.6), bold: true, mono: true, color: c.dim ? t.muted : c.v ? t.high : t.muted });
      else D.label(g, '·', cx, cy, { align: 'center', size: 14, bold: true, color: t.muted });
      if (o.labels) D.label(g, o.labels[k], cx, y + ch + 14, { align: 'center', size: o.labelSize || 10.5, bold: true, color: t.muted });
      centres.push([cx, cy]);
    }
    return centres;
  }

  /* =====================================================================
   * serial-link — a byte travels from a PISO register over one wire into a SIPO register
   * ===================================================================== */
  const BYTES = [['K', 0x4b], ['e', 0x65], ['7', 0x37], ['!', 0x21], ['A', 0x41], ['z', 0x7a]];
  const RATES = [[9600, '9600 Hz (a slow UART-style link)'], [1e6, '1 MHz'], [25e6, '25 MHz (an SPI flash chip)']];

  EL.sim('serial-link', {
    title: 'Serial data transfer: PISO → one wire → SIPO',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'A transmitter loads a byte into a parallel-in serial-out register and clocks it out one bit per clock over a single wire; a serial-in parallel-out register at the far end collects the bits until the whole byte is back in parallel form.',
    howto:
      '* **Load** (the first clock edge) copies the byte into the transmit register in parallel.\n' +
      '* Each following edge shifts both registers one place: the transmitter puts its next bit on the wire (least significant bit first) and the receiver shifts that bit in.\n' +
      '* Both registers share the clock, so the receiver samples the wire while the bit is steady. After **8** shift edges the receiver holds the whole byte.\n' +
      '* Pick a byte and a clock rate to see how long one byte takes. Step with ▶| to go edge by edge.',
    defaults: { byte: 0 },
    create(root, params, ctx) {
      const P = 1.25; // clock period in animation units
      let which = Math.max(0, Math.min(BYTES.length - 1, params.byte || 0));
      let rate = 9600;
      let t = 0; // time inside the current frame
      let lastKey = '', L = null;
      const say = K.narrator(ctx);

      // the frame: edge 1 = load, edges 2..9 = shift, then a pause
      const FRAME = 12 * P;
      const edgeAt = (k) => k * P; // rising edge k (k = 1..9)
      function snapshot(tt) {
        const byte = BYTES[which][1];
        const edges = Math.max(0, Math.min(9, Math.floor(tt / P + 1e-9)));
        let tx = null, rx = null, sent = 0;
        if (edges >= 1) {
          sent = edges - 1;
          tx = byte >> sent; // remaining bits (zeros shift in)
          rx = sent ? (byte & ((1 << sent) - 1)) << (8 - sent) : 0; // received bits sit at the top
        }
        const wire = edges >= 1 && sent < 8 ? (byte >> sent) & 1 : null;
        return { byte, edges, tx, rx, sent, wire };
      }

      const narrow = (w) => w < 720;
      const geo = (nar) =>
        nar
          ? { nar: true, DW: 340, cw: 32, ch: 30, txX: 14, rxX: 44, regY: 52, regY2: 168, clkY: 22, padY: 16, H: 240 }
          : { DW: 880, cw: 34, ch: 36, txX: 40, rxX: 568, regY: 80, regY2: 80, clkY: 196, padY: 28, H: 222 };
      const waveH = 132;
      const heightFor = (w) => {
        const G = geo(narrow(w));
        const s = Math.min(1.2, (w - 12) / G.DW);
        return G.H * s + waveH + 16;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      function layout() {
        const G = geo(narrow(c.W));
        const s = Math.min(1.2, (c.W - 12) / G.DW, (c.H - waveH - 16) / G.H);
        const ox = (c.W - G.DW * s) / 2;
        L = { G, s, P: (x, y) => [ox + x * s, 4 + y * s], wave: { x: 6, y: c.H - waveH - 6, w: c.W - 12, h: waveH } };
      }

      const loop = ctx.loop((dt) => {
        t += dt * 1.0;
        if (t >= FRAME) {
          t -= FRAME;
          which = (which + 1) % BYTES.length;
          sel.input.value = String(which);
        }
        draw();
      });

      function draw() {
        const tt = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H;
        if (key !== lastKey || !L) {
          lastKey = key;
          layout();
        }
        const { G, s, P: Pt } = L;
        const snap = snapshot(t);
        const byte = snap.byte;
        const n = 8;
        const cw = G.cw * s, ch = G.ch * s;
        // transmitter
        const [tx0, ty0] = Pt(G.txX, G.regY);
        const txCells = [];
        for (let k = 0; k < n; k++) {
          const i = 7 - k;
          if (snap.tx == null) txCells.push({ v: null });
          else {
            const sentBit = i >= 8 - snap.sent; // positions emptied by shifting
            txCells.push({ v: sentBit ? null : (snap.tx >> i) & 1, hi: !sentBit && i === 0 && snap.sent < 8 });
          }
        }
        const labs = [7, 6, 5, 4, 3, 2, 1, 0].map((i) => String(i));
        const tc = cellRow(g, tx0, ty0, n, cw, ch, txCells, { labels: labs, labelSize: 10 });
        D.label(g, 'Transmitter: PISO register', tx0 - 6, ty0 - 16, { size: 11.5, bold: true, color: tt.muted });
        // receiver
        const [rx0, ry0] = Pt(G.rxX, G.regY2);
        const rxCells = [];
        for (let k = 0; k < n; k++) {
          const i = 7 - k;
          const filled = snap.edges >= 1 && i >= 8 - snap.sent;
          rxCells.push({ v: filled ? (snap.rx >> i) & 1 : null, hi: filled && i === 8 - snap.sent && snap.sent > 0 && snap.sent <= 8 });
        }
        const rc = cellRow(g, rx0, ry0, n, cw, ch, rxCells, { labels: labs, labelSize: 10 });
        D.label(g, 'Receiver: SIPO register', rx0 - 6, ry0 - 16, { size: 11.5, bold: true, color: tt.muted });
        // the wire (wide: straight across; narrow: a Z down to the receiver row)
        const [wxa, wy] = [tx0 + n * cw + 6, ty0 + ch / 2];
        const wxb = rx0 - 6;
        const wv = snap.wire;
        let wpts;
        if (G.nar) {
          const xr = Pt(G.DW - 18, 0)[0], xl = Pt(G.rxX - 24, 0)[0], yl = Pt(0, G.regY2 - 44)[1];
          wpts = [[wxa, wy], [xr, wy], [xr, yl], [xl, yl], [xl, ry0 + ch / 2], [wxb, ry0 + ch / 2]];
          D.label(g, 'one data wire', (xr + xl) / 2, yl - 10, { align: 'center', size: 11, bold: true, color: tt.muted });
        } else {
          wpts = [[wxa, wy], [wxb, wy]];
          D.label(g, 'one data wire', (wxa + wxb) / 2, wy - 14, { align: 'center', size: 11, bold: true, color: tt.muted });
        }
        K.wire(g, wpts, wv, { width: 3 });
        if (wv != null) {
          // the bit travels down the wire after each edge
          const since = t - edgeAt(snap.edges);
          const f = R.ease(Math.min(1, since / (0.55 * P)));
          const len = D.pathLength(wpts);
          const p = D.pointAt(wpts, 12 + (len - 26) * f);
          R.token(g, p[0], p[1], wv, Math.max(8, 10 * Math.min(1, s)));
          D.label(g, 'b' + sub(snap.sent), p[0], G.nar ? p[1] - 18 : p[1] + 20, { align: 'center', size: 11, bold: true, color: tt.analog, bg: K.rgba(tt.simBg, 0.8), pad: 1 });
        }
        // clock: one generator, one line to each register
        const clkLevel = (t / P) % 1 < 0.5 && t >= P && t < 10.5 * P ? 1 : 0;
        let cgx, cgy;
        if (G.nar) {
          [cgx, cgy] = Pt(G.DW - 36, G.clkY);
          const xa = tx0 + 6.5 * cw, xa2 = rx0 + 6.5 * cw;
          const xr = Pt(G.DW - 3, 0)[0], yh = Pt(0, G.regY2 - 30)[1];
          K.wire(g, [[cgx - 26, cgy], [xa, cgy], [xa, ty0 - 16]], clkLevel, { width: 2.2 });
          K.wire(g, [[cgx + 26, cgy], [xr, cgy], [xr, yh], [xa2, yh], [xa2, ry0 - 16]], clkLevel, { width: 2.2 });
          D.arrow(g, xa, ty0 - 20, xa, ty0 - 7, { color: K.lc(clkLevel), width: 2, head: 7 });
          D.arrow(g, xa2, ry0 - 20, xa2, ry0 - 7, { color: K.lc(clkLevel), width: 2, head: 7 });
        } else {
          [cgx, cgy] = Pt(G.DW / 2, G.clkY);
          const tBot = ty0 + ch + 6, rBot = ry0 + ch + 6;
          const txCx = tx0 + (n * cw) / 2, rxCx = rx0 + (n * cw) / 2;
          K.wire(g, [[cgx - 26, cgy], [txCx, cgy], [txCx, tBot + 26]], clkLevel, { width: 2.2 });
          K.wire(g, [[cgx + 26, cgy], [rxCx, cgy], [rxCx, rBot + 26]], clkLevel, { width: 2.2 });
          D.arrow(g, txCx, tBot + 34, txCx, tBot + 20, { color: K.lc(clkLevel), width: 2, head: 7 });
          D.arrow(g, rxCx, rBot + 34, rxCx, rBot + 20, { color: K.lc(clkLevel), width: 2, head: 7 });
        }
        K.panel(g, cgx - 26, cgy - 14, 52, 28, { r: 7, fill: tt.panel, stroke: tt.ink, lw: 1.6 });
        // little square-wave glyph
        g.save();
        g.strokeStyle = tt.ink;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(cgx - 18, cgy + 6);
        g.lineTo(cgx - 10, cgy + 6);
        g.lineTo(cgx - 10, cgy - 6);
        g.lineTo(cgx, cgy - 6);
        g.lineTo(cgx, cgy + 6);
        g.lineTo(cgx + 10, cgy + 6);
        g.lineTo(cgx + 10, cgy - 6);
        g.lineTo(cgx + 18, cgy - 6);
        g.stroke();
        g.restore();
        if (G.nar) D.label(g, 'shared clock', cgx - 30, cgy - 11, { align: 'right', size: 10, bold: true, color: tt.muted });
        else D.label(g, 'shared clock', cgx, cgy + 24, { align: 'center', size: 11, bold: true, color: tt.muted });
        // byte labels
        const ch2 = BYTES[which][0];
        const [bx, by] = Pt(G.txX, G.padY);
        D.label(g, '“' + ch2 + '” = ' + R.bin(byte, 8) + '₂ = 0x' + byte.toString(16).toUpperCase(), bx - 6, by, { size: 13, bold: true, mono: true, color: snap.edges >= 1 ? tt.muted : tt.ink });
        const done = snap.sent >= 8;
        const [rbx, rby] = G.nar ? Pt(G.rxX, G.regY2 + G.ch + 32) : Pt(G.rxX, G.padY);
        const got = done ? '“' + ch2 + '” received ✓' : snap.sent ? snap.sent + ' of 8 bits received' : 'waiting…';
        D.label(g, got, rbx - 6, rby, { size: 13, bold: true, color: done ? tt.good : tt.muted });
        // parallel-load arrows on the load edge
        if (snap.edges === 1) {
          const since = t - edgeAt(1);
          const f = R.ease(Math.min(1, since / (0.5 * P)));
          if (f < 1) {
            for (let k = 0; k < n; k++) {
              const i = 7 - k;
              R.token(g, tc[k][0], by + 10 + (tc[k][1] - by - 10) * f, (byte >> i) & 1, Math.max(6, 8 * Math.min(1, s)));
            }
          }
        }
        drawWave(tt, snap);
        // readouts and narration
        const per = 1 / rate;
        ro1.set(ch2 + ' = 0x' + byte.toString(16).toUpperCase());
        ro2.set(snap.sent + ' / 8');
        ro3.set(EL.util.fmt(8 * per, 's', { digits: 3 }));
        let md;
        if (snap.edges === 0) md = 'The transmitter is about to **load** the byte. In a PISO register a load edge copies all eight bits in parallel.';
        else if (snap.edges === 1) md = 'Loaded. Bit 0 is already on the wire (the transmitter’s last flip-flop drives it). From now on every clock edge shifts **both** registers one place.';
        else if (!done) md = 'Edge ' + snap.edges + ': the receiver captured bit ' + (snap.sent - 1) + ' from the wire while the transmitter put bit ' + snap.sent + ' out. Because both registers use the same edge, the receiver always samples a bit that has been steady for a whole clock period.';
        else md = 'After 8 shift edges the receiver holds the byte in parallel — one wire instead of eight, paid for with 8 clock periods: at ' + EL.util.fmt(rate, 'Hz', { digits: 3 }) + ' that is ' + EL.util.fmt(8 * per, 's', { digits: 3 }) + ' per byte.';
        say(md);
        ctx.emit({ byte, sent: snap.sent, received: done ? byte : null, rate });
      }

      function drawWave(tt, snap) {
        const w = L.wave;
        const lw = 46;
        const x0 = w.x + lw, ww = w.w - lw - 8;
        const slots = 11;
        const X = (tm) => x0 + (tm / (slots * P)) * ww;
        K.panel(g, w.x, w.y, w.w, w.h, { r: 8, fill: K.rgba(tt.panel, tt.dark ? 0.55 : 0.6) });
        const rows = ['CLK', 'LOAD', 'DATA', 'RX'];
        const rh = w.h / rows.length;
        rows.forEach((nm, k) => D.label(g, nm, w.x + 8, w.y + (k + 0.5) * rh, { size: 11.5, bold: true, mono: true, color: tt.ink }));
        g.save();
        g.beginPath();
        g.rect(x0, w.y, ww, w.h);
        g.clip();
        // grid at edges
        g.strokeStyle = tt.grid;
        g.lineWidth = 1;
        g.beginPath();
        for (let k = 1; k <= 10; k++) {
          const xx = Math.round(X(edgeAt(k))) + 0.5;
          g.moveTo(xx, w.y);
          g.lineTo(xx, w.y + w.h);
        }
        g.stroke();
        const top = (k) => w.y + k * rh + rh * 0.24, bot = (k) => w.y + (k + 1) * rh - rh * 0.24;
        // clock
        g.strokeStyle = tt.muted;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(X(0), bot(0));
        for (let k = 1; k <= 10; k++) {
          g.lineTo(X(edgeAt(k)), bot(0));
          g.lineTo(X(edgeAt(k)), top(0));
          g.lineTo(X(edgeAt(k) + P / 2), top(0));
          g.lineTo(X(edgeAt(k) + P / 2), bot(0));
        }
        g.lineTo(X(slots * P), bot(0));
        g.stroke();
        // load: high around edge 1
        g.strokeStyle = tt.warn;
        g.beginPath();
        g.moveTo(X(0), bot(1));
        g.lineTo(X(0.55 * P), bot(1));
        g.lineTo(X(0.55 * P), top(1));
        g.lineTo(X(1.5 * P), top(1));
        g.lineTo(X(1.5 * P), bot(1));
        g.lineTo(X(slots * P), bot(1));
        g.stroke();
        // data: bit k valid from edge k+1 to edge k+2
        const byte = snap.byte;
        g.strokeStyle = tt.analog;
        g.beginPath();
        let prevY = bot(2); // the line idles at 0
        g.moveTo(X(0), prevY);
        for (let k = 0; k <= 8; k++) {
          const yy = k < 8 ? ((byte >> k) & 1 ? top(2) : bot(2)) : bot(2);
          const xe = X(edgeAt(k + 1) + 0.12 * P);
          g.lineTo(xe, prevY);
          g.lineTo(xe, yy);
          prevY = yy;
        }
        g.lineTo(X(slots * P), prevY);
        g.stroke();
        for (let k = 0; k < 8; k++) {
          const xm = (X(edgeAt(k + 1)) + X(edgeAt(k + 2))) / 2 + 2;
          D.label(g, 'b' + sub(k), xm, (top(2) + bot(2)) / 2, { align: 'center', size: 10, bold: true, color: tt.analog, bg: K.rgba(tt.simBg, 0.75), pad: 1 });
        }
        // RX contents as a bus
        g.strokeStyle = tt.digital;
        for (let k = 2; k <= 10; k++) {
          const xa = X(edgeAt(k) + 0.12 * P), xb = Math.min(X(edgeAt(k + 1) + 0.12 * P), X(slots * P));
          g.beginPath();
          g.moveTo(xa, (top(3) + bot(3)) / 2);
          g.lineTo(xa + 4, top(3));
          g.lineTo(xb - 4, top(3));
          g.lineTo(xb, (top(3) + bot(3)) / 2);
          g.lineTo(xb - 4, bot(3));
          g.lineTo(xa + 4, bot(3));
          g.closePath();
          g.stroke();
          const nb = k - 1;
          if (xb - xa > 26) D.label(g, nb >= 8 ? '0x' + byte.toString(16).toUpperCase() : nb + (xb - xa > 46 ? (nb === 1 ? ' bit' : ' bits') : 'b'), (xa + xb) / 2, (top(3) + bot(3)) / 2, { align: 'center', size: 10, bold: true, mono: true, color: tt.digital });
        }
        // cursor
        if (t <= slots * P) {
          g.strokeStyle = tt.accent;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(X(t), w.y);
          g.lineTo(X(t), w.y + w.h);
          g.stroke();
        }
        g.restore();
      }

      const ro1 = ctx.readout('Byte');
      const ro2 = ctx.readout('Bits received', { color: 'var(--good)' });
      const ro3 = ctx.readout('Time per byte (8 clocks)');
      ctx.playbar(loop, { reset: () => (t = 0), stepDt: P / 2 });
      const sel = ctx.select({
        label: 'Byte',
        options: BYTES.map(([chr, v], k) => [String(k), '“' + chr + '” = ' + R.bin(v, 8)]),
        value: String(which),
        onChange: (v) => {
          which = Number(v);
          t = 0;
          loop.redraw();
        },
      });
      ctx.select({
        label: 'Clock rate',
        options: RATES.map(([v, l]) => [String(v), l]),
        value: String(rate),
        onChange: (v) => {
          rate = Number(v);
          loop.redraw();
        },
      });
      return {
        state: () => ({ byte: BYTES[which][1], sent: snapshot(t).sent, rate }),
        set(p) {
          if (p.byte != null) which = Math.max(0, Math.min(BYTES.length - 1, p.byte));
          if (p.t != null) t = p.t;
          loop.redraw();
        },
      };
    },
  });

  /* =====================================================================
   * ring-johnson — ring and Johnson counters and their decoders
   * ===================================================================== */
  /** Valid sequence of a ring (one 1 walking) or Johnson counter, as integers (bit n−1 = first stage). */
  function sequence(type, n) {
    const seq = [];
    if (type === 'ring') for (let k = 0; k < n; k++) seq.push(1 << (n - 1 - k));
    else {
      for (let k = 0; k <= n; k++) seq.push(((1 << k) - 1) << (n - k)); // fill with 1s from the left
      for (let k = 1; k < n; k++) seq.push((1 << (n - k)) - 1); // empty from the left
    }
    return seq;
  }
  function stepRJ(type, n, q) {
    const last = q & 1;
    const inb = type === 'ring' ? last : 1 - last;
    return (q >> 1) | (inb << (n - 1));
  }
  /** Johnson decoder term for state k: [[stage, value], [stage, value]] with stage 0 = first (leftmost) FF. */
  function johnsonTerm(k, n) {
    if (k === 0) return [[0, 0], [n - 1, 0]];
    if (k < n) return [[k - 1, 1], [k, 0]];
    if (k === n) return [[0, 1], [n - 1, 1]];
    const j = k - n;
    return [[j - 1, 0], [j, 1]];
  }

  EL.sim('ring-johnson', {
    title: 'Ring and Johnson counters',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'sequential',
    description: 'A shift register whose output feeds its own input. Compare the ring counter (one 1 circulating, n states) with the Johnson counter (inverted feedback, 2n states), their decoders, and what happens when they start in a wrong state.',
    howto:
      '* **Ring counter:** the last flip-flop feeds the first. Load a single 1 and it walks around — the outputs are already “decoded”: exactly one is high in each state.\n' +
      '* **Johnson counter:** the *inverted* output feeds back. It fills with 1s, then with 0s: 2n states, and each state is recognized by one 2-input AND gate.\n' +
      '* *Start in a wrong state* loads a pattern that is not in the sequence. Neither counter corrects itself — real designs reset them, or add a little logic to force a legal state.',
    defaults: { type: 'johnson', n: 4 },
    create(root, params, ctx) {
      const RATE = 1.6, HALF = 0.9;
      let type = params.type === 'ring' ? 'ring' : 'johnson';
      let n = [3, 4, 5].includes(Number(params.n)) ? Number(params.n) : 4;
      let q = 0, clocks = 0, auto = true;
      let t = 0, nextEdge = HALF, clk = 0, flashT = -9;
      let H = null;
      const say = K.narrator(ctx);
      function resetHist() {
        H = { clk: K.hist(0), q: Array.from({ length: n }, (_, k) => K.hist((q >> (n - 1 - k)) & 1)) };
      }
      function start() {
        q = sequence(type, n)[0];
        clocks = 0;
        resetHist();
      }
      start();
      const valid = () => sequence(type, n).indexOf(q);
      function edge() {
        q = stepRJ(type, n, q);
        clocks++;
        flashT = t;
        for (let k = 0; k < n; k++) K.push(H.q[k], t, (q >> (n - 1 - k)) & 1, 80);
      }
      function setClk(v) {
        if (v === clk) return;
        clk = v;
        K.push(H.clk, t, v, 80);
        if (v) edge();
      }

      const narrow = (w) => w < 700;
      const waveH = (nn) => 28 + nn * 22;
      const heightFor = (w) => {
        const nar = narrow(w);
        const top = nar ? 214 : 226;
        return top + (nar ? 104 : 0) + waveH(n) + 16;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      const loop = ctx.loop((dt) => {
        const target = t + dt * RATE;
        while (auto && nextEdge <= target) {
          t = nextEdge;
          setClk(clk ? 0 : 1);
          nextEdge += HALF;
        }
        t = target;
        draw();
      });

      function draw() {
        const tt = ctx.theme();
        c.clear();
        const nar = narrow(c.W);
        const seq = sequence(type, n);
        const idx = valid();
        // ---- the counter: n flip-flops with the feedback path
        const regW = nar ? c.W - 24 : Math.min(c.W * 0.5, 470);
        const pitch = regW / n;
        const bw = Math.min(64, pitch - 22), bh = nar ? 62 : 70;
        const x0 = 12 + (pitch - bw) / 2 + 8, y0 = 58;
        const fl = Math.max(0, 1 - (t - flashT) / 0.5);
        const pins = [];
        for (let k = 0; k < n; k++) {
          const x = x0 + k * pitch;
          pins.push(R.ffBox(g, x, y0, bw, bh, { name: 'FF' + sub(n - 1 - k), bit: (q >> (n - 1 - k)) & 1, flash: fl, small: true, bitSize: Math.min(26, bw * 0.42) }));
          if (k > 0) K.wire(g, [pins[k - 1].q, [x, pins[k - 1].q[1]]], (q >> (n - k)) & 1, { width: 2.4 });
        }
        const lastQ = q & 1;
        const fb = type === 'ring' ? lastQ : 1 - lastQ;
        const yF = y0 + bh + 26;
        const qEnd = pins[n - 1].q;
        const xR = qEnd[0] + 12, xL = x0 - 14;
        if (type === 'ring') {
          K.wire(g, [qEnd, [xR, qEnd[1]], [xR, yF], [xL, yF], [xL, pins[0].d[1]], pins[0].d], fb, { width: 2.4 });
        } else {
          const ix = (xR + xL) / 2;
          K.wire(g, [qEnd, [xR, qEnd[1]], [xR, yF], [ix + 14, yF]], lastQ, { width: 2.4 });
          K.wire(g, [[ix - 14, yF], [xL, yF], [xL, pins[0].d[1]], pins[0].d], fb, { width: 2.4 });
          g.save();
          g.translate(ix, yF);
          g.rotate(Math.PI);
          K.gate(g, 'NOT', -14, -9, 28, 18, {});
          g.restore();
        }
        D.label(g, type === 'ring' ? 'Q₀ feeds back to the first flip-flop' : 'Q̄₀ (inverted) feeds back', (xR + xL) / 2, yF + 16, { align: 'center', size: 11, bold: true, color: tt.muted });
        // clock line
        const yC = 16;
        D.label(g, 'CLK → all flip-flops', x0 - 6, yC + 2, { size: 10.5, bold: true, color: tt.muted });
        const bad = idx < 0;
        K.tag(g, bad ? 'NOT A VALID STATE' : 'state ' + idx + ' of ' + seq.length, xR - 4, yC + 2, bad ? tt.bad : tt.accent, { align: 'right', size: 11 });

        // ---- decoded outputs
        const dx0 = nar ? 12 : regW + 46;
        const dy0 = nar ? y0 + bh + 60 : 30;
        const dW = nar ? c.W - 24 : c.W - dx0 - 12;
        D.label(g, type === 'ring' ? 'Decoded states: the outputs themselves' : 'Decoded states: one 2-input AND each', dx0, dy0, { size: 11.5, bold: true, color: tt.muted });
        const ns = seq.length;
        const colW = Math.min(64, dW / ns);
        for (let k = 0; k < ns; k++) {
          const cx = dx0 + k * colW + colW / 2;
          let on;
          let term;
          if (type === 'ring') {
            on = (q >> (n - 1 - k)) & 1;
            term = 'Q' + sub(n - 1 - k);
          } else {
            const tr = johnsonTerm(k, n);
            on = tr.every(([st, v]) => ((q >> (n - 1 - st)) & 1) === v) ? 1 : 0;
            term = tr.map(([st, v]) => (v ? '' : '~') + 'Q_{' + (n - 1 - st) + '}');
          }
          D.led(g, cx, dy0 + 28, 9, !!on, tt.good);
          D.label(g, 'S' + sub(k), cx, dy0 + 50, { align: 'center', size: 11, bold: true, color: on ? tt.ink : tt.muted });
          if (Array.isArray(term)) {
            // draw the two literals one above the other to keep columns narrow
            term.forEach((lit, j) => K.lbl(g, lit, cx, dy0 + 70 + j * 16, { align: 'center', size: 10.5, color: tt.muted }));
          } else D.label(g, '= ' + term, cx, dy0 + 70, { align: 'center', size: 10.5, color: tt.muted });
          // state pattern
          const stag = n * 6.6 > colW - 4 ? (k % 2) * 13 : 0;
          D.label(g, R.bin(seq[k], n), cx, dy0 + (type === 'ring' ? 90 : 108) + stag, { align: 'center', size: 10.5, bold: k === idx, mono: true, color: k === idx ? tt.accent : tt.muted });
        }
        // ---- timing diagram
        const wy = c.H - waveH(n) - 8;
        const rows = [{ name: 'CLK', H: H.clk, color: tt.muted }];
        for (let k = 0; k < n; k++) rows.push({ name: 'Q' + sub(n - 1 - k), H: H.q[k], color: tt.digital });
        K.wave(g, { x: 6, y: wy, w: c.W - 12, h: waveH(n) }, rows, { t0: t - (nar ? 22 : 36), t1: t + 0.3, now: t, grid: 2 * HALF, labelW: 40 });

        // narration
        let md;
        if (bad) md = type === 'ring'
          ? 'This pattern is **not** a legal ring-counter state' + (q === 0 ? ': with no 1 in the register nothing can circulate, so it stays at ' + '0'.repeat(n) + ' for ever.' : ': more than one 1 circulates, so two decoded outputs are high at once.') + ' A ring counter does not correct itself — it must be reset (loaded with one 1) at start-up.'
          : 'This pattern is **not** one of the 2n legal Johnson states. The counter now runs around a *second*, illegal cycle and never comes back by itself. Real designs reset it or add a correcting gate.';
        else if (type === 'ring') md = 'Ring counter: the single 1 moves one place per clock and wraps around. ' + n + ' flip-flops give only **' + n + ' states**, but no decoder is needed — each output is high in exactly one state. Each Q is a ' + n + '-phase clock: high one clock in ' + n + '.';
        else md = 'Johnson counter: the inverted feedback fills the register with 1s, then with 0s. ' + n + ' flip-flops give **' + 2 * n + ' states**, and every state is recognized by one 2-input AND of neighboring outputs. Each Q is a square wave of ' + 2 * n + ' clocks — the clock divided by ' + 2 * n + '.';
        say(md);
        ro1.set(R.bin(q, n));
        ro2.set(String(seq.length));
        ro3.set(String(clocks));
        ctx.emit({ type, n, Q: q, bits: R.bin(q, n), modulus: seq.length, valid: !bad, clocks, auto });
      }

      function nudge() {
        if (!loop.running) loop.redraw();
      }
      const ro1 = ctx.readout('Q (first … last)');
      const ro2 = ctx.readout('States in the cycle (modulus)', { color: 'var(--good)' });
      const ro3 = ctx.readout('Clocks');
      ctx.playbar(loop, { reset: () => { start(); t = 0; nextEdge = HALF; clk = 0; } });
      const segT = ctx.segmented({
        label: 'Counter',
        options: [['ring', 'Ring'], ['johnson', 'Johnson (twisted ring)']],
        value: type,
        onChange: (v) => { type = v; start(); nudge(); },
      });
      const segN = ctx.segmented({
        label: 'Flip-flops',
        options: [['3', '3'], ['4', '4'], ['5', '5']],
        value: String(n),
        onChange: (v) => { n = Number(v); start(); c.fit(); nudge(); },
      });
      const gC = ctx.group('Clock');
      K.button(gC, 'Clock pulse', () => {
        if (auto) { auto = false; autoTog.set(false); }
        setClk(0); setClk(1); t += 0.3; setClk(0);
        nudge();
      });
      const autoTog = K.toggle(gC, { label: 'Auto clock', value: auto, onChange: (v) => { auto = v; nextEdge = t + 0.2; if (v && !loop.running) loop.play(); } });
      const gS = ctx.group('Start state');
      K.button(gS, 'Reset to the first state', () => { start(); nudge(); });
      K.button(gS, 'Start in a wrong state', () => {
        q = type === 'ring' ? (n === 3 ? 0b101 : n === 4 ? 0b1010 : 0b10100) : (n === 3 ? 0b010 : n === 4 ? 0b0100 : 0b01000);
        clocks = 0;
        resetHist();
        nudge();
      });
      return {
        state: () => ({ type, n, Q: q, bits: R.bin(q, n), modulus: sequence(type, n).length, valid: valid() >= 0, clocks, auto }),
        set(p) {
          if (p.type) { type = p.type; segT.set(type); start(); }
          if (p.n) { n = p.n; segN.set(String(n)); start(); c.fit(); }
          if (p.auto != null) { auto = !!p.auto; autoTog.set(auto); }
          if (p.Q != null) { q = p.Q; resetHist(); }
          loop.redraw();
        },
      };
    },
  });

  /* =====================================================================
   * lfsr — linear-feedback shift register
   * ===================================================================== */
  const MAXTAPS = { 3: [3, 2], 4: [4, 3], 5: [5, 3], 6: [6, 5], 7: [7, 6], 8: [8, 6, 5, 4] };

  EL.sim('lfsr', {
    title: 'The LFSR: a pseudo-random sequence from a shift register',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'sequential',
    description: 'A shift register whose input is the XOR of a few of its own stages. Choose the taps and see how long the state sequence is — with the right taps an n-bit LFSR visits all 2ⁿ − 1 non-zero states before it repeats.',
    howto:
      '* Stages are numbered 1…n from the input. On every clock the register shifts right and stage 1 receives the **XOR of the tapped stages**.\n' +
      '* Click a stage (or the number below it) to add or remove a tap: tapped stages are outlined and send a wire down to the XOR gates. *Maximal-length taps* picks a set that visits every non-zero state.\n' +
      '* The wheel shows all 2ⁿ states by value; lit dots are states already visited, the line follows the most recent jumps. The all-zero state in the middle is a trap: 0 XOR 0 = 0 forever.\n' +
      '* The output strip is the bit stream leaving stage n — a pseudo-random sequence that repeats every period.',
    defaults: { n: 4 },
    create(root, params, ctx) {
      let n = Math.max(3, Math.min(8, Number(params.n) || 4));
      let taps = MAXTAPS[n].slice();
      let st = []; // stage values, index 0 = stage 1
      let seen = new Map(), trail = [], out = [], clocks = 0, period = null;
      let auto = false, acc = 0, rate = 4;
      const say = K.narrator(ctx);
      const hits = R.hits();
      const val = (s) => s.reduce((a, b) => a * 2 + b, 0);
      function seed(zero) {
        st = Array(n).fill(0);
        if (!zero) st[0] = 1;
        seen = new Map([[val(st), 0]]);
        trail = [val(st)];
        out = [];
        clocks = 0;
        period = null;
      }
      seed();
      const fbBit = () => taps.reduce((a, tp) => a ^ st[tp - 1], 0);
      function clock() {
        const f = fbBit();
        out.push(st[n - 1]);
        if (out.length > 64) out.shift();
        st = [f].concat(st.slice(0, n - 1));
        clocks++;
        const v = val(st);
        if (period == null && seen.has(v)) period = clocks - seen.get(v);
        if (!seen.has(v)) seen.set(v, clocks);
        trail.push(v);
        if (trail.length > 40) trail.shift();
      }
      const maximal = () => period === (1 << n) - 1;

      const narrow = (w) => w < 700;
      const heightFor = (w) => (narrow(w) ? 470 : 330);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      R.clickable(c, hits);

      const loop = ctx.loop((dt) => {
        if (auto) {
          acc += dt * rate;
          while (acc >= 1) {
            acc -= 1;
            clock();
          }
        }
        draw();
      }, { autoplay: false });

      function draw() {
        const tt = ctx.theme();
        c.clear();
        hits.reset();
        const nar = narrow(c.W);
        const regW = nar ? c.W - 24 : Math.min(c.W * 0.58, 560);
        const cw = Math.min(64, (regW - 70) / n);
        const x0 = 46, y0 = 40, ch = 38;
        // register cells
        const cells = st.map((v, k) => ({ v, hi: taps.includes(k + 1) }));
        const centres = cellRow(g, x0, y0, n, cw, ch, cells, { labels: st.map((_, k) => String(k + 1)), labelSize: 10.5 });
        D.label(g, 'stages 1 … ' + n + ', shifting right →', x0 - 6, y0 - 18, { size: 11, bold: true, color: tt.muted });
        centres.forEach(([cx], k) => hits.add(cx - cw / 2, y0 - 6, cw, ch + 24, () => toggleTap(k + 1)));
        // XOR chain below the tapped stages: the running XOR flows left along yR
        const yX = y0 + ch + 62;
        const gw = Math.min(34, cw - 10), gh = 26;
        const yR = yX + gh / 6;
        const yTap = y0 + ch + 24;
        const f = fbBit();
        const tsDesc = taps.slice().sort((a, b) => b - a);
        let run = 0, runX = null;
        tsDesc.forEach((tp, j) => {
          const [cx] = centres[tp - 1];
          const v = st[tp - 1];
          D.dot(g, cx, yTap, 3.2, K.lc(v));
          if (j === 0) {
            K.wire(g, [[cx, yTap], [cx, yR]], v, { width: 2.2 });
            run = v;
            runX = cx;
            return;
          }
          const gcx = cx - 4 - gw / 2;
          const lp = K.pins('XOR', -gw / 2, -gh / 2, gw, gh, 2);
          const tr = ([lx, ly]) => [gcx - lx, yX - ly];
          const pLow = tr(lp.ins[0]), pUp = tr(lp.ins[1]), pOut = tr(lp.out);
          K.wire(g, [[cx, yTap], [cx, pUp[1]], pUp], v, { width: 2.2 });
          K.wire(g, [[runX, yR], pLow], run, { width: 2.2 });
          g.save();
          g.translate(gcx, yX);
          g.rotate(Math.PI);
          K.gate(g, 'XOR', -gw / 2, -gh / 2, gw, gh, {});
          g.restore();
          run ^= v;
          K.wire(g, [pOut, [pOut[0] - 5, pOut[1]], [pOut[0] - 5, yR]], run, { width: 2.2 });
          runX = pOut[0] - 5;
        });
        // feedback into stage 1
        const yIn = y0 + ch / 2;
        if (tsDesc.length) K.wire(g, [[runX, yR], [x0 - 22, yR], [x0 - 22, yIn], [x0 - 6, yIn]], f, { width: 2.4 });
        D.label(g, 'feedback = XOR of the tapped stages = ' + f, x0 - 22, yX + 30, { size: 11, bold: true, color: tt.muted });
        const ts = tsDesc.slice().reverse();
        // output to the right
        const xo = x0 + n * cw + 6;
        K.wire(g, [[xo, yIn], [xo + 22, yIn]], st[n - 1], { width: 2.4 });
        D.label(g, 'out', xo + 26, yIn, { size: 11, bold: true, color: tt.muted });
        // output bit strip
        const sy = yX + 66;
        D.label(g, 'Output bits (newest on the right)', 12, sy - 14, { size: 11, bold: true, color: tt.muted });
        const sw = nar ? c.W - 24 : regW;
        const nb = Math.floor(sw / 11);
        const bits = out.slice(-nb);
        bits.forEach((b, k) => {
          const xx = 12 + k * 11;
          g.fillStyle = b ? tt.high : K.rgba(tt.muted, 0.25);
          g.fillRect(xx, sy, 9, 18);
        });
        if (!bits.length) D.label(g, 'clock the register to produce bits', 14, sy + 9, { size: 11, color: tt.muted });
        // state wheel
        const N = 1 << n;
        const wr = nar ? Math.min(92, (c.W - 40) / 2) : Math.min(124, (c.H - 50) / 2, (c.W - regW - 60) / 2);
        const wcx = nar ? c.W / 2 : regW + 30 + (c.W - regW - 30) / 2;
        const wcy = nar ? sy + 50 + wr + 6 : c.H / 2 + 6;
        const pos = (v) => {
          if (v === 0) return [wcx, wcy];
          const a = -Math.PI / 2 + ((v - 1) / (N - 1)) * Math.PI * 2;
          return [wcx + wr * Math.cos(a), wcy + wr * Math.sin(a)];
        };
        g.save();
        g.strokeStyle = K.rgba(tt.line, 0.8);
        g.lineWidth = 1;
        g.beginPath();
        g.arc(wcx, wcy, wr, 0, Math.PI * 2);
        g.stroke();
        g.restore();
        // trail
        g.save();
        g.lineWidth = 1.4;
        for (let k = 1; k < trail.length; k++) {
          const a = pos(trail[k - 1]), b = pos(trail[k]);
          g.strokeStyle = K.rgba(tt.accent, 0.12 + (0.7 * k) / trail.length);
          g.beginPath();
          g.moveTo(a[0], a[1]);
          g.lineTo(b[0], b[1]);
          g.stroke();
        }
        g.restore();
        const dr = n >= 7 ? 2.2 : n >= 6 ? 3 : 4.5;
        for (let v = 0; v < N; v++) {
          const [px, py] = pos(v);
          const vis = seen.has(v);
          D.dot(g, px, py, v === val(st) ? dr + 3 : dr, v === val(st) ? tt.accent : vis ? tt.good : K.rgba(tt.muted, 0.45));
        }
        D.label(g, n <= 4 ? '0000'.slice(0, n) + ' trap' : '0 = trap', wcx, wcy + 14, { align: 'center', size: 10, color: tt.muted });
        D.label(g, 'visited ' + seen.size + ' of ' + N + ' states', wcx, wcy - wr - 14, { align: 'center', size: 11, bold: true, color: tt.muted });

        let md;
        if (val(st) === 0) md = 'All zeros: every tap is 0, so the feedback is 0 and the register stays at zero **for ever**. That is why an LFSR must be seeded with a non-zero value, and why it can visit at most 2ⁿ − 1 states.';
        else if (!taps.length) md = 'No taps: the feedback is always 0, so the register just empties. Add taps to close the loop.';
        else if (period == null) md = 'Clock the register (or *Run until it repeats*). Each new bit at stage 1 is the XOR of stages ' + ts.join(', ') + '. The state jumps around the wheel in an order that looks random, but is completely fixed by the taps and the seed.';
        else if (maximal()) md = 'Period **' + period + ' = 2' + R.sup(n) + ' − 1**: these taps give a **maximal-length** sequence — every non-zero state appears once per cycle. The output bit stream has almost exactly as many 1s as 0s and is used for test patterns, scramblers and noise generators.';
        else md = 'Period **' + period + '**, shorter than the maximum 2' + R.sup(n) + ' − 1 = ' + ((1 << n) - 1) + '. These taps split the states into several separate cycles; which one you land in depends on the seed. Try *Maximal-length taps*.';
        say(md);
        ro1.set(st.join(''));
        ro2.set(period == null ? '—' : String(period));
        ro3.set(String(clocks));
        ctx.emit(state());
      }
      function state() {
        return { n, taps: taps.slice().sort((a, b) => b - a).join(','), state: st.join(''), clocks, period, maximal: maximal(), auto };
      }
      function toggleTap(k) {
        const i = taps.indexOf(k);
        if (i >= 0) taps.splice(i, 1);
        else taps.push(k);
        seed();
        loop.redraw();
      }

      const ro1 = ctx.readout('State (stage 1 … n)');
      const ro2 = ctx.readout('Period', { color: 'var(--good)' });
      const ro3 = ctx.readout('Clocks');
      const slN = ctx.slider({ label: 'Stages n', min: 3, max: 8, step: 1, value: n, fmt: (v) => String(v), onInput: (v) => { n = v; taps = MAXTAPS[n].slice(); seed(); loop.redraw(); } });
      const gC = ctx.group('Clock');
      K.button(gC, 'Clock', () => { clock(); loop.redraw(); });
      const autoTog = K.toggle(gC, { label: 'Auto (4 per second)', value: auto, onChange: (v) => { auto = v; if (v) loop.play(); else loop.pause(); } });
      K.button(gC, 'Run until it repeats', () => {
        for (let k = 0; k < 600 && period == null; k++) clock();
        loop.redraw();
      });
      const gT = ctx.group('Taps and seed');
      K.button(gT, 'Maximal-length taps', () => { taps = MAXTAPS[n].slice(); seed(); loop.redraw(); });
      K.button(gT, 'Seed 1 0 0 …', () => { seed(); loop.redraw(); });
      K.button(gT, 'Seed all zeros', () => { seed(true); loop.redraw(); });
      return {
        state,
        set(p) {
          if (p.n) { n = Math.max(3, Math.min(8, Math.round(Number(p.n)) || 4)); slN.set(n); taps = MAXTAPS[n].slice(); seed(); }
          if (p.taps) { taps = String(p.taps).split(',').map(Number).filter((k) => k >= 1 && k <= n && Math.round(k) === k); seed(); }
          if (p.clocks) for (let k = 0; k < p.clocks; k++) clock();
          if (p.auto != null) { auto = !!p.auto; autoTog.set(auto); if (auto) loop.play(); else loop.pause(); }
          loop.redraw();
        },
      };
    },
  });
})();
