/* Digital → Combinational building blocks: multiplexer/demultiplexer, decoders and the full adder.
 * Uses the gate-level kit in sim-kit.js (EL.blocksKit).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((d) => SUBS[d]).join('');

  /* =====================================================================
   * Shared geometry: four 3-input AND gates fed by two select "rails"
   * (S1, ~S1, S0, ~S0) — the core of a 4:1 mux, a 1:4 demux and a 2:4 decoder.
   * Design units: 600 × 392.
   * ===================================================================== */
  const AR = (() => {
    const andX = 300, andW = 64, andH = 52;
    const rows = [0, 1, 2, 3].map((i) => {
      const y = 20 + i * 70;
      const p = K.pins('AND', andX, y, andW, andH, 3);
      return { y, pins: p.ins, out: p.out };
    });
    const or = { x: 430, y: 96, w: 70, h: 110 };
    or.pins = K.pins('OR', or.x, or.y, or.w, or.h, 4);
    return {
      DW: 600, DH: 392, andX, andW, andH, rows, or,
      rail: { s1: 116, ns1: 176, s0: 210, ns0: 270 },
      railTop: 24, invY: 318, padY: 366, dataX: 44, busX: 82, busY: 151, outX: 550,
      not1: { x: 128, y: 307, w: 36, h: 22 }, not0: { x: 222, y: 307, w: 36, h: 22 },
    };
  })();
  // which select literal feeds pin 1 (S1 side) and pin 2 (S0 side) of AND gate i
  const lit1 = (i) => (i & 2 ? 's1' : 'ns1');
  const lit0 = (i) => (i & 1 ? 's0' : 'ns0');

  /** Build the select part of a net: signals s1,s0,ns1,ns0, two inverters, rails (wires) to the AND gates. */
  function buildRails(N, andIds) {
    N.signal('s1', 0);
    N.signal('s0', 0);
    N.signal('ns1', 1);
    N.signal('ns0', 1);
    N.gate('inv1', (i) => !i[0], 'ns1', 0.6);
    N.gate('inv0', (i) => !i[0], 'ns0', 0.6);
  }
  function wireRails(N, andIds) {
    const W = {};
    W.s1inv = N.wire('s1', [['inv1', 0]]);
    W.s0inv = N.wire('s0', [['inv0', 0]]);
    W.rail = {};
    andIds.forEach((gid, i) => {
      W.rail[i + ':1'] = N.wire(lit1(i), [[gid, 1]]);
      W.rail[i + ':2'] = N.wire(lit0(i), [[gid, 2]]);
    });
    W.probe = { s1: N.wire('s1'), ns1: N.wire('ns1'), s0: N.wire('s0'), ns0: N.wire('ns0') };
    return W;
  }
  /** Paths of the rails for the current transform. */
  function pathRails(N, W, P) {
    const r = AR.rail;
    const top = AR.railTop;
    const pb = AR.padY - 11;
    const start = { s1: [r.s1, pb], s0: [r.s0, pb], ns1: [AR.not1.x + AR.not1.w, AR.invY], ns0: [AR.not0.x + AR.not0.w, AR.invY] };
    const lead = (name) => (name[0] === 'n' ? [start[name], [r[name], AR.invY]] : [start[name]]);
    const map = (pts) => pts.map((p) => P(p[0], p[1]));
    N.path(W.s1inv, map([start.s1, [r.s1, AR.invY], [AR.not1.x, AR.invY]]));
    N.path(W.s0inv, map([start.s0, [r.s0, AR.invY], [AR.not0.x, AR.invY]]));
    for (const key in W.rail) {
      const [i, pin] = key.split(':').map(Number);
      const name = pin === 1 ? lit1(i) : lit0(i);
      const py = AR.rows[i].pins[pin][1];
      N.path(W.rail[key], map(lead(name).concat([[r[name], py], [AR.andX, py]])));
    }
    for (const name in W.probe) N.path(W.probe[name], map(lead(name).concat([[r[name], top]])));
  }
  function drawRails(g, N, W, P, names, pz = {}) {
    for (const name in W.probe) N.draw(g, W.probe[name]);
    N.draw(g, W.s1inv);
    N.draw(g, W.s0inv);
    for (const key in W.rail) N.draw(g, W.rail[key], { dots: [W.rail[key].pts.length - 2] });
    const t = EL.theme();
    const [x1, y1] = P(AR.not1.x, AR.not1.y);
    const [x0] = P(AR.not0.x, AR.not0.y);
    const s = (P(1, 0)[0] - P(0, 0)[0]);
    K.gate(g, 'NOT', x1, y1, AR.not1.w * s, AR.not1.h * s, { busy: N.busy('inv1') });
    K.gate(g, 'NOT', x0, y1, AR.not0.w * s, AR.not0.h * s, { busy: N.busy('inv0') });
    // junction dots where the inverters tap the rails
    D.dot(g, ...P(AR.rail.s1, AR.invY), 4, K.lc(K.at(N.sig.s1, N.t - 0.05)));
    D.dot(g, ...P(AR.rail.s0, AR.invY), 4, K.lc(K.at(N.sig.s0, N.t - 0.05)));
    // rail names at the top and select pads at the bottom
    const lab = { s1: '' + names[0], ns1: '~' + names[0], s0: '' + names[1], ns0: '~' + names[1] };
    for (const name in lab) {
      const [x, y] = P(AR.rail[name], AR.railTop);
      K.lbl(g, lab[name], x, y - 11, { align: 'center', size: pz.size ? 10.5 : 12, bold: true, color: t.muted });
    }
    K.pad(g, ...P(AR.rail.s1, AR.padY), names[0], N.v('s1'), Object.assign({ side: 'left' }, pz));
    K.pad(g, ...P(AR.rail.s0, AR.padY), names[1], N.v('s0'), Object.assign({ side: 'left' }, pz));
  }

  /** Smaller bit boxes on small canvases. */
  const padSize = (s) => (s < 0.8 ? { size: 16, fs: 11, labelSize: 11.5 } : {});
  const ledOff = (pz) => (pz.size ? 22 : 26);

  /** Function table / symbol panel helpers */
  function trapezoid(g, pts, o) {
    const t = EL.theme();
    g.save();
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = o.fill || t.panel;
    g.fill();
    g.strokeStyle = o.stroke || t.ink;
    g.lineWidth = 2.2;
    g.stroke();
    g.restore();
  }

  /** Block symbol of a mux (or demux) with a rotary "switch arm" pointing at the selected line. */
  function drawSymbol(g, r, mode, sel, ins, outs, arm, din) {
    const t = EL.theme();
    const bh = Math.max(96, Math.min(r.h - 52, 150));
    const bw = Math.min(r.w * 0.42, 86);
    const x = r.x + (r.w - bw) / 2 + 6, y = r.y + 22;
    const ins_ = bh * 0.2;
    const mux = mode === 'mux';
    const pts = mux
      ? [[x, y], [x + bw, y + ins_], [x + bw, y + bh - ins_], [x, y + bh]]
      : [[x, y + ins_], [x + bw, y], [x + bw, y + bh], [x, y + bh - ins_]];
    D.label(g, mux ? '4-to-1 MUX' : '1-to-4 DEMUX', x + bw / 2, r.y + 8, { align: 'center', size: 12, bold: true, color: t.muted });
    trapezoid(g, pts, { fill: K.rgba(t.panel, 0.9) });
    const lineY = (k) => y + (bh * (k + 0.5)) / 4;
    const midY = y + bh / 2;
    // four-line side
    for (let k = 0; k < 4; k++) {
      const yy = lineY(k);
      const v = mux ? ins[k] : outs[k];
      const xa = mux ? x - 22 : x + bw;
      const xb = mux ? x : x + bw + 22;
      K.wire(g, [[xa, yy], [xb, yy]], v);
      D.label(g, String(k), mux ? x + 9 : x + bw - 9, yy, { align: 'center', size: 11, color: k === sel ? t.accent : t.muted, bold: k === sel, mono: true });
      K.lbl(g, (mux ? 'D' : 'Y') + sub(k), mux ? xa - 4 : xb + 4, yy, { align: mux ? 'right' : 'left', size: 12, bold: true, color: k === sel ? t.accent : t.ink });
    }
    // single side
    const sv = mux ? outs[0] : din;
    const xs = mux ? [x + bw, x + bw + 24] : [x - 24, x];
    K.wire(g, [[xs[0], midY], [xs[1], midY]], sv);
    K.lbl(g, mux ? 'Y' : 'D', mux ? xs[1] + 4 : xs[0] - 4, midY, { align: mux ? 'left' : 'right', size: 12, bold: true });
    // select pins on the bottom edge
    const bx = x + bw / 2;
    const by = mux ? y + bh - ins_ / 2 : y + bh - ins_ / 2;
    [-10, 10].forEach((dx, k) => {
      const v = (sel >> (1 - k)) & 1;
      K.wire(g, [[bx + dx, by + (k ? 1 : -1) * 0 + 6], [bx + dx, y + bh + 18]], v, { width: 2 });
    });
    D.label(g, 'S' + sub(1) + 'S' + sub(0) + ' = ' + ((sel >> 1) & 1) + (sel & 1), bx, y + bh + 30, { align: 'center', size: 12, mono: true, bold: true, color: t.accent });
    // switch arm
    const pivot = mux ? [x + bw - 14, midY] : [x + 14, midY];
    const end = mux ? [x + 20, arm] : [x + bw - 20, arm];
    g.save();
    g.strokeStyle = t.accent;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pivot[0], pivot[1]);
    g.lineTo(end[0], end[1]);
    g.stroke();
    g.restore();
    D.dot(g, pivot[0], pivot[1], 5, t.accent);
    D.dot(g, end[0], end[1], 3.5, t.accent);
    return { lineY, x, y, bw, bh };
  }

  /* =====================================================================
   * mux-demux
   * ===================================================================== */
  EL.sim('mux-demux', {
    title: 'Inside a 4-to-1 multiplexer',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'combinational',
    description: 'Flip the data and select switches of a 4-to-1 multiplexer and watch the signals pass through its AND–OR gates. The selected data path lights up; demultiplexer mode routes one input to four outputs.',
    howto:
      '* **D₀–D₃** are the data inputs, **S₁ S₀** the select inputs. Only the AND gate whose select inputs are both 1 is *enabled*; it passes its data bit to the OR gate and on to **Y**.\n' +
      '* Each gate takes a moment to respond, so a change travels through the circuit as a moving front (watch the glowing dots). Slow it down with the speed menu.\n' +
      '* **Demux** mode turns the circuit around: one input **D** is steered to the output chosen by S₁ S₀.',
    defaults: { mode: 'mux' },
    create(root, params, ctx) {
      const RATE = 2.4;
      let mode = params.mode === 'demux' ? 'demux' : 'mux';
      const data = [0, 1, 1, 0];
      let din = 1;
      let sel = 2;
      let lastMsg = '';
      let selT = -10;
      let arm = null;
      const say = K.narrator(ctx);

      /* ---- nets ---- */
      function makeMux() {
        const N = K.net({ wireDelay: 0.5 });
        buildRails(N);
        const ands = [0, 1, 2, 3].map((i) => 'and' + i);
        [0, 1, 2, 3].forEach((i) => {
          N.signal('d' + i, data[i]);
          N.signal('a' + i, 0);
          N.gate('and' + i, (x) => x[0] && x[1] && x[2], 'a' + i, 1);
        });
        N.signal('y', 0);
        N.gate('or', (x) => x[0] || x[1] || x[2] || x[3], 'y', 1);
        const W = wireRails(N, ands);
        W.d = [0, 1, 2, 3].map((i) => N.wire('d' + i, [['and' + i, 0]]));
        W.a = [0, 1, 2, 3].map((i) => N.wire('a' + i, [['or', i]]));
        W.y = N.wire('y');
        N.sig.s1.v = (sel >> 1) & 1;
        N.sig.s0.v = sel & 1;
        N.wires.forEach((w) => (w.seen = N.sig[w.sig].v));
        return { N, W };
      }
      function makeDemux() {
        const N = K.net({ wireDelay: 0.5 });
        buildRails(N);
        const ands = [0, 1, 2, 3].map((i) => 'and' + i);
        N.signal('d', din);
        [0, 1, 2, 3].forEach((i) => {
          N.signal('y' + i, 0);
          N.gate('and' + i, (x) => x[0] && x[1] && x[2], 'y' + i, 1);
        });
        const W = wireRails(N, ands);
        W.d = [0, 1, 2, 3].map((i) => N.wire('d', [['and' + i, 0]]));
        W.y = [0, 1, 2, 3].map((i) => N.wire('y' + i));
        N.sig.s1.v = (sel >> 1) & 1;
        N.sig.s0.v = sel & 1;
        N.wires.forEach((w) => (w.seen = N.sig[w.sig].v));
        return { N, W };
      }
      let cur = null;
      function rebuild() {
        cur = mode === 'mux' ? makeMux() : makeDemux();
        cur.N.init();
        lastKey = '';
        arm = null;
      }

      /* ---- layout ---- */
      const PANEL_W = 210;
      const narrow = (w) => w < 640;
      const heightFor = (w) => {
        if (narrow(w)) {
          const s = Math.min(1.1, (w - 34) / AR.DW);
          return AR.DH * s + 230;
        }
        const s = Math.min(1.12, (w - PANEL_W - 16) / AR.DW);
        return Math.max(AR.DH * s + 12, 360);
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null, lastKey = '';
      function layout() {
        const key = c.W + 'x' + c.H + mode;
        if (key === lastKey) return;
        lastKey = key;
        const nar = narrow(c.W);
        let s, ox, oy, panel;
        if (nar) {
          const avail = c.H - 230;
          s = Math.min(1.1, (c.W - 34) / AR.DW, avail / AR.DH);
          ox = Math.max(4, (c.W - AR.DW * s - 30) / 2);
          oy = 6;
          panel = { x: 8, y: oy + AR.DH * s + 8, w: c.W - 16, h: c.H - (oy + AR.DH * s + 8) - 6 };
        } else {
          s = Math.min(1.12, (c.W - PANEL_W - 16) / AR.DW, (c.H - 10) / AR.DH);
          const pw = Math.max(PANEL_W, Math.min(270, c.W - AR.DW * s - 26));
          ox = Math.max(6, (c.W - (AR.DW * s + 10 + pw)) / 2);
          oy = (c.H - AR.DH * s) / 2;
          panel = { x: ox + AR.DW * s + 10, y: 8, w: pw, h: c.H - 16 };
        }
        const P = (x, y) => [ox + x * s, oy + y * s];
        L = { s, P, panel, nar };
        const { N, W } = cur;
        pathRails(N, W, P);
        if (mode === 'mux') {
          AR.rows.forEach((row, i) => {
            const py = row.pins[0][1];
            N.path(W.d[i], [P(AR.dataX + 11, py), P(AR.andX, py)]);
          });
          const xs = [392, 404, 404, 392];
          AR.rows.forEach((row, i) => {
            const pin = AR.or.pins.ins[i];
            N.path(W.a[i], [P(...row.out), P(xs[i], row.out[1]), P(xs[i], pin[1]), P(pin[0], pin[1])]);
          });
          N.path(W.y, [P(...AR.or.pins.out), P(AR.outX - 11, AR.or.pins.out[1])]);
        } else {
          AR.rows.forEach((row, i) => {
            const py = row.pins[0][1];
            N.path(W.d[i], [P(AR.dataX + 11, AR.busY), P(AR.busX, AR.busY), P(AR.busX, py), P(AR.andX, py)]);
            N.path(W.y[i], [P(...row.out), P(AR.outX - 11, row.out[1])]);
          });
        }
      }

      /* ---- drawing ---- */
      let phase = 0;
      const loop = ctx.loop((dt) => {
        const { N, W } = cur;
        N.run(N.t + dt * RATE);
        phase += dt * 26;
        const t = ctx.theme();
        c.clear();
        layout();
        const { P, s } = L;
        // selected data path (halo)
        const prog = Math.max(0, Math.min(1, (N.t - selT) / 3.2));
        let path;
        const row = AR.rows[sel];
        if (mode === 'mux') {
          path = W.d[sel].pts.concat([P(...row.out)], W.a[sel].pts.slice(1), [P(...AR.or.pins.out)], W.y.pts.slice(1));
        } else {
          path = W.d[sel].pts.concat([P(...row.out)], W.y[sel].pts.slice(1));
        }
        const Lp = K.len(path);
        const hp = K.sub(path, 0, Lp * prog);
        K.halo(g, hp, { width: 13 * Math.max(0.7, s) });
        // wires
        const pz = padSize(s);
        drawRails(g, N, W, P, ['S' + sub(1), 'S' + sub(0)], pz);
        if (mode === 'mux') {
          W.d.forEach((w) => N.draw(g, w));
          W.a.forEach((w) => N.draw(g, w));
          N.draw(g, W.y);
        } else {
          W.d.forEach((w) => N.draw(g, w, { dots: [1, 2] }));
          W.y.forEach((w) => N.draw(g, w));
        }
        // gates
        AR.rows.forEach((r, i) => {
          const [x, y] = P(AR.andX, r.y);
          const on = i === sel;
          K.gate(g, 'AND', x, y, AR.andW * s, AR.andH * s, { inputs: 3, busy: N.busy('and' + i), active: on && N.busy('and' + i) < 0, dim: !on });
          D.label(g, String(i), x + AR.andW * s * 0.36, y + AR.andH * s / 2, { align: 'center', size: 11, bold: true, color: on ? t.accent : t.muted, mono: true });
        });
        if (mode === 'mux') {
          const [x, y] = P(AR.or.x, AR.or.y);
          K.gate(g, 'OR', x, y, AR.or.w * s, AR.or.h * s, { inputs: 4, busy: N.busy('or') });
          AR.rows.forEach((r, i) => {
            const [px, py] = P(AR.dataX, r.pins[0][1]);
            K.pad(g, px, py, 'D' + sub(i), data[i], Object.assign({ ring: i === sel }, pz));
          });
          const [yx, yy] = P(AR.outX, AR.or.pins.out[1]);
          const yv = W.y.seen;
          K.pad(g, yx, yy, '', yv, pz);
          D.led(g, yx + ledOff(pz), yy, pz.size ? 7 : 9, !!yv);
          D.label(g, 'Y', yx, yy - 22, { align: 'center', size: 13, bold: true });
        } else {
          const [px, py] = P(AR.dataX, AR.busY);
          K.pad(g, px, py, 'D', din, Object.assign({ ring: true }, pz));
          AR.rows.forEach((r, i) => {
            const [yx, yy] = P(AR.outX, r.out[1]);
            const v = W.y[i].seen;
            K.pad(g, yx, yy, '', v, Object.assign({ ring: i === sel }, pz));
            D.led(g, yx + ledOff(pz), yy, pz.size ? 6.5 : 8, !!v);
            K.lbl(g, 'Y' + sub(i), yx, yy - 21, { align: 'center', size: 12, bold: true, color: i === sel ? t.accent : t.ink });
          });
        }
        K.march(g, hp, phase);
        // panel: symbol + function table
        const pn = L.panel;
        const symR = L.nar ? { x: pn.x, y: pn.y, w: pn.w * 0.5, h: pn.h } : { x: pn.x, y: pn.y, w: pn.w, h: Math.min(212, pn.h * 0.58) };
        const lineY = (k) => {
          const bh = Math.max(96, Math.min(symR.h - 52, 150));
          return symR.y + 22 + (bh * (k + 0.5)) / 4;
        };
        const target = lineY(sel);
        arm = arm == null ? target : arm + (target - arm) * Math.min(1, dt * 7 + (loop.running ? 0 : 1));
        const outs = mode === 'mux' ? [W.y.seen] : W.y.map((w) => w.seen);
        drawSymbol(g, symR, mode, sel, data, outs, arm, din);
        const cells = mode === 'mux'
          ? [['S₁', 'S₀', 'Y']].concat([0, 1, 2, 3].map((k) => [String((k >> 1) & 1), String(k & 1), 'D' + sub(k)]))
          : [['S₁', 'S₀', 'Y₀', 'Y₁', 'Y₂', 'Y₃']].concat([0, 1, 2, 3].map((k) => [String((k >> 1) & 1), String(k & 1)].concat([0, 1, 2, 3].map((j) => (j === k ? 'D' : '0')))));
        const colW = mode === 'mux' ? 34 : 27;
        const tw = colW * cells[0].length;
        const tx = L.nar ? pn.x + pn.w * 0.5 + (pn.w * 0.5 - tw) / 2 : pn.x + (pn.w - tw) / 2;
        const ty = L.nar ? pn.y + 26 : symR.y + symR.h + 26;
        D.label(g, 'Function table', tx + tw / 2, ty - 14, { align: 'center', size: 12, bold: true, color: t.muted });
        K.grid(g, tx, ty, cells, { colW, rowH: 21, headRow: true, hiRow: sel + 1, sepCols: [1], monoHead: true, color: (r, cc, txt) => (r === sel + 1 && /D/.test(txt) ? t.accent : null) });
        const valTxt = mode === 'mux' ? 'Y = D' + sub(sel) + ' = ' + data[sel] : 'Y' + sub(sel) + ' = D = ' + din;
        D.label(g, valTxt, tx + tw / 2, ty + 21 * 5 + 18, { align: 'center', size: 13, bold: true, mono: true, color: t.accent });

        // narration
        const busy = !N.idle();
        const s1 = (sel >> 1) & 1, s0 = sel & 1;
        let md;
        if (mode === 'mux') {
          md = '$S_1S_0 = ' + s1 + s0 + '$: only **AND gate ' + sel + '** has both select inputs at 1, so it is *enabled*. Its data bit $D_' + sel + ' = ' + data[sel] + '$ passes through the OR gate to $Y$. The other three AND gates output 0 whatever their data is.';
        } else {
          md = '$S_1S_0 = ' + s1 + s0 + '$: **AND gate ' + sel + '** is enabled, so the input $D = ' + din + '$ is steered to $Y_' + sel + '$. Every other output is held at 0.';
        }
        if (lastMsg) md = lastMsg + ' ' + md;
        if (busy) md += ' *The change is still traveling through the gates…*';
        say(md);
        ro1.set((mode === 'mux' ? 'D' : 'Y') + sub(sel) + '  (' + s1 + s0 + ')');
        ro2.set(mode === 'mux' ? String(W.y.seen) : W.y.map((w) => w.seen).reverse().join(''));
        ctx.emit({ mode, sel, Y: mode === 'mux' ? data[sel] : din });
      });

      /* ---- controls ---- */
      const ro1 = ctx.readout('Selected line');
      const ro2 = ctx.readout('Output', { color: 'var(--good)' });
      ctx.segmented({
        label: 'Mode',
        options: [['mux', 'Multiplexer'], ['demux', 'Demultiplexer']],
        value: mode,
        onChange: (v) => {
          mode = v;
          lastMsg = '';
          K.show(dataGrp, mode === 'mux');
          K.show(dinGrp, mode === 'demux');
          rebuild();
          selT = -10;
          loop.redraw();
        },
      });
      const dataGrp = ctx.group('Data inputs');
      const dTog = [3, 2, 1, 0].map((i) =>
        K.toggle(dataGrp, {
          label: 'D' + sub(i),
          value: data[i],
          onChange: (v) => {
            data[i] = v ? 1 : 0;
            if (mode === 'mux') {
              cur.N.set('d' + i, data[i]);
              lastMsg = i === sel ? '' : 'You changed $D_' + i + '$, but it is not selected — AND gate ' + i + ' is blocked, so $Y$ cannot change.';
            }
            K.kick(loop, cur.N);
          },
        })
      );
      const dinGrp = ctx.group('Data input');
      K.toggle(dinGrp, {
        label: 'D',
        value: din,
        onChange: (v) => {
          din = v ? 1 : 0;
          lastMsg = '';
          if (mode === 'demux') cur.N.set('d', din);
          K.kick(loop, cur.N);
        },
      });
      const selGrp = ctx.group('Select');
      const sTog = [1, 0].map((b) =>
        K.toggle(selGrp, {
          label: 'S' + sub(b),
          value: (sel >> b) & 1,
          onChange: (v) => {
            sel = v ? sel | (1 << b) : sel & ~(1 << b);
            lastMsg = '';
            cur.N.set(b ? 's1' : 's0', (sel >> b) & 1);
            selT = cur.N.t;
            K.kick(loop, cur.N);
          },
        })
      );
      K.show(dinGrp, mode === 'demux');
      K.show(dataGrp, mode === 'mux');
      rebuild();
      selT = -10;

      return {
        state: () => ({ mode, sel, s1: (sel >> 1) & 1, s0: sel & 1, D: data.slice(), din, Y: mode === 'mux' ? data[sel] : din }),
        set(p) {
          if (p.sel != null) {
            sel = p.sel & 3;
            sTog.forEach((tg, k) => tg.set((sel >> (1 - k)) & 1));
            cur.N.set('s1', (sel >> 1) & 1);
            cur.N.set('s0', sel & 1);
            selT = cur.N.t;
          }
          if (p.D) {
            p.D.forEach((v, i) => (data[i] = v ? 1 : 0));
            dTog.forEach((tg, k) => tg.set(data[3 - k]));
            if (mode === 'mux') data.forEach((v, i) => cur.N.set('d' + i, v));
          }
          K.kick(loop, cur.N);
        },
      };
    },
  });

  /* =====================================================================
   * decoder-7seg
   * ===================================================================== */
  const SEG_ORDER = 'abcdefg';
  function segBits(n) {
    const lit = K.SEG[n];
    return SEG_ORDER.split('').map((s) => (lit && lit.indexOf(s) >= 0 ? 1 : 0));
  }

  EL.sim('decoder-7seg', {
    title: 'Decoders: 2-to-4 and BCD to seven-segment',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'combinational',
    description: 'A 2-to-4 decoder with enable built from gates, and a BCD-to-seven-segment decoder driving a lit display, each with its truth table row highlighted.',
    howto:
      '* **2-to-4 decoder:** set the address bits A₁ A₀ and the enable EN. Exactly one output is active when EN = 1 — none when EN = 0. Try *active-low outputs* to see how many real decoder chips work.\n' +
      '* **BCD → 7-segment:** set the four BCD bits (or use −1 / +1). The decoder works out which of the seven segments a–g must light. Codes 1010–1111 are not valid BCD; this decoder blanks the display for them.',
    defaults: { view: 'dec' },
    create(root, params, ctx) {
      const RATE = 2.4;
      let view = params.view === 'seg' ? 'seg' : 'dec';
      let en = 1, addr = 2, activeLow = false;
      let bcd = 5;
      let auto = false, autoT = 0;
      let lastKey = '';
      const say = K.narrator(ctx);

      /* ---- 2-to-4 decoder net (same AND array as the demux, EN on the data bus) ---- */
      function makeDec() {
        const N = K.net({ wireDelay: 0.5 });
        buildRails(N);
        N.signal('en', en);
        [0, 1, 2, 3].forEach((i) => {
          N.signal('y' + i, activeLow ? 1 : 0);
          N.gate('and' + i, (x) => (x[0] && x[1] && x[2] ? 1 : 0) ^ (activeLow ? 1 : 0), 'y' + i, 1);
        });
        const W = wireRails(N, [0, 1, 2, 3].map((i) => 'and' + i));
        W.d = [0, 1, 2, 3].map((i) => N.wire('en', [['and' + i, 0]]));
        W.y = [0, 1, 2, 3].map((i) => N.wire('y' + i));
        N.sig.s1.v = (addr >> 1) & 1;
        N.sig.s0.v = addr & 1;
        N.wires.forEach((w) => (w.seen = N.sig[w.sig].v));
        N.init();
        return { N, W };
      }
      /* ---- BCD → 7-segment net: 4 inputs, 7 segment functions ---- */
      function makeSeg() {
        const N = K.net({ wireDelay: 0.45 });
        [0, 1, 2, 3].forEach((i) => N.signal('b' + i, (bcd >> i) & 1));
        SEG_ORDER.split('').forEach((sname, k) => {
          N.signal(sname, 0);
          N.gate('g' + sname, (x) => {
            const n = x[0] | (x[1] << 1) | (x[2] << 2) | (x[3] << 3);
            return n <= 9 ? segBits(n)[k] : 0;
          }, sname, 1.2);
        });
        const W = {};
        W.b = [0, 1, 2, 3].map((i) => N.wire('b' + i, SEG_ORDER.split('').map((sname) => ['g' + sname, i])));
        W.s = SEG_ORDER.split('').map((sname) => N.wire(sname));
        N.init();
        return { N, W };
      }
      let dec = makeDec();
      let seg = makeSeg();

      /* ---- layout ---- */
      const narrow = (w) => w < 640;
      const heightFor = (w) => {
        if (view === 'dec') {
          if (narrow(w)) return AR.DH * Math.min(1.1, (w - 52) / AR.DW) + 276;
          return Math.max(AR.DH * Math.min(1.12, (w - 226) / AR.DW) + 12, 360);
        }
        return narrow(w) ? 520 : 330;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null;
      function layoutDec() {
        const nar = narrow(c.W);
        let s, ox, oy, panel;
        if (nar) {
          s = Math.min(1.1, (c.W - 52) / AR.DW, (c.H - 276) / AR.DH);
          ox = Math.max(14, (c.W - AR.DW * s - 38) / 2);
          oy = 6;
          panel = { x: 8, y: oy + AR.DH * s + 8, w: c.W - 16, h: c.H - (oy + AR.DH * s + 8) - 6 };
        } else {
          s = Math.min(1.12, (c.W - 226) / AR.DW, (c.H - 10) / AR.DH);
          const pw = Math.max(214, Math.min(280, c.W - AR.DW * s - 26));
          ox = Math.max(6, (c.W - (AR.DW * s + 12 + pw)) / 2);
          oy = (c.H - AR.DH * s) / 2;
          panel = { x: ox + AR.DW * s + 12, y: 8, w: pw, h: c.H - 16 };
        }
        const P = (x, y) => [ox + x * s, oy + y * s];
        L = { s, P, panel, nar };
        const { N, W } = dec;
        pathRails(N, W, P);
        AR.rows.forEach((row, i) => {
          const py = row.pins[0][1];
          N.path(W.d[i], [P(AR.dataX + 11, AR.busY), P(AR.busX, AR.busY), P(AR.busX, py), P(AR.andX, py)]);
          N.path(W.y[i], [P(...row.out), P(AR.outX - 11, row.out[1])]);
        });
      }
      function layoutSeg() {
        const nar = narrow(c.W);
        // left part: pads, decoder block, display
        const lw = nar ? c.W : Math.min(470, c.W * 0.56);
        const top = 14;
        const padX = nar ? 40 : 46;
        const padY = (i) => top + 40 + (3 - i) * 48; // b3 at the top
        const blk = nar ? { x: 80, y: top + 12, w: 86, h: 210 } : { x: Math.min(150, lw * 0.3), y: top + 12, w: Math.min(118, lw * 0.25), h: 210 };
        const dispH = nar ? 112 : 166;
        const dispW = dispH * 0.64 + 58;
        const dispX = Math.min(lw - dispW - 8, blk.x + blk.w + Math.max(56, lw * 0.16));
        const disp = { x: dispX, y: top + 34, h: dispH, w: dispW };
        const outY = (k) => blk.y + 22 + k * 27;
        const table = nar ? { x: 8, y: top + 262, w: c.W - 16 } : { x: lw + 16, y: top + 18, w: c.W - lw - 24 };
        L = { nar, padX, padY, blk, disp, outY, table, lw };
        const { N, W } = seg;
        W.b.forEach((w, i) => N.path(w, [[padX + 11, padY(i)], [blk.x, padY(i)]]));
        W.s.forEach((w, k) => N.path(w, [[blk.x + blk.w, outY(k)], [disp.x, outY(k)]]));
      }

      function drawDec(dt, t) {
        const { N, W } = dec;
        const { P, s } = L;
        const active = en ? addr : -1;
        const pz = padSize(s);
        drawRails(g, N, W, P, ['A' + sub(1), 'A' + sub(0)], pz);
        W.d.forEach((w) => N.draw(g, w, { dots: [1, 2] }));
        W.y.forEach((w) => N.draw(g, w));
        AR.rows.forEach((r, i) => {
          const [x, y] = P(AR.andX, r.y);
          K.gate(g, activeLow ? 'NAND' : 'AND', x, y, AR.andW * s, AR.andH * s, { inputs: 3, busy: N.busy('and' + i), active: i === active && N.busy('and' + i) < 0, dim: i !== active });
        });
        const [px, py] = P(AR.dataX, AR.busY);
        K.pad(g, px, py, 'EN', en, Object.assign({ ring: true }, pz));
        AR.rows.forEach((r, i) => {
          const [yx, yy] = P(AR.outX, r.out[1]);
          const v = W.y[i].seen;
          const on = activeLow ? !v : !!v;
          K.pad(g, yx, yy, '', v, Object.assign({ ring: i === active }, pz));
          D.led(g, yx + ledOff(pz), yy, pz.size ? 6.5 : 8, on, activeLow ? t.warn : t.high);
          const yName = (activeLow ? '~Y' : 'Y') + sub(i), yCol = i === active ? t.accent : t.ink;
          if (L.nar) K.lbl(g, yName, yx + ledOff(pz) + 11, yy, { size: 11.5, bold: true, color: yCol });
          else K.lbl(g, yName, yx, yy - 21, { align: 'center', size: 12, bold: true, color: yCol });
        });
        // panel: equations + truth table
        const pn = L.panel;
        const cells = [['EN', 'A₁', 'A₀'].concat([0, 1, 2, 3].map((j) => (activeLow ? '~Y' : 'Y') + sub(j)))];
        const off = activeLow ? '1' : '0', on = activeLow ? '0' : '1';
        cells.push(['0', '×', '×', off, off, off, off]);
        for (let k = 0; k < 4; k++) cells.push(['1', String((k >> 1) & 1), String(k & 1)].concat([0, 1, 2, 3].map((j) => (j === k ? on : off))));
        const colW = Math.min(30, (pn.w - 8) / 7);
        const tw = colW * 7;
        const tx = pn.x + (pn.w - tw) / 2;
        const ty = pn.y + 30;
        D.label(g, activeLow ? 'Truth table (active-low)' : 'Truth table', tx + tw / 2, ty - 15, { align: 'center', size: 12, bold: true, color: t.muted });
        K.grid(g, tx, ty, cells, {
          colW, rowH: 22, headRow: true, hiRow: en ? addr + 2 : 1, sepCols: [2], monoHead: true,
          color: (r, cc, txt) => (r > 0 && cc >= 3 && txt === on ? (activeLow ? t.warn : t.high) : null),
        });
        const ey = ty + 22 * 6 + 22;
        if (!L.nar || pn.h > 200) {
          const lines = activeLow
            ? ['~Y₀ = ~(EN·~A₁·~A₀)', '~Y₁ = ~(EN·~A₁·A₀)', '~Y₂ = ~(EN·A₁·~A₀)', '~Y₃ = ~(EN·A₁·A₀)']
            : ['Y₀ = EN·~A₁·~A₀', 'Y₁ = EN·~A₁·A₀', 'Y₂ = EN·A₁·~A₀', 'Y₃ = EN·A₁·A₀'];
          lines.forEach((ln, k) => drawExpr(g, ln, tx + tw / 2, ey + k * 19, k === active ? t.accent : t.muted));
        }
        // narration
        let md;
        if (!en) md = 'Enable is **0**, so every ' + (activeLow ? 'NAND' : 'AND') + ' gate is blocked: all outputs are ' + (activeLow ? '**1** (inactive, because they are active-low)' : '**0**') + ' whatever the address says.';
        else md = 'EN = 1 and $A_1A_0 = ' + ((addr >> 1) & 1) + (addr & 1) + '$: exactly one gate has all three inputs at 1, so only output ' + (activeLow ? '$\\overline{Y_' + addr + '}$' : '**Y' + sub(addr) + '**') + ' is active' + (activeLow ? ' (it goes **low**)' : '') + '. A decoder turns a binary number into a *one-hot* signal — one line per code.';
        if (!N.idle()) md += ' *Signals are still on their way…*';
        say(md);
        ro1.set(en ? 'Y' + sub(addr) + (activeLow ? ' (low)' : '') : 'none');
        ro2.set(W.y.map((w) => w.seen).reverse().join(''));
      }

      /** Expression with ~X meaning X-bar (any token starting with ~). */
      function drawExpr(g2, text, cx, y, color) {
        const parts = text.split(/(~\(|~[A-Za-z][₀-₉]*)/).filter((p) => p !== '');
        const t = ctx.theme();
        g2.save();
        g2.font = '600 12px ' + t.mono;
        const widths = parts.map((p) => g2.measureText(p.replace('~', '')).width);
        const total = widths.reduce((a, b) => a + b, 0);
        let x = cx - total / 2;
        parts.forEach((p, i) => {
          const bar = p[0] === '~';
          const txt = bar ? p.slice(1) : p;
          g2.fillStyle = color;
          g2.textBaseline = 'middle';
          g2.fillText(txt, x, y);
          if (bar) {
            g2.strokeStyle = color;
            g2.lineWidth = 1.2;
            g2.beginPath();
            const w = txt === '(' ? total - (x - (cx - total / 2)) : g2.measureText(txt.replace(/[₀-₉]/g, '')).width;
            g2.moveTo(x + 1, y - 8);
            g2.lineTo(x + w - 1, y - 8);
            g2.stroke();
          }
          x += widths[i];
        });
        g2.restore();
      }

      function drawSeg(dt, t) {
        const { N, W } = seg;
        const { padX, padY, blk, disp, outY, table } = L;
        // input wires and pads
        W.b.forEach((w) => N.draw(g, w));
        W.s.forEach((w) => N.draw(g, w));
        [3, 2, 1, 0].forEach((i) => {
          K.pad(g, padX, padY(i), 'B' + sub(i), N.v('b' + i), { side: 'left' });
          D.label(g, String(1 << i), padX, padY(i) + 21, { align: 'center', size: 10.5, color: t.muted, mono: true });
        });
        // decoder block
        const busy = 'abcdefg'.split('').some((sname) => N.busy('g' + sname) >= 0);
        K.panel(g, blk.x, blk.y, blk.w, blk.h, { fill: busy ? K.rgba(t.glow, 0.28) : t.panel, stroke: t.ink, lw: 2.2, r: 8 });
        // keep the name clear of the segment letters along the right edge
        const bcx = L.nar ? blk.x + (blk.w - 14) / 2 : blk.x + blk.w / 2, bfs = L.nar ? 11 : 12;
        D.label(g, 'BCD to', bcx, blk.y + blk.h / 2 - 18, { align: 'center', size: bfs, bold: true });
        D.label(g, '7-segment', bcx, blk.y + blk.h / 2, { align: 'center', size: bfs, bold: true });
        D.label(g, 'decoder', bcx, blk.y + blk.h / 2 + 18, { align: 'center', size: bfs, bold: true });
        if (busy) K.ring(g, blk.x + blk.w - 14, blk.y + 14, 6, Math.max(...'abcdefg'.split('').map((sname) => N.busy('g' + sname))));
        SEG_ORDER.split('').forEach((sname, k) => {
          D.label(g, sname, blk.x + blk.w - 8, outY(k), { align: 'right', size: 11, bold: true, color: t.muted, mono: true });
        });
        // display
        const lit = {};
        SEG_ORDER.split('').forEach((sname, k) => (lit[sname] = W.s[k].seen));
        K.panel(g, disp.x, disp.y - 24, disp.w, disp.h + 48, { fill: t.dark ? '#05080f' : '#1b2130', stroke: t.line, r: 10 });
        K.seg7(g, disp.x + 30, disp.y, disp.h, lit, { labels: true, color: '#ff4d3d', off: 'rgba(255,255,255,0.07)', labelSize: 11, labelOff: '#8a93a6' });
        // truth table
        const head = ['n', 'B₃', 'B₂', 'B₁', 'B₀', 'a', 'b', 'c', 'd', 'e', 'f', 'g'];
        const cells = [head];
        for (let n = 0; n <= 9; n++) cells.push([String(n)].concat(K.bin(n, 4).split(''), segBits(n).map(String)));
        const colW = Math.max(20, Math.min(28, (table.w - 8) / 12));
        const tw = colW * 12;
        const tx = table.x + Math.max(0, (table.w - tw) / 2);
        const rowH = L.nar ? 19 : 21;
        D.label(g, 'Segment truth table (1 = segment on)', tx + tw / 2, table.y - 12, { align: 'center', size: 12, bold: true, color: t.muted });
        K.grid(g, tx, table.y, cells, {
          colW, rowH, size: 11.5, headRow: true, hiRow: bcd <= 9 ? bcd + 1 : -1, sepCols: [0, 4], monoHead: true,
          color: (r, cc, txt) => (r > 0 && cc >= 5 && txt === '1' ? t.bad : r > 0 && cc >= 5 ? t.muted : null),
        });
        if (bcd > 9) D.label(g, K.bin(bcd, 4) + ' = ' + bcd + ' is not a BCD digit — display blanked', tx + tw / 2, table.y + rowH * 11 + 14, { align: 'center', size: 12, bold: true, color: t.warn });
        const litList = SEG_ORDER.split('').filter((sname, k) => segBits(bcd)[k] && bcd <= 9);
        let md;
        if (bcd <= 9) md = 'Input $B_3B_2B_1B_0 = ' + K.bin(bcd, 4) + '$ is the BCD code for **' + bcd + '**. To draw it the decoder switches on segments **' + litList.join(', ') + '** and leaves the rest dark. Each segment output is its own Boolean function of the four inputs — read it down a column of the table.';
        else md = '$' + K.bin(bcd, 4) + '$ (= ' + bcd + ') is one of the six codes BCD never uses. Different decoder chips do different things here; this one simply blanks the display.';
        if (!N.idle()) md += ' *The decoder is still working out the new pattern…*';
        say(md);
        ro1.set(bcd <= 9 ? String(bcd) : 'invalid');
        ro2.set(bcd <= 9 ? litList.join('') || '—' : '—');
      }

      const loop = ctx.loop((dt) => {
        const cur = view === 'dec' ? dec : seg;
        if (view === 'seg' && auto) {
          autoT += dt;
          if (autoT > 1.6) {
            autoT = 0;
            setBcd((bcd + 1) % 10);
          }
        }
        cur.N.run(cur.N.t + dt * RATE);
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H + view;
        if (key !== lastKey || !L) {
          lastKey = key;
          view === 'dec' ? layoutDec() : layoutSeg();
        }
        if (view === 'dec') drawDec(dt, t);
        else drawSeg(dt, t);
        ctx.emit({ view, en, addr, bcd });
      });

      function setBcd(n) {
        bcd = (n + 16) % 16;
        bTog.forEach((tg, k) => tg.set((bcd >> (3 - k)) & 1));
        for (let i = 0; i < 4; i++) seg.N.set('b' + i, (bcd >> i) & 1);
        K.kick(loop, seg.N);
      }

      /* ---- controls ---- */
      const ro1 = ctx.readout('');
      const ro2 = ctx.readout('', { color: 'var(--good)' });
      const roLabels = () => {
        ro1.label(view === 'dec' ? 'Active output' : 'Digit');
        ro2.label(view === 'dec' ? 'Outputs Y₃…Y₀' : 'Segments lit');
      };
      roLabels();
      ctx.segmented({
        label: 'Decoder',
        options: [['dec', '2-to-4 decoder'], ['seg', 'BCD → 7-segment']],
        value: view,
        onChange: (v) => {
          view = v;
          roLabels();
          K.show(decGrp, view === 'dec');
          K.show(segGrp, view === 'seg');
          lastKey = '';
          c.fit();
          loop.redraw();
        },
      });
      const decGrp = ctx.group('Inputs');
      K.toggle(decGrp, { label: 'EN', value: en, onChange: (v) => { en = v ? 1 : 0; dec.N.set('en', en); K.kick(loop, dec.N); } });
      const aTog = [1, 0].map((b) =>
        K.toggle(decGrp, {
          label: 'A' + sub(b),
          value: (addr >> b) & 1,
          onChange: (v) => {
            addr = v ? addr | (1 << b) : addr & ~(1 << b);
            dec.N.set(b ? 's1' : 's0', (addr >> b) & 1);
            K.kick(loop, dec.N);
          },
        })
      );
      K.toggle(decGrp, {
        label: 'Active-low outputs',
        value: activeLow,
        onChange: (v) => {
          activeLow = v;
          [0, 1, 2, 3].forEach((i) => dec.N.eval('and' + i));
          K.kick(loop, dec.N);
        },
      });
      const segGrp = ctx.group('BCD input');
      const bTog = [3, 2, 1, 0].map((i) =>
        K.toggle(segGrp, {
          label: 'B' + sub(i),
          value: (bcd >> i) & 1,
          onChange: (v) => {
            bcd = v ? bcd | (1 << i) : bcd & ~(1 << i);
            seg.N.set('b' + i, (bcd >> i) & 1);
            K.kick(loop, seg.N);
          },
        })
      );
      K.button(segGrp, '−1', () => setBcd(bcd > 9 ? 9 : (bcd + 9) % 10));
      K.button(segGrp, '+1', () => setBcd(bcd >= 9 ? 0 : bcd + 1));
      K.toggle(segGrp, { label: 'Count automatically', value: auto, onChange: (v) => { auto = v; autoT = 0; if (v) K.kick(loop, seg.N); } });
      K.show(decGrp, view === 'dec');
      K.show(segGrp, view === 'seg');

      return {
        state: () => ({ view, en, addr, activeLow, bcd, segments: bcd <= 9 ? K.SEG[bcd] : '' }),
        set(p) {
          if (p.bcd != null) setBcd(p.bcd);
          if (p.addr != null) {
            addr = p.addr & 3;
            aTog.forEach((tg, k) => tg.set((addr >> (1 - k)) & 1));
            dec.N.set('s1', (addr >> 1) & 1);
            dec.N.set('s0', addr & 1);
            K.kick(loop, dec.N);
          }
        },
      };
    },
  });
  /* =====================================================================
   * full-adder — gate-level full adder and a 4-bit ripple-carry adder/subtractor
   * ===================================================================== */
  const FA = {
    DW: 612, DH: 278,
    a: [40, 52], b: [40, 112], cin: [40, 258],
    x1: { x: 150, y: 46, w: 70, h: 72 }, a1: { x: 150, y: 180, w: 64, h: 50 },
    x2: { x: 320, y: 58, w: 70, h: 72 }, a2: { x: 320, y: 150, w: 64, h: 50 },
    or: { x: 450, y: 170, w: 70, h: 60 },
    sOut: [560, 94], cOut: [560, 200],
  };
  ['x1', 'x2'].forEach((k) => (FA[k].p = K.pins('XOR', FA[k].x, FA[k].y, FA[k].w, FA[k].h, 2)));
  ['a1', 'a2'].forEach((k) => (FA[k].p = K.pins('AND', FA[k].x, FA[k].y, FA[k].w, FA[k].h, 2)));
  FA.or.p = K.pins('OR', FA.or.x, FA.or.y, FA.or.w, FA.or.h, 2);

  function rippleGeo(nar) {
    const G = nar
      ? { DW: 430, x0: 52, pitch: 88, bw: 66, bh: 58, aOff: 10, bOff: 32, xorOff: 38, xorW: 20, xorH: 20, bPin: 62, subOff: 22, aY: 26, bY: 52, busY: 76, xorY: 82, boxY: 120, sGap: 28, cx4: 16, cx3: 26, pad: 15 }
      : { DW: 780, x0: 124, pitch: 160, bw: 96, bh: 74, aOff: 16, bOff: 48, xorOff: 54, xorW: 34, xorH: 28, bPin: 90, subOff: 36, aY: 30, bY: 30, busY: 60, xorY: 70, boxY: 122, sGap: 38, cx4: 30, cx3: 40, pad: 22 };
    G.bx = (i) => G.x0 + (3 - i) * G.pitch;
    G.cy = G.boxY + G.bh / 2;
    G.subX = G.bx(0) + G.bw + (nar ? 30 : 44);
    G.sY = G.boxY + G.bh + G.sGap;
    G.v = { x: G.cx4 + 14, y: G.sY + (nar ? 30 : 20), w: nar ? 30 : 40, h: nar ? 24 : 30 };
    G.v.p = K.pins('XOR', G.v.x, G.v.y, G.v.w, G.v.h, 2);
    G.c3Y = G.v.y + G.v.h + (nar ? 16 : 22);
    G.DH = G.c3Y + 12;
    G.xor = (i) => {
      const x = G.bx(i) + G.xorOff;
      return { x, y: G.xorY, w: G.xorW, h: G.xorH, p: K.pins('XOR', x, G.xorY, G.xorW, G.xorH, 2) };
    };
    return G;
  }

  EL.sim('full-adder', {
    title: 'Full adder and ripple-carry adder',
    kind: 'animation',
    category: 'digital',
    subcategory: 'combinational',
    description: 'Watch a change on A, B or Cin travel through the five gates of a full adder, then chain four full adders and see the carry ripple from stage to stage — with an adder-subtractor and overflow flag.',
    howto:
      '* **Full adder:** each gate takes one delay unit (τ) to respond. Glowing dots are signal fronts traveling along the wires; an orange ring means a gate is busy. The trace at the bottom records every change.\n' +
      '* **4-bit ripple:** set A and B (or pick a preset) and watch carries ripple from FA₀ to FA₃. The readout tells you how long the adder took to settle after the last change. A preset first clears the adder to 0 + 0, so its time is that of a fresh addition and presets can be compared.\n' +
      '* **SUB** turns the circuit into a subtractor: every B bit is inverted by an XOR gate and the first carry-in becomes 1, so the adder computes A + B̄ + 1 = A − B. **V** flags signed overflow.',
    defaults: { view: 'fa' },
    create(root, params, ctx) {
      const RATE = 2.2;
      let view = params.view === 'ripple' ? 'ripple' : 'fa';
      let A = 0, B = 0, Cin = 0; // the automatic cycle starts at the first row of the truth table
      let auto = true, autoT = 0, combo = 0;
      let rA = 7, rB = 1, sub_ = 0;
      const say = K.narrator(ctx);

      /* ---------------- nets ---------------- */
      function makeFA() {
        const N = K.net({ wireDelay: 0.5, keep: 60 });
        N.signal('a', A); N.signal('b', B); N.signal('cin', Cin);
        ['p', 'gg', 's', 'tt', 'cout'].forEach((n) => N.signal(n, 0));
        N.gate('x1', (i) => i[0] ^ i[1], 'p', 1);
        N.gate('a1', (i) => i[0] & i[1], 'gg', 1);
        N.gate('x2', (i) => i[0] ^ i[1], 's', 1);
        N.gate('a2', (i) => i[0] & i[1], 'tt', 1);
        N.gate('o1', (i) => i[0] | i[1], 'cout', 1);
        const W = {
          ax: N.wire('a', [['x1', 0]]), aa: N.wire('a', [['a1', 0]]),
          bx: N.wire('b', [['x1', 1]]), ba: N.wire('b', [['a1', 1]]),
          px: N.wire('p', [['x2', 0]]), pa: N.wire('p', [['a2', 0]]),
          cx: N.wire('cin', [['x2', 1]]), ca: N.wire('cin', [['a2', 1]]),
          g: N.wire('gg', [['o1', 1]]), t: N.wire('tt', [['o1', 0]]),
          s: N.wire('s'), co: N.wire('cout'),
        };
        N.init();
        return { N, W };
      }
      const comp = { a: K.hist(rA), b: K.hist(rB), s: K.hist(0) };
      let tIn = 0, tOut = 0, fresh = true;
      function makeRipple() {
        const N = K.net({ wireDelay: 0.45, keep: 70 });
        N.signal('sub', sub_);
        for (let i = 0; i < 4; i++) {
          N.signal('a' + i, (rA >> i) & 1);
          N.signal('b' + i, (rB >> i) & 1);
          N.signal('bx' + i, 0);
          N.signal('s' + i, 0);
          N.signal('c' + (i + 1), 0);
          N.gate('xb' + i, (x) => x[0] ^ x[1], 'bx' + i, 1);
          N.gate('fs' + i, (x) => x[0] ^ x[1] ^ x[2], 's' + i, 2);
          N.gate('fc' + i, (x) => (x[0] + x[1] + x[2] >= 2 ? 1 : 0), 'c' + (i + 1), 2);
        }
        N.signal('v', 0);
        N.gate('vx', (x) => x[0] ^ x[1], 'v', 1);
        const W = { a: [], b: [], bx: [], subx: [], c: [], s: [] };
        for (let i = 0; i < 4; i++) {
          W.a[i] = N.wire('a' + i, [['fs' + i, 0], ['fc' + i, 0]]);
          W.b[i] = N.wire('b' + i, [['xb' + i, 0]]);
          W.subx[i] = N.wire('sub', [['xb' + i, 1]]);
          W.bx[i] = N.wire('bx' + i, [['fs' + i, 1], ['fc' + i, 1]]);
          W.s[i] = N.wire('s' + i);
        }
        W.c0 = N.wire('sub', [['fs0', 2], ['fc0', 2]]);
        for (let i = 1; i < 4; i++) W.c[i] = N.wire('c' + i, [['fs' + i, 2], ['fc' + i, 2]]);
        W.c3v = N.wire('c3', [['vx', 1]]);
        W.c4v = N.wire('c4', [['vx', 0]]);
        W.c4p = N.wire('c4');
        W.v = N.wire('v');
        N.init();
        N.onChange = (name) => {
          if (/^[ab]\d$/.test(name) || name === 'sub') {
            tIn = N.t;
            tOut = N.t;
            fresh = false;
          }
          if (/^(s\d|c4|v)$/.test(name)) tOut = N.t;
          if (/^s\d$/.test(name)) K.push(comp.s, N.t, sumBits(N), 60);
        };
        comp.s = K.hist(sumBits(N));
        comp.a = K.hist(rA);
        comp.b = K.hist(rB);
        return { N, W };
      }
      const sumBits = (N) => N.v('s0') | (N.v('s1') << 1) | (N.v('s2') << 2) | (N.v('s3') << 3);
      let fa = makeFA();
      let rc = makeRipple();
      tIn = tOut = rc.N.t;

      /* ---------------- layout ---------------- */
      const narrow = (w) => w < 640;
      const heightFor = (w) => {
        if (view === 'fa') {
          if (narrow(w)) return FA.DH * Math.min(1, (w - 36) / FA.DW) + 116 + 136;
          return FA.DH * Math.min(1.08, (w - 226) / FA.DW) + 140;
        }
        const G = rippleGeo(narrow(w));
        return G.DH * Math.min(1.08, (w - 12) / G.DW) + 172;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null, lastKey = '';

      function layoutFA() {
        const nar = narrow(c.W);
        const waveH = 120;
        let s, ox, oy, panel;
        if (nar) {
          s = Math.min(1, (c.W - 36) / FA.DW, (c.H - waveH - 126) / FA.DH);
          ox = (c.W - FA.DW * s) / 2 + 10;
          oy = 4;
          panel = { x: 8, y: oy + FA.DH * s + 6, w: c.W - 16, h: 112 };
        } else {
          s = Math.min(1.08, (c.W - 226) / FA.DW, (c.H - waveH - 20) / FA.DH);
          const pw = Math.max(210, Math.min(260, c.W - FA.DW * s - 20));
          ox = Math.max(6, (c.W - FA.DW * s - pw - 12) / 2);
          oy = 6;
          panel = { x: ox + FA.DW * s + 12, y: 8, w: pw, h: FA.DH * s };
        }
        const P = (x, y) => [ox + x * s, oy + y * s];
        const wave = { x: 8, y: c.H - waveH - 6, w: c.W - 16, h: waveH };
        L = { nar, s, P, panel, wave };
        const { N, W } = fa;
        const M = (pts) => pts.map((p) => P(p[0], p[1]));
        const pr = 51;
        const x1p = FA.x1.p.ins, a1p = FA.a1.p.ins, x2p = FA.x2.p.ins, a2p = FA.a2.p.ins, orp = FA.or.p.ins;
        N.path(W.ax, M([[pr, 52], [120, 52], [120, x1p[0][1]], x1p[0]]));
        N.path(W.aa, M([[pr, 52], [90, 52], [90, a1p[0][1]], a1p[0]]));
        N.path(W.bx, M([[pr, 112], [130, 112], [130, x1p[1][1]], x1p[1]]));
        N.path(W.ba, M([[pr, 112], [105, 112], [105, a1p[1][1]], a1p[1]]));
        N.path(W.px, M([FA.x1.p.out, [x2p[0][0], FA.x1.p.out[1]]]));
        N.path(W.pa, M([FA.x1.p.out, [262, FA.x1.p.out[1]], [262, a2p[0][1]], a2p[0]]));
        N.path(W.cx, M([[pr, 258], [292, 258], [292, x2p[1][1]], x2p[1]]));
        N.path(W.ca, M([[pr, 258], [292, 258], [292, a2p[1][1]], a2p[1]]));
        N.path(W.g, M([FA.a1.p.out, [430, FA.a1.p.out[1]], [430, orp[1][1]], orp[1]]));
        N.path(W.t, M([FA.a2.p.out, [418, FA.a2.p.out[1]], [418, orp[0][1]], orp[0]]));
        N.path(W.s, M([FA.x2.p.out, [549, FA.x2.p.out[1]]]));
        N.path(W.co, M([FA.or.p.out, [549, FA.or.p.out[1]]]));
      }

      function layoutRipple() {
        const nar = narrow(c.W);
        const G = rippleGeo(nar);
        const waveH = 158;
        const s = Math.min(1.08, (c.W - 12) / G.DW, (c.H - waveH - 14) / G.DH);
        const ox = (c.W - G.DW * s) / 2, oy = 4;
        const P = (x, y) => [ox + x * s, oy + y * s];
        const M = (pts) => pts.map((p) => P(p[0], p[1]));
        const wave = { x: 8, y: c.H - waveH - 6, w: c.W - 16, h: waveH };
        L = { nar, s, P, G, wave };
        const { N, W } = rc;
        const pr = G.pad / 2;
        for (let i = 0; i < 4; i++) {
          const bx = G.bx(i);
          const X = G.xor(i);
          N.path(W.a[i], M([[bx + G.aOff, G.aY + pr], [bx + G.aOff, G.boxY]]));
          N.path(W.b[i], M([[bx + G.bOff, G.bY + pr], [bx + G.bOff, X.p.ins[0][1]], X.p.ins[0]]));
          N.path(W.subx[i], M([[G.subX, G.aY + pr], [G.subX, G.busY], [bx + G.subOff, G.busY], [bx + G.subOff, X.p.ins[1][1]], X.p.ins[1]]));
          N.path(W.bx[i], M([X.p.out, [bx + G.bPin, X.p.out[1]], [bx + G.bPin, G.boxY]]));
          N.path(W.s[i], M([[bx + G.bw / 2, G.boxY + G.bh], [bx + G.bw / 2, G.sY - pr]]));
        }
        N.path(W.c0, M([[G.subX, G.aY + pr], [G.subX, G.cy], [G.bx(0) + G.bw, G.cy]]));
        for (let i = 1; i < 4; i++) N.path(W.c[i], M([[G.bx(i - 1), G.cy], [G.bx(i) + G.bw, G.cy]]));
        const jx = G.bx(3) + G.bw + (G.pitch - G.bw) / 2;
        N.path(W.c3v, M([[G.bx(2), G.cy], [jx, G.cy], [jx, G.c3Y], [G.cx3, G.c3Y], [G.cx3, G.v.p.ins[1][1]], G.v.p.ins[1]]));
        N.path(W.c4v, M([[G.bx(3), G.cy], [G.cx4, G.cy], [G.cx4, G.v.p.ins[0][1]], G.v.p.ins[0]]));
        N.path(W.c4p, M([[G.bx(3), G.cy], [G.cx4, G.cy], [G.cx4, G.cy - (nar ? 26 : 40)]]));
        N.path(W.v, M([G.v.p.out, [G.v.x + G.v.w + (nar ? 14 : 20), G.v.p.out[1]]]));
      }

      /* ---------------- drawing ---------------- */
      function drawFA(t) {
        const { N, W } = fa;
        const { P, s, nar } = L;
        const pz = s < 0.8 ? { size: 16, fs: 11, labelSize: 12 } : {};
        W.ax && [W.ax, W.bx, W.px, W.cx, W.g, W.t, W.s, W.co].forEach((w) => N.draw(g, w));
        N.draw(g, W.aa, { dots: [1] });
        N.draw(g, W.ba, { dots: [1] });
        N.draw(g, W.pa, { dots: [1] });
        N.draw(g, W.ca, { dots: [2] });
        const gate = (type, k, id, lab) => {
          const [x, y] = P(FA[k].x, FA[k].y);
          K.gate(g, type, x, y, FA[k].w * s, FA[k].h * s, { busy: N.busy(id), label: nar ? null : lab, labelPos: 'above' });
        };
        gate('XOR', 'x1', 'x1', 'XOR 1');
        gate('AND', 'a1', 'a1', 'AND 1');
        gate('XOR', 'x2', 'x2', 'XOR 2');
        gate('AND', 'a2', 'a2', null);
        // AND 2 is named below the G wire: above the gate, the label would be pushed into XOR 2 whenever the gate is busy
        if (!nar) D.label(g, 'AND 2', ...P(FA.a2.x + FA.a2.w * 0.42, FA.a2.y + FA.a2.h + 21), { align: 'center', size: 11, color: t.muted });
        gate('OR', 'or', 'o1', 'OR');
        // wire names
        const wl = (txt, x, y) => K.lbl(g, txt, ...P(x, y), { size: nar ? 10.5 : 11.5, color: t.muted, bold: true, align: 'center' });
        wl('P', 241, 71);
        wl('G', 250, 195);
        wl('T', 400, 164);
        K.pad(g, ...P(...FA.a), 'A', N.v('a'), pz);
        K.pad(g, ...P(...FA.b), 'B', N.v('b'), pz);
        K.pad(g, ...P(...FA.cin), 'Cin', N.v('cin'), pz);
        const sv = W.s.seen, cv = W.co.seen;
        const [sx, sy] = P(...FA.sOut), [cx, cy] = P(...FA.cOut);
        K.pad(g, sx, sy, '', sv, pz);
        K.pad(g, cx, cy, '', cv, pz);
        D.led(g, sx + (pz.size ? 20 : 25), sy, pz.size ? 7 : 9, !!sv);
        D.led(g, cx + (pz.size ? 20 : 25), cy, pz.size ? 7 : 9, !!cv);
        D.label(g, 'S (sum)', sx, sy - 22, { align: 'center', size: 12, bold: true });
        D.label(g, 'Cout', cx, cy - 22, { align: 'center', size: 12, bold: true });
        // truth table
        const pn = L.panel;
        const row = (A << 2) | (B << 1) | Cin;
        if (!nar) {
          const cells = [['A', 'B', 'Cin', 'Cout', 'S']];
          for (let k = 0; k < 8; k++) {
            const a = (k >> 2) & 1, b = (k >> 1) & 1, ci = k & 1;
            cells.push([a, b, ci, (a + b + ci) >> 1, (a + b + ci) & 1].map(String));
          }
          const colW = Math.min(40, (pn.w - 10) / 5);
          const tw = colW * 5;
          const tx = pn.x + (pn.w - tw) / 2;
          const rowH = Math.min(22, (pn.h - 70) / 9);
          D.label(g, 'Full-adder truth table', tx + tw / 2, pn.y + 8, { align: 'center', size: 12, bold: true, color: t.muted });
          K.grid(g, tx, pn.y + 22, cells, { colW, rowH, headRow: true, hiRow: row + 1, sepCols: [2], monoHead: true });
          const ey = pn.y + 22 + rowH * 9 + 18;
          D.label(g, 'S = A ⊕ B ⊕ Cin', tx + tw / 2, ey, { align: 'center', size: 12, bold: true, mono: true, color: t.accent });
          D.label(g, 'Cout = AB + Cin(A ⊕ B)', tx + tw / 2, ey + 19, { align: 'center', size: 12, bold: true, mono: true, color: t.accent });
        } else {
          const cells = [['A'], ['B'], ['Cin'], ['Cout'], ['S']];
          for (let k = 0; k < 8; k++) {
            const a = (k >> 2) & 1, b = (k >> 1) & 1, ci = k & 1;
            [a, b, ci, (a + b + ci) >> 1, (a + b + ci) & 1].forEach((v, r) => cells[r].push(String(v)));
          }
          const colW = Math.min(34, (pn.w - 52) / 8);
          const tw = 42 + colW * 8;
          K.grid(g, pn.x + (pn.w - tw) / 2, pn.y + 4, cells, { colW: [42].concat(Array(8).fill(colW)), rowH: 19, headCol: true, hiCol: row + 1, sepRows: [2], size: 11.5, monoHead: true });
        }
        // timing trace
        const span = nar ? 18 : 26;
        K.wave(g, L.wave, [
          { name: 'A', H: N.sig.a, color: t.digital },
          { name: 'B', H: N.sig.b, color: t.digital },
          { name: 'Cin', H: N.sig.cin, color: t.digital },
          { name: 'S', H: N.sig.s, color: t.good },
          { name: 'Cout', H: N.sig.cout, color: t.analog },
        ], { t0: N.t - span, t1: N.t + 0.6, now: N.t, grid: 1, labelW: 46 });
        D.label(g, '1 grid square = one gate delay τ', L.wave.x + L.wave.w - 8, L.wave.y - 7, { align: 'right', size: 10.5, color: t.muted });
        // narration
        const sum = A + B + Cin;
        let md = '$A + B + C_{in} = ' + A + ' + ' + B + ' + ' + Cin + ' = ' + sum + '$, which is binary **' + ((sum >> 1) & 1) + (sum & 1) + '**: $C_{out} = ' + (sum >> 1) + '$, $S = ' + (sum & 1) + '$. ';
        md += 'The sum is 1 when an *odd* number of inputs are 1; the carry is 1 when *at least two* are.';
        if (!N.idle()) md += ' **Propagating:** S is not final until the change has passed XOR 1 and XOR 2, and Cout not until it has passed XOR 1, AND 2 and the OR gate — the outputs may even flicker on the way.';
        say(md);
        ro1.set(A + ' + ' + B + ' + ' + Cin);
        ro2.set('Cout S = ' + (W.co.seen) + (W.s.seen));
      }

      function drawRipple(t) {
        const { N, W } = rc;
        const { P, s, G, nar } = L;
        const pz = nar ? { size: 15, fs: 10.5, labelSize: 11 } : s < 0.85 ? { size: 18, fs: 11.5 } : {};
        for (let i = 0; i < 4; i++) {
          N.draw(g, W.a[i]);
          N.draw(g, W.b[i]);
          N.draw(g, W.subx[i], { dots: i === 3 ? [] : [2] });
          N.draw(g, W.bx[i]);
          N.draw(g, W.s[i]);
        }
        N.draw(g, W.c0, { width: 4 });
        for (let i = 1; i < 4; i++) N.draw(g, W.c[i], { width: 4 });
        N.draw(g, W.c3v, { dots: [1] });
        N.draw(g, W.c4p, { width: 4 });
        N.draw(g, W.c4v, { width: 4 });
        N.draw(g, W.v);
        // XOR gates, FA boxes
        for (let i = 0; i < 4; i++) {
          const X = G.xor(i);
          const [xx, xy] = P(X.x, X.y);
          K.gate(g, 'XOR', xx, xy, X.w * s, X.h * s, { busy: N.busy('xb' + i) });
          const [bx, by] = P(G.bx(i), G.boxY);
          const bw = G.bw * s, bh = G.bh * s;
          const busy = Math.max(N.busy('fs' + i), N.busy('fc' + i));
          g.save();
          if (busy >= 0) {
            g.shadowColor = t.glow;
            g.shadowBlur = 14;
          }
          K.panel(g, bx, by, bw, bh, { fill: busy >= 0 ? K.rgba(t.glow, 0.3 + 0.3 * Math.sin(busy * Math.PI)) : t.panel, stroke: t.ink, lw: 2.2, r: 8 });
          g.restore();
          D.label(g, 'FA' + sub(i), bx + bw / 2, by + bh / 2, { align: 'center', size: nar ? 12 : 14, bold: true });
          if (busy >= 0) K.ring(g, bx + bw - 11, by + 11, 5, busy);
          if (!nar) {
            D.label(g, 'Cout', bx + 4, by + bh / 2 + 16, { size: 9.5, color: t.muted });
            D.label(g, 'Cin', bx + bw - 4, by + bh / 2 + 16, { size: 9.5, color: t.muted, align: 'right' });
          }
          // pads
          K.pad(g, ...P(G.bx(i) + G.aOff, G.aY), nar ? '' : 'A' + sub(i), N.v('a' + i), Object.assign({ side: 'above' }, pz));
          K.pad(g, ...P(G.bx(i) + G.bOff, G.bY), nar ? '' : 'B' + sub(i), N.v('b' + i), Object.assign({ side: 'above' }, pz));
          const [sx, sy] = P(G.bx(i) + G.bw / 2, G.sY);
          K.pad(g, sx, sy, 'S' + sub(i), W.s[i].seen, Object.assign({ side: 'below' }, pz));
          // carry names
          if (i > 0) {
            const [cxl, cyl] = P(G.bx(i) + G.bw + (G.pitch - G.bw) / 2, G.cy);
            D.label(g, 'C' + sub(i), cxl, cyl - 11, { align: 'center', size: nar ? 10.5 : 12, bold: true, color: N.v('c' + i) ? t.high : t.muted });
          }
        }
        if (nar) {
          D.label(g, 'A', ...P(2, G.aY), { size: 12, bold: true, color: t.muted });
          D.label(g, 'B', ...P(2, G.bY), { size: 12, bold: true, color: t.muted });
        }
        const [c0x, c0y] = P(G.bx(0) + G.bw + 14, G.cy);
        D.label(g, 'C' + sub(0), c0x, c0y - 11, { align: 'center', size: nar ? 10.5 : 12, bold: true, color: N.v('sub') ? t.high : t.muted });
        K.pad(g, ...P(G.subX, G.aY), 'SUB', N.v('sub'), Object.assign({ side: 'above', ring: true }, pz));
        const [vx, vy] = P(G.v.x, G.v.y);
        K.gate(g, 'XOR', vx, vy, G.v.w * s, G.v.h * s, { busy: N.busy('vx') });
        const [vpx, vpy] = P(G.v.x + G.v.w + (nar ? 14 : 20), G.v.p.out[1]);
        K.pad(g, vpx + (pz.size || 22) / 2, vpy, 'V', W.v.seen, Object.assign({ side: 'right', labelColor: W.v.seen ? t.bad : t.ink }, pz));
        const [c4x, c4y] = P(G.cx4, G.cy - (nar ? 26 : 40));
        K.pad(g, c4x, c4y - (pz.size || 22) / 2, 'C' + sub(4), W.c4p.seen, Object.assign({ side: 'above' }, pz));

        // timing
        const span = nar ? 18 : 28;
        const fmt4 = (v) => (nar ? String(v) : K.bin(v, 4) + ' (' + v + ')');
        K.wave(g, L.wave, [
          { name: 'A', H: comp.a, color: t.digital, bus: true, fmt: fmt4 },
          { name: 'B', H: comp.b, color: t.digital, bus: true, fmt: fmt4 },
          { name: 'C₁', H: N.sig.c1, color: t.analog },
          { name: 'C₂', H: N.sig.c2, color: t.analog },
          { name: 'C₃', H: N.sig.c3, color: t.analog },
          { name: 'C₄', H: N.sig.c4, color: t.analog },
          { name: 'S', H: comp.s, color: t.good, bus: true, fmt: fmt4 },
        ], { t0: N.t - span, t1: N.t + 0.6, now: N.t, grid: 2, labelW: 40, marks: tOut > tIn && isFinite(tIn) ? [{ t: tIn, color: t.muted }, { t: tOut, color: t.good }] : [] });
        // narration + readouts
        const res = sumBits(N);
        const exact = sub_ ? rA - rB : rA + rB;
        const sA = K.signed(rA, 4), sB = K.signed(rB, 4), sR = K.signed(res, 4);
        const settled = N.idle();
        let md = '';
        if (sub_) md += '**Subtracting:** SUB = 1 inverts every B bit and sets $C_0 = 1$, so the adder computes $A + \\overline{B} + 1 = A - B$. ';
        md += 'Each full adder must wait for the carry from the stage on its right, so carries **ripple** from FA₀ to FA₃. ';
        if (!settled) md += '*Still rippling — the sum may show wrong values until the last carry arrives.*';
        else {
          md += fresh ? 'Change a bit of A or B (or pick a preset) and watch the new carries ripple. ' : 'Settled after **' + (tOut - tIn).toFixed(1) + ' τ**. ';
          md += 'Unsigned: ' + rA + (sub_ ? ' − ' : ' + ') + rB + ' gives ' + res + (exact > 15 || exact < 0 ? ' with $C_4 = ' + N.v('c4') + '$ (the true answer ' + exact + ' does not fit in 4 bits)' : '') + '. ';
          const m = (n) => (n < 0 ? '−' + -n : String(n));
          md += 'Signed (two’s complement): ' + m(sA) + (sub_ ? ' − ' : ' + ') + (sB < 0 ? '(' + m(sB) + ')' : sB) + ' → ' + m(sR) + '. ';
          if (N.v('v')) md += '**Overflow (V = 1):** the signed answer ' + m(sub_ ? sA - sB : sA + sB) + ' is outside −8…+7, so the 4-bit result is wrong as a signed number. $V = C_4 \\oplus C_3$.';
        }
        say(md);
        ro1.set(K.bin(rA, 4) + (sub_ ? ' − ' : ' + ') + K.bin(rB, 4));
        ro2.set(K.bin(res, 4) + ' = ' + res + ' (signed ' + (sR < 0 ? '−' + -sR : sR) + ')');
        ro3.set('C₄ = ' + N.v('c4') + ', V = ' + N.v('v'));
        ro4.set(fresh ? '—' : settled ? (tOut - tIn).toFixed(1) + ' τ' : '…');
      }

      const loop = ctx.loop((dt) => {
        const t = ctx.theme();
        if (view === 'fa') {
          if (auto) {
            autoT += dt * RATE;
            if (autoT > 9) {
              autoT = 0;
              combo = (combo + 1) % 8;
              setFA((combo >> 2) & 1, (combo >> 1) & 1, combo & 1, true);
            }
          }
          fa.N.run(fa.N.t + dt * RATE);
        } else rc.N.run(rc.N.t + dt * RATE);
        c.clear();
        const key = c.W + 'x' + c.H + view;
        if (key !== lastKey || !L) {
          lastKey = key;
          view === 'fa' ? layoutFA() : layoutRipple();
        }
        view === 'fa' ? drawFA(t) : drawRipple(t);
        ctx.emit(state());
      });

      function state() {
        const N = rc.N;
        const res = sumBits(N);
        return {
          view, auto, A, B, Cin, S: (A + B + Cin) & 1, Cout: (A + B + Cin) >> 1,
          rA, rB, sub: sub_, result: res, C4: N.v('c4'), V: N.v('v'), signedResult: K.signed(res, 4),
          settle: N.idle() ? Number((tOut - tIn).toFixed(2)) : null, settled: N.idle(),
        };
      }

      function setFA(a, b, ci, fromAuto) {
        if (a != null) A = a;
        if (b != null) B = b;
        if (ci != null) Cin = ci;
        fa.N.set('a', A);
        fa.N.set('b', B);
        fa.N.set('cin', Cin);
        faTog.forEach((tg, k) => tg.set([A, B, Cin][k]));
        if (!fromAuto) K.kick(loop, fa.N);
      }
      /** Put the 4-bit adder into the settled state 0 + 0 at once and forget the trace, so that the next numbers are timed as a fresh addition. */
      function clearRipple() {
        const N = rc.N;
        for (let i = 0; i < 4; i++) {
          N.set('a' + i, 0);
          N.set('b' + i, 0);
        }
        N.set('sub', 0);
        N.settle();
        N.flatten();
        rA = rB = sub_ = 0;
        comp.a = K.hist(0);
        comp.b = K.hist(0);
        comp.s = K.hist(0);
        tIn = tOut = N.t;
        fresh = true;
      }
      function setRipple(a, b, sb) {
        if (a != null) rA = a & 15;
        if (b != null) rB = b & 15;
        if (sb != null) sub_ = sb ? 1 : 0;
        const N = rc.N;
        for (let i = 0; i < 4; i++) {
          N.set('a' + i, (rA >> i) & 1);
          N.set('b' + i, (rB >> i) & 1);
        }
        N.set('sub', sub_);
        K.push(comp.a, N.t, rA, 60);
        K.push(comp.b, N.t, rB, 60);
        aTog.forEach((tg, k) => tg.set((rA >> (3 - k)) & 1));
        bTog.forEach((tg, k) => tg.set((rB >> (3 - k)) & 1));
        subTog.set(sub_);
        K.kick(loop, N);
      }

      /* ---------------- controls ---------------- */
      const ro1 = ctx.readout('Inputs');
      const ro2 = ctx.readout('Result', { color: 'var(--good)' });
      const ro3 = ctx.readout('Flags');
      const ro4 = ctx.readout('Settled after');
      ctx.playbar(loop, {
        reset: () => {
          fa = makeFA();
          rc = makeRipple();
          tIn = tOut = rc.N.t;
          fresh = true;
          lastKey = '';
        },
      });
      const viewSeg = ctx.segmented({
        label: 'View',
        options: [['fa', 'Full adder (gates)'], ['ripple', '4-bit ripple-carry']],
        value: view,
        onChange: (v) => {
          view = v;
          syncView();
          lastKey = '';
          c.fit();
          loop.redraw();
        },
      });
      const faGrp = ctx.group('Inputs');
      const faTog = [['A', 0], ['B', 1], ['Cin', 2]].map(([lab, k]) =>
        K.toggle(faGrp, {
          label: lab,
          value: [A, B, Cin][k],
          onChange: (v) => {
            auto = false;
            autoTog.set(false);
            const arr = [A, B, Cin];
            arr[k] = v ? 1 : 0;
            setFA(arr[0], arr[1], arr[2]);
          },
        })
      );
      const autoTog = K.toggle(faGrp, { label: 'Auto-cycle all 8 inputs', value: auto, onChange: (v) => { auto = v; autoT = 0; } });
      const aGrp = ctx.group('A');
      const aTog = [3, 2, 1, 0].map((i) => K.toggle(aGrp, { label: 'A' + sub(i), value: (rA >> i) & 1, onChange: (v) => setRipple(v ? rA | (1 << i) : rA & ~(1 << i)) }));
      const bGrp = ctx.group('B');
      const bTog = [3, 2, 1, 0].map((i) => K.toggle(bGrp, { label: 'B' + sub(i), value: (rB >> i) & 1, onChange: (v) => setRipple(null, v ? rB | (1 << i) : rB & ~(1 << i)) }));
      const opGrp = ctx.group('Operation');
      const subTog = K.toggle(opGrp, { label: 'SUB (A − B)', value: sub_, onChange: (v) => setRipple(null, null, v) });
      const presets = [['', 'Presets…'], ['3,4,0', '3 + 4 (no carries)'], ['7,1,0', '7 + 1'], ['15,1,0', '15 + 1 (longest ripple)'], ['7,5,0', '7 + 5 (signed overflow)'], ['6,2,1', '6 − 2'], ['2,5,1', '2 − 5 (negative)'], ['8,1,1', '−8 − 1 (overflow)']];
      const pre = EL.ui.select({
        label: 'Try',
        options: presets,
        value: '',
        onChange: (v) => {
          if (!v) return;
          const [a, b, sb] = v.split(',').map(Number);
          clearRipple(); // a preset is timed from a settled 0 + 0, not from whatever was set before
          setRipple(a, b, sb);
          pre.input.value = '';
        },
      });
      opGrp.appendChild(pre);
      function syncView() {
        K.show(ro3, view === 'ripple');
        K.show(ro4, view === 'ripple');
        K.show(faGrp, view === 'fa');
        [aGrp, bGrp, opGrp].forEach((el) => K.show(el, view === 'ripple'));
      }
      syncView();

      return {
        state,
        set(p) {
          if (p.view && p.view !== view) {
            view = p.view;
            viewSeg.set(view);
            syncView();
            lastKey = '';
            c.fit();
          }
          if (p.auto != null) {
            auto = !!p.auto;
            autoTog.set(auto);
          }
          if (p.A != null || p.B != null || p.Cin != null) {
            auto = false;
            autoTog.set(false);
            setFA(p.A, p.B, p.Cin);
          }
          // clear: true starts from a settled 0 + 0 (as the presets do), so that the settling time is that of a fresh addition
          if (p.clear) clearRipple();
          if (p.clear || p.rA != null || p.rB != null || p.sub != null) setRipple(p.rA, p.rB, p.sub);
          loop.redraw();
        },
      };
    },
  });
})();
