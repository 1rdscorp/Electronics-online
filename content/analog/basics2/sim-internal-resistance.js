/* Conductors, sources and meters — lab bench: internal-resistance
 * A real battery is an ideal EMF E in series with a small internal resistance r. Connect a variable
 * load, read the terminal voltage and the current, log readings and plot the load power against R_L
 * (log scale) or the terminal voltage against the current. The power peaks when R_L = r.
 *
 * Model: I = E/(R_L + r), V = I·R_L, P_L = I²R_L, P_r = I²r, efficiency = R_L/(R_L + r).
 * The "mystery box" hides E and r so the lab can ask the learner to find them.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;

  const SOURCES = {
    aa: { name: 'AA alkaline, fresh', E: 1.58, r: 0.15 },
    aaold: { name: 'AA alkaline, worn', E: 1.32, r: 1.2 },
    nine: { name: '9 V alkaline', E: 9.4, r: 1.7 },
    liion: { name: 'Li-ion 18650', E: 3.9, r: 0.05, danger: true },
    lead: { name: '12 V lead-acid', E: 12.7, r: 0.02, danger: true },
    box: { name: 'Mystery box', E: 6, r: 15, hidden: true },
  };
  // E12 values from 1 mΩ to 10 kΩ
  const RLIST = (function () {
    const out = [];
    for (let e = -3; e <= 3; e++) U.E.E12.forEach((m) => out.push(Number((m * Math.pow(10, e)).toPrecision(3))));
    out.push(10000);
    return out;
  })();
  const NICE = [1, 1.2, 1.6, 2, 2.4, 3.2, 4, 6, 8, 10];
  function niceMax(v) {
    if (!(v > 0)) return 1;
    const e = Math.floor(Math.log10(v));
    const m = v / Math.pow(10, e);
    const k = NICE.find((x) => x >= m - 1e-9) || 10;
    return k * Math.pow(10, e);
  }
  const ohmShort = (R) => (R >= 1000 ? U.sig(R / 1000, 3) + 'k' : U.sig(R, 3));
  const meterText = (v, unit) => EL.b2Kit.meterText(v, unit);

  EL.sim('internal-resistance', {
    title: 'Battery under load: internal resistance and maximum power',
    kind: 'bench',
    category: 'analog',
    subcategory: 'basics',
    description: 'Load a real battery with a variable resistor and watch the terminal voltage sag. Log readings, find the internal resistance and see the load power peak when the load matches it.',
    howto:
      '* Pick a **source**. Inside the dashed box every battery is an ideal EMF $E$ in series with an internal resistance $r$.\n' +
      '* Switch the load **off** to read the open-circuit voltage (that is $E$). Switch it **on** and the current makes a drop $I r$ inside the battery, so the terminal voltage falls.\n' +
      '* Change $R_L$ and press **Log reading** to add a point to the graph. The load power peaks when $R_L = r$.\n' +
      '* **V against I** shows the same data as a straight line: it starts at $E$ and its slope is $-r$.\n' +
      '* The **mystery box** hides $E$ and $r$: measure them, then use **Reveal** to check.',
    defaults: { source: 'nine', RL: 10, connected: true, view: 'power', theory: true },
    create(root, params, ctx) {
      const K = EL.b2Kit;
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.round((Math.min(w, 430) * 820) / 340) : Math.min(500, Math.round((w * 440) / 860))) });
      const g = c.g;
      let source = SOURCES[params.source] ? params.source : 'nine';
      let ri = K.nearest(RLIST, Number(params.RL) || 10);
      let connected = params.connected !== false;
      let view = params.view === 'vi' ? 'vi' : 'power';
      let theory = params.theory !== false;
      let revealed = !!params.reveal;
      let log = [];
      let phase = 0;
      let lastNote = '';

      const S = () => SOURCES[source];
      const hidden = () => !!S().hidden && !revealed;
      function calc(RL) {
        const { E, r } = S();
        const on = connected;
        const I = on ? E / (RL + r) : 0;
        const V = on ? I * RL : E;
        return { E, r, RL, I, V, P: I * I * RL, Pr: I * I * r, eff: on ? RL / (RL + r) : 1, Isc: E / r, Pmax: (E * E) / (4 * r) };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        if (c.W >= 620) return { VW: 860, VH: 440, circ: { x: 6, y: 6, w: 446, h: 428 }, graph: { x: 462, y: 6, w: 392, h: 428 } };
        return { VW: 340, VH: 820, circ: { x: 4, y: 6, w: 332, h: 420 }, graph: { x: 4, y: 434, w: 332, h: 380 } };
      }

      /* ------------------------------------------------------------ circuit */
      function drawCircuit(T, b, m) {
        const narrow = b.w < 400;
        K.panel(g, b.x, b.y, b.w, b.h, 'CIRCUIT');
        const bx = b.x + (narrow ? 12 : 18);
        const by = b.y + 48;
        const bw = narrow ? 122 : 148;
        const bh = 232;
        const yT = by + 36;
        const yB = by + bh - 36;
        const ym = (yT + yB) / 2;
        const xi = bx + 40;
        const xt = bx + bw;
        const xv = xt + (narrow ? 40 : 58);
        const xr = b.x + b.w - (narrow ? 36 : 54);
        const xa = xv + (xr - xv) * 0.36;
        const xs1 = xa + 24;
        const xs2 = xr - 14;
        const on = connected;
        const hot = (p) => Math.max(0, Math.min(1, p / m.Pmax));

        // source name
        D.label(g, S().name, bx, by - 14, { size: 12.5, bold: true, color: T.ink });
        // inside the battery
        if (hidden()) {
          g.save();
          D.roundRect(g, bx, by, bw, bh, 10);
          g.fillStyle = T.dark ? '#2f343d' : '#5a6270';
          g.fill();
          g.restore();
          D.label(g, '?', bx + bw / 2, by + bh / 2, { size: 64, bold: true, color: '#e8ecf2', align: 'center' });
          D.label(g, 'E = ?   r = ?', bx + bw / 2, by + bh / 2 + 52, { size: 12, color: '#e8ecf2', align: 'center', mono: true });
          D.wire(g, [[bx + bw - 6, yT], [xt, yT]], { v: m.V });
          D.wire(g, [[bx + bw - 6, yB], [xt, yB]], { v: 0 });
          // the closed box's terminals, for the multimeter: the current leaves by + and comes back by −
          D.meterPin(g, bx + bw - 6, yT, { i: m.I });
          D.meterPin(g, bx + bw - 6, yB, { i: -m.I });
        } else {
          K.dashBox(g, bx, by, bw, bh, K.alpha(T.muted, 0.9), 10);
          D.label(g, S().hidden ? 'box, revealed' : 'inside the battery', bx + 8, by + 13, { size: 10.5, color: T.muted });
          // internal resistance (glows with the heat made inside)
          const glowIn = on ? hot(m.Pr) : 0;
          // the current climbs through r from the EMF to the + terminal: from its second end to its first
          D.resistor(g, xi, yT, xi, yT + 86, { ohms: m.r, v: -m.I * m.r, i: -m.I, len: 48, label: 'r', value: U.fmt(m.r, 'Ω'), glow: glowIn > 0.05 ? K.alpha(T.bad, Math.min(0.9, 0.25 + glowIn)) : null, color: glowIn > 0.05 ? K.mix(T.wire, T.bad, glowIn) : null });
          // ideal EMF
          const ey = yB - 50;
          // potentials above the − terminal, for the multimeter (the ideal EMF is drawn by hand)
          D.wire(g, [[xi, yT + 86], [xi, ey - 22]], { v: m.E });
          D.wire(g, [[xi, ey + 22], [xi, yB]], { v: 0 });
          // the hand-drawn EMF, for the multimeter: + end at the top, the current climbs through it
          D.meterPart(g, 'source', xi, ey - 22, xi, ey + 22, { type: 'dc', v: m.E, i: -m.I });
          g.save();
          g.strokeStyle = T.wire;
          g.lineWidth = 2.5;
          g.fillStyle = T.simBg;
          g.beginPath();
          g.arc(xi, ey, 22, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, '+', xi, ey - 10, { size: 15, bold: true, color: T.pos, align: 'center' });
          D.label(g, '−', xi, ey + 10, { size: 15, bold: true, color: T.neg, align: 'center' });
          D.label(g, 'E', xi + 30, ey - 8, { size: 13, bold: true, color: T.ink });
          D.label(g, U.fmt(m.E, 'V'), xi + 30, ey + 9, { size: 12, mono: true, color: T.muted });
          D.label(g, narrow ? 'ideal' : 'ideal source', xi + 30, ey + 25, { size: 10, color: T.muted });
          D.wire(g, [[xi, yT], [xt, yT]], { v: m.V });
          D.wire(g, [[xi, yB], [xt, yB]], { v: 0 });
        }
        // external wiring
        D.wire(g, [[xt, yT], [xs1, yT]], { v: m.V });
        D.switch(g, xs1, yT, xs2, yT, { closed: on, len: Math.min(40, xs2 - xs1 - 6), i: m.I, v: on ? 0 : m.V, toggle: () => tgOn.flip() });
        D.wire(g, [[xs2, yT], [xr, yT]], { v: on ? m.V : 0 });
        const glowL = on ? hot(m.P) : 0;
        D.resistor(g, xr, yT, xr, yB, { ohms: m.RL, v: on ? m.V : 0, i: m.I, len: 62, label: 'R_{L}', value: U.fmt(m.RL, 'Ω'), labelSide: 1, glow: glowL > 0.05 ? K.alpha(T.warn, Math.min(0.9, 0.25 + glowL)) : null });
        D.arrow(g, xr - 16, ym + 26, xr + 16, ym - 26, { color: T.muted, width: 1.6, head: 7 });
        D.wire(g, [[xr, yB], [xt, yB]], { v: 0 });
        D.wire(g, [[xv, yT], [xv, yB]]);
        // current flow (conventional: out of + through the load, back into −, up through the cell)
        if (on && m.I > 0) {
          const path = hidden()
            ? [[xt, yT], [xr, yT], [xr, yB], [xt, yB]]
            : [[xi, yB - 72], [xi, yT], [xr, yT], [xr, yB], [xi, yB], [xi, yB - 28]];
          D.flow(g, path, phase, { spacing: 24 });
        }
        // meters on top of the wiring: ammeter in series, voltmeter across the terminals
        D.meterSymbol(g, xa, yT, 'A', { color: T.trace2, i: m.I });
        D.meterSymbol(g, xv, ym, 'V', { color: T.trace1, v: m.V, i: 0 });
        D.dot(g, xv, yT, 3.5);
        D.dot(g, xv, yB, 3.5);
        // terminals
        [[yT, T.pos, '+', -13], [yB, T.neg, '−', 14]].forEach(([y, col, s, dy]) => {
          g.save();
          g.fillStyle = col;
          g.beginPath();
          g.arc(xt, y, 6, 0, Math.PI * 2);
          g.fill();
          g.restore();
          D.label(g, s, xt + 13, y + dy, { size: 15, bold: true, color: col, align: 'center' });
        });
        // meters
        const ly = by + bh + 26;
        const lw = (b.w - (narrow ? 36 : 48)) / 2;
        const lx1 = b.x + (narrow ? 12 : 18);
        const lx2 = lx1 + lw + (narrow ? 12 : 12);
        D.label(g, 'Voltmeter (terminals)', lx1, ly - 10, { size: 11, bold: true, color: T.muted });
        D.label(g, 'Ammeter', lx2, ly - 10, { size: 11, bold: true, color: T.muted });
        D.lcd(g, lx1, ly, lw, 34, meterText(m.V, 'V'), { size: 17 });
        D.lcd(g, lx2, ly, lw, 34, meterText(m.I, 'A'), { size: 17 });
        // power split
        const py = ly + 66;
        const pw = b.w - (narrow ? 24 : 36);
        const px = b.x + (narrow ? 12 : 18);
        const tot = m.P + m.Pr;
        D.label(g, 'Where the power goes', px, py - 12, { size: 11, bold: true, color: T.muted });
        g.save();
        D.roundRect(g, px, py, pw, 12, 6);
        g.fillStyle = K.alpha(T.ink, T.dark ? 0.12 : 0.08);
        g.fill();
        if (tot > 0 && !hidden()) {
          const f = m.P / tot;
          g.save();
          D.roundRect(g, px, py, pw, 12, 6);
          g.clip();
          g.fillStyle = T.warn;
          g.fillRect(px, py, pw * f, 12);
          g.fillStyle = T.bad;
          g.fillRect(px + pw * f, py, pw * (1 - f), 12);
          g.restore();
        }
        g.restore();
        const hideNums = hidden();
        if (hideNums && on) D.label(g, 'split hidden', px + pw / 2, py + 6, { size: 10, color: T.muted, align: 'center' });
        D.label(g, 'load ' + (on ? U.fmt(m.P, 'W') : '0 W'), px, py + 26, { size: 11.5, color: T.ink, mono: true });
        D.label(g, 'inside ' + (on ? (hideNums ? '?' : U.fmt(m.Pr, 'W')) : '0 W'), px + pw, py + 26, { size: 11.5, color: T.ink, mono: true, align: 'right' });
        if (on && !hideNums) D.label(g, 'efficiency ' + Math.round(m.eff * 100) + ' %', px + pw / 2, py + 26, { size: 11, color: T.muted, align: 'center' });
      }

      /* ------------------------------------------------------------ graph */
      function decades() {
        const cdec = Math.round(Math.log10(S().r));
        let d0 = cdec - 2;
        let d1 = cdec + 2;
        if (d0 < -3) { d1 += -3 - d0; d0 = -3; }
        if (d1 > 4) { d0 -= d1 - 4; d1 = 4; }
        return [d0, d1];
      }
      function drawGraph(T, b, m) {
        const narrow = b.w < 360;
        const showTheory = theory && !hidden();
        K.panel(g, b.x, b.y, b.w, b.h, view === 'power' ? 'LOAD POWER AGAINST LOAD RESISTANCE' : 'TERMINAL VOLTAGE AGAINST CURRENT');
        const r = { x: b.x + 52, y: b.y + 48, w: b.w - 52 - (view === 'power' ? 44 : 20), h: b.h - 48 - 92 };
        if (view === 'power') {
          const [d0, d1] = decades();
          let pk = m.Pmax;
          log.forEach((p) => (pk = Math.max(pk, p.P)));
          const ymax = niceMax(pk * 1.08);
          // the axes are drawn in decades counted from the left edge, so the vertical axis sits there
          const m0 = D.axes(g, r, { x: [0, d1 - d0], y: [0, ymax], ticksX: d1 - d0, ticksY: 4, fmtX: (v) => ohmShort(Math.pow(10, v + d0)), fmtY: (v) => U.sig(v, 3), xLabel: 'R_{L} in Ω (log scale)', yLabel: 'P_{L} (W)' });
          const map = { X: (lr) => m0.X(lr - d0), Y: m0.Y };
          const X = (R) => map.X(Math.log10(R));
          // right axis: efficiency
          if (showTheory) {
            for (let j = 0; j <= 4; j++) D.label(g, j * 25 + '%', r.x + r.w + 5, r.y + r.h - (j * r.h) / 4, { size: 10, mono: true, color: T.muted });
            const eff = [];
            const pts = [];
            for (let i = 0; i <= 160; i++) {
              const lr = d0 + ((d1 - d0) * i) / 160;
              const R = Math.pow(10, lr);
              const I = m.E / (R + m.r);
              pts.push([lr, I * I * R]);
              eff.push([lr, (R / (R + m.r)) * ymax]);
            }
            D.plot(g, map, eff, { color: T.muted, width: 1.4, dash: [5, 4] });
            D.plot(g, map, pts, { color: T.warn, width: 2.4 });
            const xp = X(m.r);
            g.save();
            g.strokeStyle = K.alpha(T.ink, 0.35);
            g.setLineDash([3, 4]);
            g.beginPath();
            g.moveTo(xp, r.y + r.h);
            g.lineTo(xp, map.Y(m.Pmax));
            g.stroke();
            g.restore();
            K.tag(g, 'R_{L} = r', xp, r.y + r.h - 12, { align: 'center', size: 11, bold: true });
            K.tag(g, 'P_{max} = ' + U.fmt(m.Pmax, 'W'), Math.min(r.x + r.w - 4, Math.max(r.x + 4, xp)), map.Y(m.Pmax) - 12, { align: xp > r.x + r.w * 0.6 ? 'right' : xp < r.x + r.w * 0.3 ? 'left' : 'center', size: 11 });
          }
          log.forEach((p) => {
            const lr = Math.log10(p.RL);
            if (lr < d0 || lr > d1) return;
            D.dot(g, map.X(lr), map.Y(p.P), 4.5, T.trace2);
          });
          if (connected) {
            const lr = Math.max(d0, Math.min(d1, Math.log10(m.RL)));
            const out = Math.log10(m.RL) < d0 || Math.log10(m.RL) > d1;
            g.save();
            g.strokeStyle = T.analog;
            g.lineWidth = 2.2;
            g.beginPath();
            g.arc(map.X(lr), map.Y(Math.min(ymax, m.P)), 6.5, 0, Math.PI * 2);
            g.stroke();
            g.restore();
            if (out) K.tag(g, 'off scale', map.X(lr), map.Y(Math.min(ymax, m.P)) - 14, { size: 10, align: 'center', color: T.muted });
          }
        } else {
          let imax = m.Isc;
          log.forEach((p) => (imax = Math.max(imax, p.I)));
          const xmax = niceMax(imax * 1.02);
          const ymax = niceMax(m.E * 1.05);
          const map = D.axes(g, r, { x: [0, xmax], y: [0, ymax], ticksX: narrow ? 4 : 4, ticksY: 4, fmtX: (v) => U.sig(v, 3), fmtY: (v) => U.sig(v, 3), xLabel: 'I (A)', yLabel: 'V (V)' });
          if (showTheory) {
            const i1 = Math.min(m.Isc, xmax);
            D.plot(g, map, [[0, m.E], [i1, m.E - i1 * m.r]], { color: T.warn, width: 2.4 });
            K.tag(g, 'E = ' + U.fmt(m.E, 'V') + ' (open circuit)', map.X(0) + 6, map.Y(m.E) - 12, { size: 11 });
            const im = Math.min(m.Isc, xmax) * 0.55;
            K.tag(g, 'slope = −r', map.X(im) + 8, map.Y(m.E - im * m.r) + 6, { size: 11, bold: true });
            if (m.Isc <= xmax * 1.001) K.tag(g, 'I_{sc} = E/r = ' + U.fmt(m.Isc, 'A'), map.X(m.Isc), r.y + r.h - 14, { size: 11, align: 'right' });
          }
          log.forEach((p) => D.dot(g, map.X(p.I), map.Y(p.V), 4.5, T.trace2));
          g.save();
          g.strokeStyle = T.analog;
          g.lineWidth = 2.2;
          g.beginPath();
          g.arc(map.X(Math.min(xmax, m.I)), map.Y(m.V), 6.5, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        // legend
        const ly = b.y + b.h - 22;
        let lx = b.x + 14;
        const item = (draw, text) => {
          draw(lx, ly);
          lx += 24 + D.label(g, text, lx + 22, ly, { size: 11, color: T.muted }) + 14;
        };
        if (showTheory) {
          item((x, y) => D.plot(g, { X: (v) => v, Y: (v) => v }, [[x, y], [x + 18, y]], { color: T.warn, width: 2.4 }), 'theory');
          if (view === 'power') item((x, y) => D.plot(g, { X: (v) => v, Y: (v) => v }, [[x, y], [x + 18, y]], { color: T.muted, width: 1.4, dash: [5, 4] }), narrow ? 'efficiency' : 'efficiency (right axis)');
        }
        item((x, y) => D.dot(g, x + 9, y, 4.5, T.trace2), 'logged (' + log.length + ')');
        if (!narrow || !showTheory || view !== 'power') {
          item((x, y) => {
            g.save();
            g.strokeStyle = T.analog;
            g.lineWidth = 2.2;
            g.beginPath();
            g.arc(x + 9, y, 6, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }, 'now');
        }
        if (hidden()) D.label(g, 'Theory curve hidden until you reveal the box.', b.x + 14, ly - 22, { size: 11, color: T.muted });
      }

      /* ------------------------------------------------------------ narration */
      function narrate(m) {
        const src = S();
        let md;
        const near = connected && Math.abs(Math.log10(m.RL / m.r)) < 0.06;
        if (hidden()) {
          if (!connected) md = '**Open circuit.** No current flows, so nothing is lost inside the box: the voltmeter reads the EMF, **' + meterText(m.V, 'V') + '**. Now connect a load and see how far the voltage falls.';
          else md = 'With $R_L$ = ' + U.fmt(m.RL, 'Ω') + ' the box delivers ' + meterText(m.I, 'A') + ' at ' + meterText(m.V, 'V') + '. The missing volts are lost inside: $r = (E - V)/I$. Log several loads and find the one that gives the most power.';
        } else if (!connected) {
          md = '**Open circuit:** no current, so no voltage is dropped across $r$. The voltmeter reads the full EMF, **' + U.fmt(m.E, 'V') + '**.';
        } else if (src.danger && m.RL < m.r * 2) {
          md = '**Danger: this is close to a short circuit.** ' + U.fmt(m.I, 'A') + ' flows and ' + U.fmt(m.Pr, 'W') + ' heats the inside of the battery. A real ' + src.name + ' would melt wires, weld tools and could burst or catch fire. Never short a low-resistance battery.';
        } else if (near) {
          // the E12 steps of the slider only land exactly on r for some sources
          if (Math.abs(m.RL / m.r - 1) < 0.005) md = '**$R_L = r$: maximum power.** The load gets ' + U.fmt(m.P, 'W') + ', the most this source can deliver, but the battery heats itself just as much: the efficiency is only **50 %**.';
          else md = '**$R_L \\approx r$: almost maximum power.** The load gets ' + U.fmt(m.P, 'W') + ', within 1 % of the most this source can deliver (that takes a load of exactly $r$ = ' + U.fmt(m.r, 'Ω') + '). The battery heats itself about as much as the load: the efficiency is **' + Math.round(m.eff * 100) + ' %**, close to the 50 % of a perfect match.';
        } else {
          md = '$I = E/(R_L + r)$ = ' + U.fmt(m.I, 'A') + '. The drop inside is $I r$ = ' + U.fmt(m.I * m.r, 'V') + ', so the terminals give ' + U.fmt(m.V, 'V') + ' to the load (' + Math.round(m.eff * 100) + ' % efficient). ' + (m.RL > m.r ? 'Lower $R_L$ toward $r$ for more power.' : 'This load is below $r$: more current, but less power and most of it wasted inside.');
        }
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      /* ------------------------------------------------------------ frame */
      function frame(dt) {
        const T = ctx.theme();
        const L = layout();
        const m = calc(RLIST[ri]);
        if (dt > 0 && connected) phase += dt * (25 + 90 * Math.min(1, m.I / m.Isc * 2));
        const f = K.fit(c, L.VW, L.VH);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawCircuit(T, L.circ, m);
        drawGraph(T, L.graph, m);
        g.restore();
        roV.set(meterText(m.V, 'V'));
        roI.set(meterText(m.I, 'A'));
        roP.set(U.fmt(m.P, 'W'));
        roPr.set(hidden() ? '?' : U.fmt(m.Pr, 'W'));
        roEff.set(!connected || hidden() ? '—' : Math.round(m.eff * 100) + ' %');
        narrate(m);
        ctx.emit(state());
      }

      const loop = ctx.loop((dt) => frame(dt), { autoplay: true });
      const selSrc = ctx.select({ label: 'Source', options: Object.keys(SOURCES).map((k) => [k, SOURCES[k].name]), value: source, onChange: (v) => setSource(v) });
      const slR = ctx.slider({ label: 'Load $R_L$', min: 0, max: RLIST.length - 1, step: 1, value: ri, fmt: (i) => U.fmt(RLIST[Math.round(i)], 'Ω'), onInput: (v) => { ri = Math.round(v); loop.redraw(); } });
      const tgOn = ctx.toggle({ label: 'Load connected', value: connected, onChange: (v) => { connected = v; loop.redraw(); } });
      const segV = ctx.segmented({ label: 'Graph', options: [['power', 'Power curve'], ['vi', 'V against I']], value: view, onChange: (v) => { view = v; loop.redraw(); } });
      const tgTh = ctx.toggle({ label: 'Theory curve', value: theory, onChange: (v) => { theory = v; loop.redraw(); } });
      ctx.button('Log reading', () => { addLog(); loop.redraw(); }, 'small', 'plus');
      ctx.button('Clear log', () => { log = []; loop.redraw(); }, 'small ghost', 'trash');
      const tgRev = ctx.toggle({ label: 'Reveal the box', value: revealed, onChange: (v) => { revealed = v; lastNote = ''; loop.redraw(); } });
      const roV = ctx.readout('Terminal voltage', { color: 'var(--c-trace1)' });
      const roI = ctx.readout('Current', { color: 'var(--c-trace2)' });
      const roP = ctx.readout('Load power');
      const roPr = ctx.readout('Lost inside');
      const roEff = ctx.readout('Efficiency');
      function syncReveal() {
        tgRev.style.display = S().hidden ? '' : 'none';
      }
      function setSource(v) {
        if (!SOURCES[v]) return;
        if (v !== source) log = [];
        source = v;
        selSrc.input.value = v;
        syncReveal();
        lastNote = '';
        loop.redraw();
      }
      function addLog() {
        if (!connected) return;
        const m = calc(RLIST[ri]);
        log = log.filter((p) => p.RL !== m.RL);
        log.push({ RL: m.RL, V: m.V, I: m.I, P: m.P });
        log.sort((a, b) => a.RL - b.RL);
        if (log.length > 40) log.shift();
      }
      syncReveal();
      ctx.onSettings(() => { lastNote = ''; loop.redraw(); });

      function state() {
        const m = calc(RLIST[ri]);
        return { source, E: m.E, r: m.r, RL: m.RL, connected, V: m.V, I: m.I, P: m.P, Pr: m.Pr, eff: m.eff, Isc: m.Isc, Pmax: m.Pmax, logged: log.length, view, theory, revealed };
      }
      return {
        state,
        set(p) {
          if (p.source) setSource(p.source);
          if (p.RL != null) { ri = K.nearest(RLIST, Number(p.RL)); slR.set(ri); }
          if (p.connected != null) { connected = !!p.connected; tgOn.input.checked = connected; }
          if (p.view) { view = p.view === 'vi' ? 'vi' : 'power'; segV.set(view); }
          if (p.theory != null) { theory = !!p.theory; tgTh.input.checked = theory; }
          if (p.reveal != null) { revealed = !!p.reveal; tgRev.input.checked = revealed; lastNote = ''; }
          if (p.clear) log = [];
          if (p.log) addLog();
          if (Array.isArray(p.sweep)) {
            // log a reading at each of these loads, then return to the current one
            const keep = ri;
            connected = true;
            p.sweep.forEach((R) => { ri = K.nearest(RLIST, Number(R)); addLog(); });
            ri = p.RL != null ? K.nearest(RLIST, Number(p.RL)) : keep;
            tgOn.input.checked = connected;
            slR.set(ri);
          }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
