/* Network analysis — sim: superposition-explorer (interactive)
 * A two-source circuit (V1 – R1 – A – R3 – source 2, with R2 from A to ground). Switch each source
 * off in turn — a voltage source becomes a short, a current source an open — see each partial
 * current, and check that the partial currents add up to the real ones while the powers do not.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = EL.netKit;

  EL.sim('superposition-explorer', {
    title: 'Superposition: one source at a time',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'Turn off each source of a two-source circuit in turn, read the partial currents, and see them add up — with their signs — to the currents you get with both sources on.',
    howto:
      '* **Sources on** chooses which sources are active. A switched-off **voltage source** is replaced by a short circuit; a switched-off **current source** by an open circuit.\n' +
      '* The arrows beside the resistors show which way each current really flows. The table counts a current as positive in the **reference direction**: $I_1$ to the right through $R_1$, $I_3$ to the left through $R_3$, $I_2$ down through $R_2$.\n' +
      '* Compare the **Sum** column with the **Both on** column: currents and voltages agree, power does not.\n' +
      '* **Source 2 is a** current source turns the right-hand source into an ideal current source.',
    defaults: { mode: 'both', src2: 'V', V1: 18, V2: 9, Is: 0.005, R1: 2000, R2: 1000, R3: 1000 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 640 ? 600 : Math.round(Math.min(440, Math.max(380, w * 0.5)))) });
      const g = c.g;
      let mode = ['both', 'v1', 's2'].indexOf(params.mode) >= 0 ? params.mode : 'both';
      let src2 = params.src2 === 'I' ? 'I' : 'V';
      let V1 = Number(params.V1);
      let V2 = Number(params.V2);
      let Is = Number(params.Is);
      let R1 = Number(params.R1);
      let R2 = Number(params.R2);
      let R3 = Number(params.R3);
      let ph = [0, 0, 0];
      let sol = null;
      let lastNote = '';

      /** Solve with source 1 and/or source 2 active. */
      function run(on1, on2) {
        const els = [
          on1 ? { t: 'V', a: 1, b: 0, V: V1 } : { t: 'R', a: 1, b: 0, R: 0 },
          { t: 'R', a: 1, b: 2, R: R1 },
          { t: 'R', a: 2, b: 0, R: R2 },
          { t: 'R', a: 3, b: 2, R: R3 },
        ];
        if (src2 === 'V') els.push(on2 ? { t: 'V', a: 3, b: 0, V: V2 } : { t: 'R', a: 3, b: 0, R: 0 });
        else if (on2) els.push({ t: 'I', a: 0, b: 3, I: Is });
        const s = K.solve(4, els);
        // the solver's tiny leak (and its 1 µΩ shorts) leave picoamps in a dead branch: call that zero
        const z = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
        const I1 = z(s.cur[1]);
        const I2 = z(s.cur[2]);
        const I3 = z(s.cur[3]);
        return { I1, I2, I3, VA: z(s.v[2]), P2: I2 * I2 * R2 };
      }
      function solve() {
        const a = run(true, false);
        const b = run(false, true);
        const t = run(true, true);
        sol = { a, b, t, sum: { I1: a.I1 + b.I1, I2: a.I2 + b.I2, I3: a.I3 + b.I3, VA: a.VA + b.VA, P2: a.P2 + b.P2 } };
      }
      const shown = () => (mode === 'v1' ? sol.a : mode === 's2' ? sol.b : sol.t);
      function state() {
        const s = shown();
        return {
          mode, src2, V1, V2, Is, R1, R2, R3,
          I1: s.I1, I2: s.I2, I3: s.I3, VA: s.VA, P2: s.P2,
          I1a: sol.a.I1, I2a: sol.a.I2, I3a: sol.a.I3, VAa: sol.a.VA, P2a: sol.a.P2,
          I1b: sol.b.I1, I2b: sol.b.I2, I3b: sol.b.I3, VAb: sol.b.VA, P2b: sol.b.P2,
          I1t: sol.t.I1, I2t: sol.t.I2, I3t: sol.t.I3, VAt: sol.t.VA, P2t: sol.t.P2,
          I2sum: sol.sum.I2, P2sum: sol.sum.P2,
        };
      }

      /* ------------------------------------------------------------ controls */
      const segMode = ctx.segmented({ label: 'Sources on', value: mode, options: [['both', 'Both'], ['v1', 'V₁ only'], ['s2', 'Source 2 only']], onChange: (v) => { mode = v; update(); } });
      const segSrc = ctx.segmented({ label: 'Source 2 is a', value: src2, options: [['V', 'Voltage source'], ['I', 'Current source']], onChange: (v) => { src2 = v; update(); } });
      const slV1 = ctx.slider({ label: '$V_1$', min: 0, max: 24, step: 0.5, value: V1, unit: 'V', onInput: (v) => { V1 = v; update(); } });
      const slV2 = ctx.slider({ label: '$V_2$', min: 0, max: 24, step: 0.5, value: V2, unit: 'V', onInput: (v) => { V2 = v; update(); } });
      const slIs = ctx.slider({ label: '$I_S$ (source 2)', min: 0, max: 0.01, step: 0.0001, value: Is, unit: 'A', onInput: (v) => { Is = v; update(); } });
      const sR = [
        K.listSlider(ctx, { label: '$R_1$', min: 100, max: 10000, series: 'E24', value: R1, onInput: (v) => { R1 = v; update(); } }),
        K.listSlider(ctx, { label: '$R_2$', min: 100, max: 10000, series: 'E24', value: R2, onInput: (v) => { R2 = v; update(); } }),
        K.listSlider(ctx, { label: '$R_3$', min: 100, max: 10000, series: 'E24', value: R3, onInput: (v) => { R3 = v; update(); } }),
      ];
      R1 = sR[0].snap(R1);
      R2 = sR[1].snap(R2);
      R3 = sR[2].snap(R3);
      const roI2 = ctx.readout('$I_2$ shown');
      const roVA = ctx.readout('$V_A$ shown');

      function update() {
        slV2.style.display = src2 === 'V' ? '' : 'none';
        slIs.style.display = src2 === 'I' ? '' : 'none';
        solve();
        const s = state();
        roI2.set(U.fmt(s.I2, 'A'));
        roVA.set(U.fmt(s.VA, 'V'));
        let md;
        const kill2 = src2 === 'V' ? '$V_2$ is replaced by a **short circuit** (an ideal voltage source has no internal resistance)' : 'the current source is replaced by an **open circuit** (an ideal current source has infinite internal resistance)';
        if (mode === 'v1') md = '**$V_1$ alone:** ' + kill2 + '. Now it is a plain series-parallel circuit: $I_2$ = ' + U.fmt(s.I2a, 'A') + '.';
        else if (mode === 's2') md = '**Source 2 alone:** $V_1$ is replaced by a **short circuit**. ' + (src2 === 'V' ? '$V_2$' : 'The current source') + ' alone drives $I_2$ = ' + U.fmt(s.I2b, 'A') + '.';
        else {
          const p2same = Math.abs(s.P2sum - s.P2t) <= 1e-9 + 1e-6 * s.P2t;
          md = '**Both sources on:** $I_2$ = ' + U.fmt(s.I2t, 'A') + ' = ' + U.fmt(s.I2a, 'A') + (s.I2b < 0 ? ' − ' : ' + ') + U.fmt(Math.abs(s.I2b), 'A') + ' — the sum of the two partial currents. ' +
            (p2same ? 'One of the partial currents is zero here, so the partial powers happen to add up as well; with two sources really at work they do not.' : 'The power in $R_2$ is ' + U.fmt(s.P2t, 'W') + ', not the ' + U.fmt(s.P2sum, 'W') + ' you get by adding the two partial powers.');
        }
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
        ctx.emit(s);
        if (!loop.running) loop.redraw();
      }

      /* ------------------------------------------------------------ drawing */
      const sgn = (v, unit) => (Math.abs(v) < 1e-9 ? '0' : (v > 0 ? '+' : '−') + K.eng(Math.abs(v), unit).replace('−', ''));

      function drawCircuit(r, T, fs) {
        const s = shown();
        const on1 = mode !== 's2';
        const on2 = mode !== 'v1';
        const xL = r.x + (fs < 12 ? 64 : 74);
        const xR = r.x + r.w - (fs < 12 ? 66 : 74);
        const xA = (xL + xR) / 2;
        const yT = r.y + 74;
        const yB = r.y + r.h - 42;
        const ym = (yT + yB) / 2;
        // node voltages for the multimeter: node 1 (top of source 1), A, node 3 (top of source 2)
        const V3 = s.VA + s.I3 * R3;
        // wires (with a current source, the loop stops at its terminals, under the knock-out, so that the
        // multimeter does not take the right-hand side for a short)
        if (src2 === 'I') D.wire(g, [[xR, ym + 20], [xR, yB], [xL, yB], [xL, yT], [xR, yT], [xR, ym - 20]]);
        else D.wire(g, [[xL, yB], [xL, yT], [xR, yT], [xR, yB], [xL, yB]]);
        D.wire(g, [[xA, yT], [xA, yB]]);
        // flow
        const paths = [
          [[xA, yB], [xL, yB], [xL, yT], [xA, yT]],
          [[xA, yT], [xA, yB]],
          [[xA, yB], [xR, yB], [xR, yT], [xA, yT]],
        ];
        const Is3 = [s.I1, s.I2, s.I3];
        paths.forEach((p, i) => {
          if (Math.abs(Is3[i]) > 1e-9 && !(i === 2 && src2 === 'I' && !on2)) D.flow(g, p, ph[i], { spacing: 24, r: 3.2, dir: Math.sign(Is3[i]) });
        });
        // source 1
        K.knock(g, xL, ym, 44, 34, T);
        if (on1) {
          D.battery(g, xL, ym - 8, xL, ym + 8, { volts: V1, i: -s.I1 });
          // a real power source is a wide box: keep the label clear of it
          const lx = xL - (D.realParts(g) ? 27 : 18);
          D.label(g, 'V_1', lx, ym - 9, { align: 'right', size: fs + 0.5, bold: true });
          D.label(g, K.eng(V1, 'V'), lx, ym + 9, { align: 'right', size: fs - 1, mono: true, color: T.muted });
        } else {
          D.wire(g, [[xL, ym - 17], [xL, ym + 17]], { color: T.warn, width: 3.5 });
          D.label(g, 'V_1', xL - 12, ym - 9, { align: 'right', size: fs + 0.5, bold: true, color: T.muted });
          D.label(g, 'short', xL - 12, ym + 9, { align: 'right', size: fs - 1, bold: true, color: T.warn });
        }
        // source 2
        K.knock(g, xR, ym, 44, 40, T);
        if (src2 === 'V') {
          if (on2) {
            D.battery(g, xR, ym - 8, xR, ym + 8, { volts: V2, i: -s.I3 });
            D.label(g, 'V_2', xR + 22, ym - 9, { size: fs + 0.5, bold: true });
            D.label(g, K.eng(V2, 'V'), xR + 22, ym + 9, { size: fs - 1, mono: true, color: T.muted });
          } else {
            D.wire(g, [[xR, ym - 20], [xR, ym + 20]], { color: T.warn, width: 3.5 });
            D.label(g, 'V_2', xR + 12, ym - 9, { size: fs + 0.5, bold: true, color: T.muted });
            D.label(g, 'short', xR + 12, ym + 9, { size: fs - 1, bold: true, color: T.warn });
          }
        } else if (on2) {
          K.currentSource(g, xR, ym + 20, xR, ym - 20, { r: 15, v1: 0, v2: V3, amps: Is, v: -V3 });
          D.label(g, 'I_S', xR + 22, ym - 9, { size: fs + 0.5, bold: true });
          D.label(g, K.eng(Is, 'A'), xR + 22, ym + 9, { size: fs - 1, mono: true, color: T.muted });
        } else {
          D.wire(g, [[xR, ym - 20], [xR, ym - 8]], { v: V3 });
          D.wire(g, [[xR, ym + 8], [xR, ym + 20]], { v: 0 });
          D.dot(g, xR, ym - 8, 3, T.warn);
          D.dot(g, xR, ym + 8, 3, T.warn);
          D.label(g, 'I_S', xR + 12, ym - 9, { size: fs + 0.5, bold: true, color: T.muted });
          D.label(g, 'open', xR + 12, ym + 9, { size: fs - 1, bold: true, color: T.warn });
        }
        // resistors
        const rx1 = (xL + xA) / 2;
        const rx3 = (xA + xR) / 2;
        [[rx1, yT, 'h'], [rx3, yT, 'h'], [xA, ym, 'v']].forEach(([x, y, o]) => K.knock(g, x, y, o === 'h' ? 56 : 22, o === 'h' ? 22 : 56, T));
        // I3 is counted from right to left; R3 is drawn from left to right
        D.resistor(g, rx1 - 26, yT, rx1 + 26, yT, { len: 48, ohms: R1, v: s.I1 * R1, i: s.I1 });
        D.resistor(g, rx3 - 26, yT, rx3 + 26, yT, { len: 48, ohms: R3, v: -s.I3 * R3, i: -s.I3 });
        D.resistor(g, xA, ym - 26, xA, ym + 26, { len: 48, ohms: R2, v: s.I2 * R2, i: s.I2 });
        D.label(g, 'R_1 ' + K.ohm(R1), rx1, yT - 20, { align: 'center', size: fs, bold: true });
        D.label(g, 'R_3 ' + K.ohm(R3), rx3, yT - 20, { align: 'center', size: fs, bold: true });
        D.label(g, 'R_2', xA + 14, ym - 9, { size: fs, bold: true });
        D.label(g, K.ohm(R2), xA + 14, ym + 9, { size: fs - 1, mono: true, color: T.muted });
        D.dot(g, xA, yT, 4.5);
        D.dot(g, xA, yB, 4.5);
        D.label(g, 'A', xA, yT - 58, { align: 'center', size: fs + 1, bold: true, color: T.field });
        K.tag(g, 'V_A = ' + K.eng(s.VA, 'V'), xA, yT - 40, { align: 'center', size: fs - 1, mono: true, bold: true, color: T.field }, T);
        D.wire(g, [[xA, yB], [xA, yB + 8]]);
        D.ground(g, xA, yB + 16);
        // current values with real-direction arrows
        const hTag = (name, I, x, y) => {
          K.tag(g, name + ' = ' + K.eng(Math.abs(I), 'A'), x, y, { align: 'center', size: fs - 0.5, bold: true, mono: true, color: T.analog }, T);
          if (Math.abs(I) > 1e-9) {
            const d = Math.sign(I);
            D.arrow(g, x - 16 * d, y + 18, x + 16 * d, y + 18, { color: T.analog, width: 2, head: 7 });
          }
        };
        hTag('I_1', s.I1, rx1, yT + 24);
        hTag('I_3', -s.I3, rx3, yT + 24);
        // I2: tag left of R2 with a vertical arrow
        {
          const txt = 'I_2 = ' + K.eng(Math.abs(s.I2), 'A');
          K.tag(g, txt, xA - 14, ym + 34, { align: 'right', size: fs - 0.5, bold: true, mono: true, color: T.analog }, T);
          if (Math.abs(s.I2) > 1e-9) {
            const d = Math.sign(s.I2);
            D.arrow(g, xA - 22, ym - 12 * d, xA - 22, ym + 12 * d, { color: T.analog, width: 2, head: 7 });
          }
        }
      }

      function drawTable(r, T, fs, narrow) {
        K.panel(g, r, T, { fill: K.alpha(T.panel, 0.55) });
        const cols = [['V₁ alone', 'v1'], ['Src 2 alone', 's2'], ['Sum', 'sum'], ['Both on', 'both']];
        const rows = [['I_1', 'I1', 'A'], ['I_2', 'I2', 'A'], ['I_3', 'I3', 'A'], ['V_A', 'VA', 'V'], ['P_{R2}', 'P2', 'W']];
        const x0 = r.x + 10;
        const cw0 = narrow ? 40 : 46;
        const cw = (r.w - 20 - cw0) / 4;
        const rh = narrow ? 26 : Math.min(32, (r.h - 80) / 6);
        let y = r.y + 22;
        D.label(g, 'Partial results (reference directions)', x0, y - 6, { size: fs - 1, bold: true, color: T.ink });
        y += 16;
        const hiCol = mode === 'v1' ? 0 : mode === 's2' ? 1 : 3;
        // highlight column
        g.save();
        g.fillStyle = K.alpha(T.accent, T.dark ? 0.16 : 0.1);
        D.roundRect(g, x0 + cw0 + cw * hiCol + 2, y - 4, cw - 4, rh * (rows.length + 1) + 6, 6);
        g.fill();
        g.restore();
        cols.forEach(([t], j) => D.label(g, t, x0 + cw0 + cw * j + cw / 2, y + rh / 2, { align: 'center', size: fs - 2, bold: true, color: j === 2 ? T.good : T.muted }));
        const val = (key, j) => {
          const src = j === 0 ? sol.a : j === 1 ? sol.b : j === 2 ? sol.sum : sol.t;
          return src[key];
        };
        rows.forEach(([name, key, unit], i) => {
          const yy = y + rh * (i + 1) + rh / 2;
          g.save();
          g.strokeStyle = T.grid;
          g.beginPath();
          g.moveTo(x0, yy - rh / 2);
          g.lineTo(r.x + r.w - 10, yy - rh / 2);
          g.stroke();
          g.restore();
          D.label(g, name, x0 + 2, yy, { size: fs - 0.5, bold: true, color: key === 'P2' ? T.analog : T.ink });
          for (let j = 0; j < 4; j++) {
            const v = val(key, j);
            const txt = key === 'P2' ? K.eng(v, unit) : sgn(v, unit);
            let col = T.ink;
            if (j === 2) {
              const ok = Math.abs(v - val(key, 3)) <= 1e-9 + 1e-6 * Math.abs(val(key, 3));
              col = ok ? T.good : T.bad;
            }
            D.label(g, txt, x0 + cw0 + cw * j + cw / 2, yy, { align: 'center', size: narrow ? fs - 2.5 : fs - 1.5, mono: true, bold: j === 2, color: col });
          }
        });
        const yN = y + rh * (rows.length + 1) + 18;
        const p2ok = Math.abs(sol.sum.P2 - sol.t.P2) <= 1e-9 + 1e-6 * sol.t.P2;
        D.label(g, '✓ currents and voltages add', x0, yN, { size: fs - 1, bold: true, color: T.good });
        D.label(g, p2ok ? 'power adds only when one part is zero' : '✗ powers do not add (P = I²R)', x0, yN + 18, { size: fs - 1, bold: true, color: p2ok ? T.muted : T.bad });
        const eq = 'I_2 = ' + K.eng(sol.a.I2, 'A') + ' + ' + K.eng(sol.b.I2, 'A') + ' = ' + K.eng(sol.sum.I2, 'A');
        if (yN + 46 < r.y + r.h) D.label(g, eq.replace(/\+ −/g, '− '), x0, yN + 44, { size: fs - 1.5, mono: true, color: T.ink });
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        c.clear();
        const W = c.W;
        const H = c.H;
        if (W >= 640) {
          const cw = Math.round(W * 0.56);
          drawCircuit({ x: 4, y: 4, w: cw - 8, h: H - 8 }, T, 12.5);
          drawTable({ x: cw, y: 10, w: W - cw - 10, h: H - 20 }, T, 13, false);
        } else {
          drawCircuit({ x: 2, y: 2, w: W - 4, h: 300 }, T, 11.5);
          drawTable({ x: 6, y: 306, w: W - 12, h: H - 312 }, T, 12.5, true);
        }
        const s = shown();
        [s.I1, s.I2, s.I3].forEach((I, i) => (ph[i] += dt * K.speedFor(I)));
      });
      ctx.playbar(loop, { reset: () => { ph = [0, 0, 0]; } });
      ctx.onSettings(() => { lastNote = ''; update(); });
      update();

      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode; segMode.set(mode); }
          if (p.src2) { src2 = p.src2 === 'I' ? 'I' : 'V'; segSrc.set(src2); }
          if (p.V1 != null) { V1 = Number(p.V1); slV1.set(V1); }
          if (p.V2 != null) { V2 = Number(p.V2); slV2.set(V2); }
          if (p.Is != null) { Is = Number(p.Is); slIs.set(Is); }
          if (p.R1 != null) R1 = sR[0].setValue(p.R1);
          if (p.R2 != null) R2 = sR[1].setValue(p.R2);
          if (p.R3 != null) R3 = sR[2].setValue(p.R3);
          update();
        },
        destroy() {},
      };
    },
  });
})();
