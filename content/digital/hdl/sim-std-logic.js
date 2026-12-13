/* Digital → HDL: std-logic-resolution — two or three drivers on one std_logic net. The IEEE 1164
 * resolution table decides what the net reads; a simple electrical model (3.3 V, 25 Ω for a strong
 * driver, 4.7 kΩ for a weak one) shows what those values mean on a real wire: a strong 0 against a
 * strong 1 is a short circuit at half the supply ('X'), a pull-up loses against a driven 0, and 'Z'
 * is a driver that has let go. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const H = EL.hdlKit;

  const VCC = 3.3, RS = 25, RW = 4700;
  const VIL = 0.8, VIH = 2.0;
  const ELEC = { 0: [0, RS], 1: [VCC, RS], L: [0, RW], H: [VCC, RW] };

  /** Electrical view of a set of drivers. */
  function electrical(vals) {
    if (vals.some((v) => 'UXW-'.includes(v))) return { kind: 'undefined' };
    const act = vals.filter((v) => v !== 'Z');
    if (!act.length) return { kind: 'floating' };
    let gsum = 0, isum = 0;
    act.forEach((v) => {
      const [V, R] = ELEC[v];
      gsum += 1 / R;
      isum += V / R;
    });
    const V = isum / gsum;
    let I = 0;
    act.forEach((v) => {
      const [Vs, R] = ELEC[v];
      if (Vs > V) I += (Vs - V) / R;
    });
    const level = V <= VIL ? '0' : V >= VIH ? '1' : 'invalid';
    return { kind: 'ok', V, I, level };
  }

  EL.sim('std-logic-resolution', {
    title: 'std_logic: resolving several drivers on one wire',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Connect two or three drivers to one std_logic signal and see the IEEE 1164 resolution table pick the result — and what the same situation means electrically: a tri-state bus, a pull-up resistor, or a short circuit that shows up as X.',
    howto:
      '* Click a **driver** to step through the nine std_logic values, or choose its value from the lists below. Click a **cell of the table** to set drivers 1 and 2 to its row and column.\n' +
      '* The net shows the resolved value. With three drivers the table is used twice: first drivers 1 and 2, then that result with driver 3.\n' +
      '* The **electrical view** models a 3.3 V system: a strong driver (0, 1) is a 25 Ω switch to ground or supply, a weak one (L, H) a 4.7 kΩ resistor, Z is disconnected. It shows the voltage on the wire and the current that flows between the drivers.\n' +
      '* Try the presets: a tri-state bus, a bus conflict, a pull-up with an open-drain driver, two weak drivers.',
    defaults: { n: 2, d1: '1', d2: 'Z', d3: 'Z' },
    create(root, params, ctx) {
      const norm = (v) => (H.STD.includes(String(v).toUpperCase()) ? String(v).toUpperCase() : 'Z');
      let n = Number(params.n) === 3 ? 3 : 2;
      const drv = [norm(params.d1), norm(params.d2), norm(params.d3)];
      const say = K.narrator(ctx);
      let hits = [];
      let cells = [];
      let focus = -1;

      const active = () => drv.slice(0, n);
      const resolved = () => H.resolveAll(active());

      /* ---------------- layout */
      function geo(W) {
        const nar = W < 760;
        const cell = Math.min(34, Math.floor(((nar ? W - 20 : W * 0.5) - 8) / 10));
        const tableW = cell * 10;
        if (!nar) {
          const lw = W - tableW - 40;
          return { nar, cell, net: { x: 10, y: 10, w: lw, h: 250 }, table: { x: W - tableW - 14, y: 34 }, elec: { x: 10, y: 270, w: lw }, H: Math.max(34 + cell * 10 + 60, 360) };
        }
        const netH = 250;
        return { nar, cell, net: { x: 8, y: 8, w: W - 16, h: netH }, elec: { x: 8, y: 8 + netH, w: W - 16 }, table: { x: (W - tableW) / 2, y: 8 + netH + 130 }, H: 8 + netH + 130 + cell * 10 + 56 };
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;
      c.cv.tabIndex = 0;
      c.cv.setAttribute('role', 'application');
      c.cv.setAttribute('aria-label', 'Drivers on a std_logic net. Up and down arrows choose a driver, left and right change its value.');

      /* ---------------- drawing */
      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        hits = [];
        cells = [];
        drawNet(G, t);
        drawElec(G, t);
        drawTable(G, t);
        narrate();
      }

      function drawDriverSym(x, y, w, h, v, t, k) {
        // x, y: left/top of the symbol box; the output is at (x + w, y + h / 2)
        const col = H.levelCol(v);
        const ym = y + h / 2;
        const focusRing = focus === k;
        // multimeter values from the electrical view: the wire voltage, and a weak driver's resistor current
        const e = electrical(active());
        const Vn = e.kind === 'ok' ? e.V : undefined;
        K.panel(g, x - 6, y - 6, w + 12, h + 12, { r: 8, fill: K.rgba(col, t.dark ? 0.12 : 0.07), stroke: focusRing ? t.accent : K.rgba(col, 0.6), lw: focusRing ? 2.4 : 1.2 });
        if ('LHW'.includes(v)) {
          // a resistor to the rail
          const rail = v === 'H' ? y + 2 : v === 'L' ? y + h - 2 : null;
          const rx = x + w * 0.45;
          if (rail != null) {
            D.wire(g, [[rx - 10, rail], [rx + 10, rail]], { color: t.ink, width: 2, v: v === 'H' ? VCC : 0 });
            H.text(g, v === 'H' ? '+3.3 V' : 'GND', rx + 14, rail, { size: 10, color: t.muted });
          }
          const vr = Vn === undefined || v === 'W' ? undefined : v === 'L' ? Vn : VCC - Vn;
          D.resistor(g, rx, v === 'L' ? ym : y + 4, rx, v === 'L' ? y + h - 4 : ym, { len: h * 0.36, color: t.ink, ohms: v === 'W' ? undefined : RW, v: vr, i: vr === undefined ? undefined : vr / RW });
          D.wire(g, [[rx, ym], [x + w, ym]], { color: col, width: 2.4, v: Vn });
          if (v === 'W') H.text(g, '?', rx + 12, ym - 10, { size: 13, bold: true, color: t.bad });
        } else {
          const bx = x + 6, bw = w * 0.55, bh = h * 0.6;
          const by = ym - bh / 2;
          g.save();
          g.beginPath();
          g.moveTo(bx, by);
          g.lineTo(bx + bw, ym);
          g.lineTo(bx, by + bh);
          g.closePath();
          g.fillStyle = t.panel;
          g.fill();
          g.strokeStyle = v === 'Z' ? t.muted : t.ink;
          g.lineWidth = 1.8;
          g.stroke();
          g.restore();
          if (v === 'Z') {
            // enable input, switched off
            D.wire(g, [[bx + bw * 0.45, by - 10], [bx + bw * 0.45, by + bh * 0.22]], { color: t.low, width: 2 });
            H.text(g, 'en=0', bx + bw * 0.45 + 4, by - 9, { size: 9.5, color: t.muted });
            D.wire(g, [[bx + bw, ym], [x + w, ym]], { color: t.muted, width: 2, dash: [4, 4], v: Vn });
          } else D.wire(g, [[bx + bw, ym], [x + w, ym]], { color: col, width: 2.4, v: Vn });
        }
      }

      function drawNet(G, t) {
        const N = G.net;
        const r = resolved();
        const rows = n === 3 ? [0.2, 0.5, 0.8] : [0.28, 0.72];
        const symW = G.nar ? 62 : 74, symH = 46;
        const sx = N.x + (G.nar ? 60 : 92);
        const netX = sx + symW + (G.nar ? 34 : 56);
        const ys = rows.map((f) => N.y + 18 + f * (N.h - 40));
        // net line
        H.wire(g, [[netX, ys[0]], [netX, ys[ys.length - 1]]], r, { width: 4 });
        drv.slice(0, n).forEach((v, k) => {
          const y = ys[k];
          H.text(g, 'driver ' + (k + 1), N.x + 4, y - 9, { size: 11.5, bold: true, color: t.muted });
          // value chip (clickable)
          const chip = { x: N.x + 4, y: y + 1, w: G.nar ? 46 : 70, h: 26, k };
          K.panel(g, chip.x, chip.y, chip.w, chip.h, { r: 6, fill: t.panel, stroke: focus === k ? t.accent : H.levelCol(v), lw: focus === k ? 2.4 : 1.6 });
          H.text(g, "'" + v + "'", chip.x + chip.w / 2, chip.y + chip.h / 2 + 0.5, { align: 'center', size: 14, mono: true, bold: true, color: H.levelCol(v) });
          hits.push(chip);
          drawDriverSym(sx, y - symH / 2, symW, symH, v, t, k);
          hits.push({ x: sx - 6, y: y - symH / 2 - 6, w: symW + 12, h: symH + 12, k });
          H.wire(g, [[sx + symW, y], [netX, y]], v === 'Z' ? 'Z' : v);
          D.dot(g, netX, y, 4, H.levelCol(r));
          if (!G.nar) H.text(g, H.STD_NAME[v], sx + symW / 2, y + symH / 2 + 12, { align: 'center', size: 10.5, color: t.muted });
        });
        // output to a receiver
        const ym = (ys[0] + ys[ys.length - 1]) / 2;
        const ox = netX + (G.nar ? 34 : 60);
        H.wire(g, [[netX, ym], [ox, ym]], r, { width: 3 });
        D.dot(g, netX, ym, 4.5, H.levelCol(r));
        const conflict = r === 'X' || r === 'W';
        const bw = 56, bh = 40;
        g.save();
        if (conflict) {
          g.shadowColor = t.bad;
          g.shadowBlur = 14;
        }
        K.panel(g, ox, ym - bh / 2, bw, bh, { r: 8, fill: K.rgba(H.levelCol(r), t.dark ? 0.22 : 0.12), stroke: H.levelCol(r), lw: 2.4 });
        g.restore();
        H.text(g, "'" + r + "'", ox + bw / 2, ym + 0.5, { align: 'center', size: 19, mono: true, bold: true, color: H.levelCol(r) });
        H.text(g, 'net y', ox + bw / 2, ym - bh / 2 - 10, { align: 'center', size: 11.5, bold: true, color: t.ink });
        H.text(g, H.STD_NAME[r], ox + bw / 2, ym + bh / 2 + 12, { align: 'center', size: 10.5, color: H.levelCol(r) });
      }

      function drawElec(G, t) {
        const E = G.elec;
        const e = electrical(active());
        const y = E.y + 14;
        H.text(g, 'Electrical view (3.3 V, strong 25 Ω, weak 4.7 kΩ)', E.x + 4, y, { size: 11.5, bold: true, color: t.ink });
        let l1, l2, col = t.ink;
        if (e.kind === 'undefined') {
          l1 = "U, X, W and '-' are simulation values with no single electrical meaning.";
          l2 = '';
          col = t.muted;
        } else if (e.kind === 'floating') {
          l1 = 'Every driver is off: the wire floats. Its voltage drifts and a CMOS input on it may read anything — add a pull-up or pull-down.';
          l2 = '';
          col = t.warn;
        } else {
          l1 = 'Wire voltage ' + EL.util.fmt(e.V, 'V', { digits: 3 }) + ' → ' + (e.level === 'invalid' ? 'between 0.8 V and 2.0 V: not a valid level' : 'a valid ' + e.level);
          l2 = 'Current between the drivers ' + (e.I < 1e-9 ? '0 A' : EL.util.fmt(e.I, 'A', { digits: 3 })) + (e.I > 0.02 ? ' — a short circuit: the drivers overheat' : '');
          col = e.level === 'invalid' || e.I > 0.02 ? t.bad : t.ink;
        }
        const lines = H.wrap(g, l1, E.w - 8, 12, e.kind === 'ok').map((s) => [s, e.kind === 'ok']);
        if (l2) H.wrap(g, l2, E.w - 8, 12, false).forEach((s) => lines.push([s, false]));
        lines.slice(0, 5).forEach(([s, b], i) => H.text(g, s, E.x + 4, y + 22 + i * 17, { size: 12, color: col, bold: b }));
        // readouts
        roV.set(e.kind === 'ok' ? EL.util.fmt(e.V, 'V', { digits: 3 }) : e.kind === 'floating' ? 'floating' : '—');
        roI.set(e.kind === 'ok' ? (e.I < 1e-9 ? '0 A' : EL.util.fmt(e.I, 'A', { digits: 3 })) : '—');
      }

      function drawTable(G, t) {
        const T = G.table;
        const cs = G.cell;
        const vals = active();
        const r12 = H.resolve(vals[0], vals[1]);
        const step2 = n === 3 ? [H.idx(r12), H.idx(vals[2])] : null;
        const step1 = [H.idx(vals[0]), H.idx(vals[1])];
        H.text(g, n === 3 ? 'resolution table (used twice)' : 'IEEE 1164 resolution table', T.x, T.y - 18, { size: 11.5, bold: true, color: t.ink });
        for (let i = 0; i <= 9; i++) {
          for (let j = 0; j <= 9; j++) {
            const x = T.x + j * cs, y = T.y + i * cs;
            if (i === 0 && j === 0) {
              H.text(g, 'd1\\d2', x + cs / 2, y + cs / 2, { align: 'center', size: 9, color: t.muted });
              continue;
            }
            if (i === 0 || j === 0) {
              const v = H.STD[(i || j) - 1];
              const hl = (i === 0 && j - 1 === step1[1]) || (j === 0 && i - 1 === step1[0]);
              H.text(g, v, x + cs / 2, y + cs / 2 + 0.5, { align: 'center', size: 13, mono: true, bold: true, color: hl ? t.accent : t.muted });
              continue;
            }
            const a = i - 1, b = j - 1;
            const v = H.RES[a][b];
            const on1 = a === step1[0] && b === step1[1];
            const on2 = step2 && a === step2[0] && b === step2[1];
            const inRow = a === step1[0] || b === step1[1];
            g.save();
            g.fillStyle = on2 ? K.rgba(t.good, 0.35) : on1 ? K.rgba(t.accent, 0.35) : inRow ? K.rgba(t.accent, t.dark ? 0.08 : 0.05) : 'transparent';
            g.fillRect(x + 1, y + 1, cs - 2, cs - 2);
            g.strokeStyle = on1 ? t.accent : on2 ? t.good : t.line;
            g.lineWidth = on1 || on2 ? 2.2 : 0.8;
            g.strokeRect(x + 0.5, y + 0.5, cs - 1, cs - 1);
            g.restore();
            H.text(g, v, x + cs / 2, y + cs / 2 + 0.5, { align: 'center', size: cs > 28 ? 13 : 11.5, mono: true, bold: on1 || on2, color: H.levelCol(v) });
            cells.push({ x, y, w: cs, h: cs, a, b });
          }
        }
        if (n === 3) H.text(g, '① d1 with d2 = ' + r12 + '   ② that with d3 = ' + resolved(), T.x, T.y + 10 * cs + 14, { size: 11, mono: true, color: t.ink });
      }

      function narrate() {
        const v = active();
        const r = resolved();
        const strong = v.filter((x) => x === '0' || x === '1');
        let md;
        if (v.includes('U')) md = "A driver is **'U'**: it has never been assigned (no reset, no initial value). 'U' wins over everything, so the problem shows up wherever the signal is used — a helpful alarm in simulation.";
        else if (r === 'X' && strong.includes('0') && strong.includes('1')) md = "**Bus conflict.** One driver forces 0 and another forces 1. The simulator reports **'X'**; on a board the two output transistors fight, the wire sits near half the supply and tens of milliamps flow. In an FPGA design this usually means two processes drive the same signal.";
        else if (r === 'X') md = "An **'X'** (or a '-') driver makes the whole net unknown. 'X' usually comes from an earlier conflict or from arithmetic on an unknown value, and it spreads through everything it feeds.";
        else if (r === 'W') md = "Two **weak** drivers disagree (a pull-up against a pull-down): the result is **'W'**, a weak unknown. The resistors form a divider at about half the supply.";
        else if (v.every((x) => x === 'Z')) md = "Every driver is **'Z'**: nothing drives the net, so it stays 'Z'. On a real bus this wire would float — that is why buses get a pull-up or pull-down.";
        else if (strong.length && v.some((x) => x === 'H' || x === 'L')) md = "A **strong** driver beats a **weak** one: '" + strong[0] + "' wins over the pull resistor. This is how open-drain lines (I²C, interrupt lines) work: drivers only pull low, a pull-up makes the 1.";
        else if (v.filter((x) => x !== 'Z').length === 1) md = "Only one driver is enabled; the others are **'Z'** (tri-state, disconnected). The enabled driver sets the net: **'" + r + "'**. This is a correctly used tri-state bus: one talker at a time.";
        else md = "All drivers agree, so the net takes their value: **'" + r + "'**. The resolution function only matters when drivers differ.";
        say(md);
      }

      /* ---------------- controls */
      const gN = ctx.group('Drivers');
      const segN = ctx.segmented({ label: 'Number of drivers', options: [[2, '2'], [3, '3']], value: n, group: gN, onChange: (v) => { n = Number(v); refresh(); } });
      const opts = H.STD.map((v) => [v, "'" + v + "' " + H.STD_NAME[v]]);
      const sels = [0, 1, 2].map((k) => ctx.select({ label: 'Driver ' + (k + 1), options: opts, value: drv[k], group: gN, onChange: (v) => { drv[k] = norm(v); refresh(); } }));
      const gP = ctx.group('Presets');
      const PRE = [
        ['Tri-state bus', ['Z', '1', 'Z']],
        ['Bus conflict', ['0', '1', 'Z']],
        ['Pull-up, nobody pulls', ['H', 'Z', 'Z']],
        ['Pull-up, driver pulls low', ['H', '0', 'Z']],
        ['Two weak drivers', ['L', 'H', 'Z']],
        ['Uninitialized', ['U', '1', 'Z']],
      ];
      PRE.forEach(([lab, vals]) => ctx.button(lab, () => { vals.forEach((v, k) => (drv[k] = v)); refresh(); }, '', null, gP));
      const roV = ctx.readout('Wire voltage');
      const roI = ctx.readout('Current between drivers');

      function refresh() {
        segN.set(n);
        sels.forEach((s, k) => {
          s.input.value = drv[k];
          K.show(s, k < n);
        });
        draw();
        emit();
      }
      function cycle(k, d) {
        const i = H.idx(drv[k]);
        drv[k] = H.STD[(i + (d || 1) + 9) % 9];
        refresh();
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const h = H.hit(hits, p, 2);
        if (h) return cycle(h.k, 1);
        const cl = H.hit(cells, p, 0);
        if (cl) {
          drv[0] = H.STD[cl.a];
          drv[1] = H.STD[cl.b];
          refresh();
        }
      });
      c.cv.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') focus = (focus + 1) % n;
        else if (e.key === 'ArrowUp') focus = (focus - 1 + n) % n;
        else if ((e.key === 'ArrowRight' || e.key === ' ') && focus >= 0) return e.preventDefault(), cycle(focus, 1);
        else if (e.key === 'ArrowLeft' && focus >= 0) return e.preventDefault(), cycle(focus, -1);
        else return;
        e.preventDefault();
        draw();
      });
      c.cv.addEventListener('blur', () => { focus = -1; draw(); });

      let lastKey = '';
      function emit() {
        const s = api.state();
        const k = JSON.stringify(s);
        if (k !== lastKey) {
          lastKey = k;
          ctx.emit(s);
        }
      }
      const loop = ctx.loop(() => draw(), { autoplay: false });

      const api = {
        state() {
          const e = electrical(active());
          return {
            n, d1: drv[0], d2: drv[1], d3: drv[2], resolved: resolved(), conflict: resolved() === 'X' || resolved() === 'W',
            elec: e.kind, volts: e.kind === 'ok' ? Math.round(e.V * 1e5) / 1e5 : null, mA: e.kind === 'ok' ? Math.round(e.I * 1e7) / 1e4 : null,
            level: e.kind === 'ok' ? e.level : e.kind,
          };
        },
        set(p) {
          if (p.n != null) n = Number(p.n) === 3 ? 3 : 2;
          ['d1', 'd2', 'd3'].forEach((k, i) => { if (p[k] != null) drv[i] = norm(p[k]); });
          refresh();
        },
        destroy() {},
      };
      refresh();
      void loop;
      return api;
    },
  });
})();
