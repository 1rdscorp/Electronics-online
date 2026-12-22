/* Digital → Computer design: register-bus-transfer — four registers share one 8-bit bus.
 * The bus is driven either by a 4-to-1 multiplexer (select S1 S0) or by tri-state buffers (one output
 * enable per register). A value spreads along the bus when its driver changes; at the clock edge every
 * register whose load enable is 1 takes the bus value. Two enabled tri-state drivers fight: the bits on
 * which they disagree become X. Uses EL.rtlKit, EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const X = EL.rtlKit;

  const START = [12, 45, 200, 7];

  EL.sim('register-bus-transfer', {
    title: 'Register transfers over a shared bus',
    kind: 'bench',
    category: 'digital',
    subcategory: 'computer',
    description: 'Four 8-bit registers share one bus. Choose the source and the destinations, press Clock and watch the value travel and load on the edge. Compare a multiplexer bus with a tri-state bus, and see what happens when two tri-state drivers fight.',
    howto:
      '* **Multiplexer bus:** the select code $S_1S_0$ picks exactly one register to drive the bus — two sources at once are impossible by construction.\n' +
      '* **Tri-state bus:** each register has its own buffer with an output enable **OE**. Enable exactly one. Enable two with different values and the bus shows **X** where they disagree (bus contention); enable none and the bus floats (**Z**).\n' +
      '* Switch on the **load enables** LD of the destinations, then press **Clock ↑**. Every register with LD = 1 takes the bus value at the rising edge — one source, any number of destinations.\n' +
      '* The table logs every edge as a register transfer. *New values* fills the registers with random numbers.',
    defaults: { mode: 'mux' },
    create(root, params, ctx) {
      let mode = params.mode === 'tri' ? 'tri' : 'mux';
      let regs, xms, src, oe, ld, clocks, log;
      let front = 1, frontX = 0, busKey = '', edgeT = 9, loaded = [], oldVals = [], skipAnim = true;
      const say = K.narrator(ctx);
      const reduced = () => EL.settings.get('motion') === 'reduced';

      function reset(vals) {
        regs = (vals || START).slice();
        xms = [0, 0, 0, 0];
        src = 1;
        oe = [0, 1, 0, 0];
        ld = [0, 0, 0, 0];
        clocks = 0;
        log = [];
        edgeT = 9;
        loaded = [];
        busKey = '';
      }
      reset();

      /* ---------------- the bus */
      function drivers() {
        if (mode === 'mux') return [src];
        const out = [];
        for (let k = 0; k < 4; k++) if (oe[k]) out.push(k);
        return out;
      }
      function bus() {
        const dr = drivers();
        if (!dr.length) return { z: true, v: 0, xm: 255, dr, cont: false, conflict: 0 };
        let v = regs[dr[0]], xm = xms[dr[0]], conflict = 0;
        for (let i = 1; i < dr.length; i++) {
          const w = regs[dr[i]];
          conflict |= (v ^ w) | xms[dr[i]];
          xm |= xms[dr[i]];
        }
        xm |= conflict;
        return { z: false, v: v & ~xm & 255, xm: xm & 255, dr, cont: dr.length > 1, conflict };
      }
      const name = (k) => 'R' + k;
      function pendingRTL(b) {
        const dst = [0, 1, 2, 3].filter((k) => ld[k]);
        if (!dst.length) return 'no register loads';
        const from = b.z ? 'Z (nobody drives the bus)' : b.cont ? 'X (' + b.dr.map(name).join(' and ') + ' fight)' : name(b.dr[0]);
        return dst.map((k) => name(k) + ' ← ' + from).join(', ');
      }
      function clockEdge(quiet) {
        const b = bus();
        const dst = [0, 1, 2, 3].filter((k) => ld[k]);
        oldVals = regs.slice();
        dst.forEach((k) => {
          if (b.z) {
            regs[k] = 0;
            xms[k] = 255;
          } else {
            regs[k] = b.v;
            xms[k] = b.xm;
          }
        });
        clocks++;
        log.push({ n: clocks, rtl: pendingRTL(b), val: b.z ? 'Z' : b.xm ? (b.xm === 255 ? 'X' : X.bits(b.v, b.xm)) : String(b.v) });
        if (log.length > 40) log.shift();
        loaded = dst;
        edgeT = quiet || reduced() ? 9 : 0;
        if (!quiet) kick();
        ctx.emit(api.state());
      }

      /* ---------------- layout */
      function geo(W) {
        const nar = W < 600;
        const g = { nar };
        g.busY = nar ? 44 : 50;
        g.regY = nar ? 98 : 108;
        g.regH = nar ? 50 : 56;
        g.mx = nar ? 6 : 16;
        g.mw = nar ? 66 : 92;
        const x0 = g.mx + g.mw + (nar ? 12 : 26);
        const gap = nar ? 8 : 22;
        g.regW = Math.min(150, (W - x0 - (nar ? 6 : 16) - 3 * gap) / 4);
        const used = 4 * g.regW + 3 * gap;
        const xs = x0 + (W - x0 - (nar ? 6 : 16) - used) / 2;
        g.regX = [0, 1, 2, 3].map((k) => xs + k * (g.regW + gap));
        g.chan0 = g.regY + g.regH + 18;
        g.chanGap = nar ? 10 : 12;
        g.ctlY = g.chan0 + 3 * g.chanGap + (nar ? 26 : 30);
        g.logY = g.ctlY + (nar ? 46 : 40);
        g.rowH = nar ? 19 : 21;
        g.H = g.logY + g.rowH * 5 + 16;
        return g;
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;

      function kick() {
        if (reduced()) {
          front = 1;
          edgeT = 9;
          loop.redraw();
        } else if (!loop.running) loop.play();
      }

      /* ---------------- drawing */
      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        const b = bus();
        const key = mode + '|' + b.dr.join(',') + '|' + b.v + '|' + b.xm + '|' + b.z;
        const loadX = (k) => G.regX[k] + (G.nar ? 12 : 18);
        const driveX = (k) => G.regX[k] + G.regW - (G.nar ? 12 : 18);
        const busL = mode === 'mux' ? G.mx + G.mw / 2 : G.regX[0] - (G.nar ? 6 : 12);
        const busR = G.regX[3] + G.regW + (G.nar ? 2 : 8);
        if (key !== busKey) {
          busKey = key;
          front = reduced() || skipAnim ? 1 : 0;
          frontX = b.z ? busL : mode === 'mux' ? busL : b.dr.length ? driveX(b.dr[0]) : busL;
        }
        skipAnim = false;
        const busCol = b.z ? t.muted : b.xm ? t.bad : t.digital;
        const span = Math.max(busR - frontX, frontX - busL);
        const reach = front * span;
        const lit = (x) => Math.abs(x - frontX) <= reach + 0.5;

        // ---- bus line
        const busW = G.nar ? 5 : 6;
        X.wire(g, [[busL, G.busY], [busR, G.busY]], { col: K.rgba(t.muted, 0.55), w: busW, dash: b.z ? [7, 6] : null });
        if (!b.z) {
          const a = Math.max(busL, frontX - reach), z = Math.min(busR, frontX + reach);
          X.wire(g, [[a, G.busY], [z, G.busY]], { col: busCol, w: busW });
          if (front < 1) {
            [a, z].forEach((xx) => {
              if (xx > busL + 1 && xx < busR - 1) D.dot(g, xx, G.busY, 5, busCol);
            });
          }
        }
        D.label(g, 'BUS', busR, G.busY - 15, { align: 'right', size: G.nar ? 10.5 : 11.5, bold: true, color: t.muted });
        X.slash(g, busR - (G.nar ? 40 : 56), G.busY, 8, { vert: false });

        // ---- registers, load lines and drivers
        for (let k = 0; k < 4; k++) {
          const x = G.regX[k];
          // load line: bus → register (top-left)
          const lx = loadX(k);
          const on = !!ld[k];
          const tok = edgeT < 0.45 && loaded.includes(k);
          X.arrow(g, [[lx, G.busY + 3], [lx, G.regY - 1]], { col: on ? t.accent : K.rgba(t.muted, 0.6), w: on ? 2.6 : 1.5, head: 7 });
          D.dot(g, lx, G.busY, on ? 4 : 3, on ? t.accent : t.muted);
          D.label(g, 'LD' + k, lx + 5, mode === 'tri' ? G.regY - (G.nar ? 9 : 11) : G.busY + (G.nar ? 14 : 15), { size: G.nar ? 9.5 : 10.5, bold: on, color: on ? t.accent : t.muted });
          const shown = edgeT < 0.45 && loaded.includes(k) ? oldVals[k] : regs[k];
          const shownX = edgeT < 0.45 && loaded.includes(k) ? 0 : xms[k];
          const fl = loaded.includes(k) && edgeT >= 0.45 && edgeT < 1.4 ? 1 - (edgeT - 0.45) / 0.95 : 0;
          X.reg(g, x, G.regY, G.regW, G.regH, { name: name(k), nameSide: 'inside', val: shown & ~shownX & 255, xm: shownX, flash: fl, active: on, size: G.nar ? 14 : 18, binSize: G.nar ? 9 : 11 });
          // clock triangle
          g.save();
          g.strokeStyle = t.muted;
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(x, G.regY + G.regH - 14);
          g.lineTo(x + 7, G.regY + G.regH - 8);
          g.lineTo(x, G.regY + G.regH - 2);
          g.stroke();
          g.restore();
          if (tok) {
            const f = X.ease(edgeT / 0.45);
            const val = b.z ? 'Z' : b.xm ? 'X' : String(regs[k]);
            X.token(g, lx, G.busY + 6 + f * (G.regY + 8 - G.busY - 6), val, b.xm || b.z ? t.bad : t.accent, { size: G.nar ? 10 : 11 });
          }
          if (mode === 'tri') {
            const dx = driveX(k);
            const en = !!oe[k];
            const ts = G.nar ? 13 : 16;
            const tip = G.busY + 4;
            const tipY = tip + ts + (G.nar ? 6 : 10);
            const driving = en && lit(dx);
            const col = en ? (b.cont ? t.bad : t.digital) : t.muted;
            X.wire(g, [[dx, G.regY], [dx, tipY]], { col: en ? col : K.rgba(t.muted, 0.6), w: en ? 2.4 : 1.5 });
            X.tri(g, dx, tipY - ts, ts, 'up', { on: en, col });
            X.wire(g, [[dx, tipY - ts], [dx, G.busY]], { col: driving ? col : K.rgba(t.muted, 0.5), w: driving ? 2.4 : 1.3, dash: en ? null : [3, 3] });
            D.label(g, 'OE' + k, dx - ts * 0.62 - 3, tipY - ts * 0.4, { align: 'right', size: G.nar ? 9.5 : 10.5, bold: en, color: en ? col : t.muted });
          } else {
            const yk = G.chan0 + (3 - k) * G.chanGap;
            const mxIn = G.mx + (G.mw * (3 - k + 0.5)) / 4;
            const sel = src === k;
            const col = sel ? t.digital : K.rgba(t.muted, 0.65);
            const sx = x + G.regW / 2;
            X.wire(g, [[sx, G.regY + G.regH], [sx, yk], [mxIn, yk], [mxIn, G.regY + G.regH + 6]], { col, w: sel ? 2.6 : 1.4 });
          }
        }
        if (mode === 'mux') {
          const m = X.mux(g, G.mx, G.regY + 2, G.mw, G.regH + 4, {
            dir: 'up', n: 4, sel: 3 - src, slope: 0.18,
            inLabels: G.nar ? null : ['11', '10', '01', '00'],
            label: 'MUX', labelSize: G.nar ? 9.5 : 11, labelDy: G.nar ? 0 : -5,
          });
          if (G.nar) ['11', '10', '01', '00'].forEach((s, i) => D.label(g, s, m.ins[i][0], m.ins[i][1] - 8, { align: 'center', size: 8.5, color: 3 - i === src ? t.accent : t.muted }));
          X.wire(g, [m.out, [m.out[0], G.busY]], { col: lit(busL) ? t.digital : t.muted, w: 3 });
          D.dot(g, m.out[0], G.busY, 4, t.digital);
        }

        // ---- value tag on the bus
        const tagX = b.z ? (busL + busR) / 2 : mode === 'mux' ? busL + (G.nar ? 34 : 46) : Math.min(busR - 40, driveX(b.dr[0]) + (G.nar ? 28 : 38));
        const tagTxt = b.z ? (G.nar ? 'Z' : 'Z  floating') : b.xm ? (b.xm === 255 ? 'X' : X.bits(b.v, b.xm)) + (b.cont && !G.nar ? '  contention!' : '') : b.v + (G.nar ? '' : ' = ' + X.bin8(b.v));
        g.font = '700 ' + (G.nar ? 10 : 11.5) + 'px ' + t.mono;
        const tw = g.measureText(tagTxt).width + 10;
        const tx = X.clamp(tagX + (b.cont && !G.nar ? 40 : 0), busL + tw / 2, busR - (G.nar ? 34 : 44) - tw / 2);
        X.token(g, tx, G.busY - (G.nar ? 18 : 22), tagTxt, busCol, { size: G.nar ? 10 : 11.5, glow: b.xm ? 14 : 6 });

        // ---- control signals
        const ldTxt = 'LD₃LD₂LD₁LD₀ = ' + ld.slice().reverse().join('');
        const srcTxt = mode === 'mux' ? 'S₁S₀ = ' + X.bin(src, 2) : 'OE₃OE₂OE₁OE₀ = ' + oe.slice().reverse().join('');
        const y1 = G.ctlY;
        D.label(g, srcTxt + (G.nar ? '' : '     ') + (G.nar ? '' : ldTxt), 8, y1, { size: G.nar ? 11 : 12.5, bold: true, mono: true, color: t.ink });
        if (G.nar) D.label(g, ldTxt, 8, y1 + 17, { size: 11, bold: true, mono: true, color: t.ink });
        const nb = countBits(b.conflict);
        const warn = b.cont
          ? b.conflict
            ? G.nar ? '⚠ Contention: ' + b.dr.map(name).join(' vs ') + ' on ' + nb + ' bit' + (nb === 1 ? '' : 's') : '⚠ Bus contention: ' + b.dr.map(name).join(' and ') + ' drive opposite levels on ' + nb + ' bit' + (nb === 1 ? '' : 's') + ' — a short-circuit current flows'
            : G.nar ? '⚠ Two drivers enabled' : '⚠ Two drivers enabled (they agree now, but this is still a fault)'
          : b.z ? (G.nar ? 'No driver: the bus floats (Z)' : 'No driver enabled: the bus floats (Z)') : '';
        if (warn) D.label(g, warn, 8, y1 + (G.nar ? 34 : 20), { size: G.nar ? 10.5 : 12, bold: true, color: b.cont ? t.bad : t.warn });

        // ---- transfer log
        const rows = [['edge', 'register transfer', 'bus']];
        log.slice(-4).forEach((e) => rows.push(['#' + e.n, e.rtl, e.val]));
        while (rows.length < 5) rows.push(['', '', '']);
        const cw0 = G.nar ? 42 : 56, cw2 = G.nar ? 64 : 96;
        const cw1 = Math.max(120, c.W - 16 - cw0 - cw2 - 8);
        K.grid(g, 12, G.logY, rows, { colW: [cw0, cw1, cw2], rowH: G.rowH, size: G.nar ? 10 : 11.5, headRow: true, hiRow: log.length ? Math.min(4, log.length) : -1, color: (r, col, txt) => (/X|Z/.test(txt) && r > 0 && col > 0 ? t.bad : null) });

        // ---- readouts and narration
        roBus.set(b.z ? 'Z (floating)' : b.xm ? X.bits(b.v, b.xm) : b.v + ' (' + X.bin8(b.v) + ')');
        roNext.set(pendingRTL(b));
        roClk.set(String(clocks));
        let md;
        const many = (b.dr.length === 2 ? 'Two' : 'Several') + ' tri-state buffers are enabled at once. ';
        if (b.cont && b.conflict) md = many + 'Where ' + b.dr.map(name).join(' and ') + ' disagree, one output pulls the wire up while another pulls it down: the level is undefined (**X**) and a large current flows between the drivers. Disable all but one of them.';
        else if (b.cont) md = many + b.dr.map(name).join(' and ') + ' hold the same value right now, so no wire is fought over — but as soon as one of them changes, the outputs pull against each other. Only one driver may be enabled: disable the others.';
        else if (b.z) md = 'Every output enable is 0, so the bus is not driven by anyone and floats (**Z**). A register loaded now would store garbage.';
        else if (!ld.some(Boolean)) md = name(b.dr[0]) + ' drives the bus. Switch on the load enable of one or more destination registers and press **Clock ↑**.';
        else md = 'At the next rising edge: **' + pendingRTL(b) + '**. ' + (ld.filter(Boolean).length > 1 ? 'One bus value can be loaded into several registers in the same clock cycle.' : 'Every other register keeps its value.');
        say(md);
      }
      function countBits(m) {
        let n = 0;
        for (; m; m &= m - 1) n++;
        return n;
      }

      const loop = ctx.loop((dt) => {
        let busy = false;
        if (front < 1) {
          front = Math.min(1, front + dt * 1.7);
          busy = true;
        }
        if (edgeT < 1.4) {
          edgeT += dt;
          busy = true;
        }
        draw();
        if (!busy) loop.pause();
      }, { autoplay: false });

      /* ---------------- controls */
      const gBus = ctx.group('Bus');
      const segMode = ctx.segmented({ label: 'Bus driven by', options: [['mux', 'multiplexer'], ['tri', 'tri-state buffers']], value: mode, group: gBus, onChange: (v) => setMode(v) });
      const gSrc = ctx.group('Source');
      const segSrc = ctx.segmented({ label: 'Select $S_1S_0$', options: [[0, 'R0 (00)'], [1, 'R1 (01)'], [2, 'R2 (10)'], [3, 'R3 (11)']], value: src, group: gSrc, onChange: (v) => { src = Number(v); changed(); } });
      const oeT = [0, 1, 2, 3].map((k) => ctx.toggle({ label: 'OE' + k, value: !!oe[k], group: gSrc, onChange: (v) => { oe[k] = v ? 1 : 0; changed(); } }));
      const gLd = ctx.group('Load enables');
      const ldT = [0, 1, 2, 3].map((k) => ctx.toggle({ label: 'LD' + k, value: !!ld[k], group: gLd, onChange: (v) => { ld[k] = v ? 1 : 0; changed(); } }));
      const gAct = ctx.group('Clock');
      ctx.button('Clock ↑', () => clockEdge(false), 'primary', null, gAct);
      ctx.button('New values', () => { regs = [0, 1, 2, 3].map(() => Math.floor(Math.random() * 256)); xms = [0, 0, 0, 0]; changed(); }, '', null, gAct);
      ctx.button('Reset', () => { reset(); syncCtl(); changed(); }, '', null, gAct);
      const roBus = ctx.readout('Bus');
      const roNext = ctx.readout('Next edge');
      const roClk = ctx.readout('Clock edges');

      function syncCtl() {
        segMode.set(mode);
        segSrc.set(src);
        K.show(segSrc, mode === 'mux');
        oeT.forEach((el, k) => {
          el.input.checked = !!oe[k];
          K.show(el, mode === 'tri');
        });
        ldT.forEach((el, k) => (el.input.checked = !!ld[k]));
      }
      function changed() {
        kick();
        loop.redraw();
        ctx.emit(api.state());
      }
      function setMode(v) {
        mode = v === 'tri' ? 'tri' : 'mux';
        if (mode === 'tri') oe = [0, 1, 2, 3].map((k) => (k === src ? 1 : 0));
        else {
          const d = oe.findIndex(Boolean);
          if (d >= 0) src = d;
        }
        syncCtl();
        changed();
      }
      syncCtl();

      const api = {
        state() {
          const b = bus();
          return {
            mode, src: mode === 'mux' ? src : b.dr.length === 1 ? b.dr[0] : -1,
            oe: oe.slice(), ld: ld.slice(),
            R0: xms[0] ? null : regs[0], R1: xms[1] ? null : regs[1], R2: xms[2] ? null : regs[2], R3: xms[3] ? null : regs[3],
            regs: regs.map((v, k) => (xms[k] ? null : v)), unknown: xms.map((m) => (m ? 1 : 0)),
            bus: b.z || b.xm ? null : b.v, busState: b.z ? 'float' : b.cont ? 'contention' : 'driven',
            contention: b.cont, conflict: b.cont && b.conflict ? 1 : 0, drivers: b.dr.length,
            floating: b.z, clocks, next: pendingRTL(b), last: log.length ? log[log.length - 1].rtl : '',
          };
        },
        set(p) {
          if (p.reset) reset(p.regs);
          if (p.mode != null && p.mode !== mode) setMode(p.mode);
          if (p.regs) {
            regs = p.regs.map((v) => X.u8(Number(v)));
            xms = [0, 0, 0, 0];
          }
          if (p.src != null) src = Number(p.src) & 3;
          if (p.oe) oe = [0, 1, 2, 3].map((k) => (p.oe[k] ? 1 : 0));
          if (p.ld) ld = [0, 1, 2, 3].map((k) => (p.ld[k] ? 1 : 0));
          if (p.clock) for (let i = 0; i < Number(p.clock); i++) clockEdge(true);
          (p.ops || []).forEach((op) => {
            if (op.src != null) src = Number(op.src) & 3;
            if (op.oe) oe = [0, 1, 2, 3].map((k) => (op.oe[k] ? 1 : 0));
            if (op.ld) ld = [0, 1, 2, 3].map((k) => (op.ld[k] ? 1 : 0));
            clockEdge(true);
          });
          syncCtl();
          front = 1;
          edgeT = 9;
          skipAnim = true;
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      // first frame: R1 is on the bus, nothing loads yet
      return api;
    },
  });
})();
