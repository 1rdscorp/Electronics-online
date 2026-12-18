/* Op-amp circuits — sim: summing-amp-inside (animation)
 * Three inputs drive currents through their own resistors into the summing point, which the op-amp holds at
 * 0 V. All of that current carries on through Rf, so the output is the negative weighted sum of the inputs.
 * DC levels or slow waves (a three-channel mixer); presets for an equal-weight summer, binary weights and an
 * averager; clipping at ±Vsat, where the virtual ground is lost.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa2Kit;
  const U = EL.util;
  const TAU = Math.PI * 2;

  // E24 values from 1 kΩ to 100 kΩ plus the 40 kΩ and 80 kΩ precision parts used for binary weights
  const RS = K.eseries(1000, 100000, 'E24').concat([40000, 80000]).sort((a, b) => a - b);
  const FREQ = [0.23, 0.37, 0.61]; // Hz, for the slow-wave (mixer) mode
  const PRESETS = {
    summer: { R: [10000, 10000, 10000], Rf: 10000, V: [2, 1, -0.5] },
    binary: { R: [10000, 20000, 40000], Rf: 10000, V: [5, 0, 5] },
    average: { R: [33000, 33000, 33000], Rf: 11000, V: [3, 1.5, -1.5] },
    gain: { R: [10000, 4700, 22000], Rf: 47000, V: [0.5, 0.3, -0.4] },
  };

  EL.sim('summing-amp-inside', {
    title: 'Inside the summing amplifier',
    kind: 'animation',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Watch the current from each input meet at the virtual-ground summing point and leave through Rf. The output is the negative, weighted sum of the inputs — until it reaches the rails.',
    howto:
      '* Each input drives its own current $I_k = V_k/R_k$ into the **summing point**. The op-amp holds that node at 0 V, so one input cannot disturb another.\n' +
      '* No current enters the op-amp, so all of it flows on through $R_f$: $I_f = I_1 + I_2 + I_3$ and $V_{out} = -I_f R_f$. The speed of the moving charges shows the size of each current.\n' +
      '* The panel on the right builds the output from its three pieces, $-(R_f/R_k)V_k$. Try the presets: equal weights, **binary weights** (1, ½, ¼ — the idea behind a DAC) and an **averager**.\n' +
      '* Switch the inputs to **slow waves** to see a three-channel mixer, and push the output past ±13.5 V to see it clip and the virtual ground disappear.',
    defaults: { preset: 'summer', mode: 'dc' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 700 ? (w < 460 ? 700 : 660) : Math.max(440, Math.min(520, w * 0.4))) });
      const g = c.g;
      const pre = PRESETS[params.preset] || PRESETS.summer;
      let mode = params.mode === 'ac' ? 'ac' : 'dc';
      let V = pre.V.slice();
      let R = pre.R.slice();
      let Rf = pre.Rf;
      let simT = 0;
      let hist = [];
      let lastSample = -1;
      const phase = { b: [0, 0, 0], bus: [0, 0, 0], f: 0 };
      let lastNote = '';
      let st = null;

      /* ------------------------------------------------------------ model */
      function inputs(t) {
        if (mode === 'dc') return V.slice();
        return V.map((a, k) => a * Math.sin(TAU * FREQ[k] * t));
      }
      function solve(v) {
        const ideal = -Rf * (v[0] / R[0] + v[1] / R[1] + v[2] / R[2]);
        const out = K.clamp(ideal, -K.VSAT, K.VSAT);
        const clipped = Math.abs(ideal) > K.VSAT + 1e-9;
        // with the output stuck at a rail the node is no longer held at 0 V: solve KCL for it
        const vn = clipped ? (v[0] / R[0] + v[1] / R[1] + v[2] / R[2] + out / Rf) / (1 / R[0] + 1 / R[1] + 1 / R[2] + 1 / Rf) : 0;
        const I = v.map((x, k) => (x - vn) / R[k]);
        return { v, ideal, out, clipped, vn, I, If: (vn - out) / Rf, contrib: v.map((x, k) => (-Rf / R[k]) * x) };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const sw = Math.round(W * 0.6);
          const ph = Math.round(H * 0.56);
          return { wide: true, fs: 13, sch: { x: 6, y: 6, w: sw - 10, h: H - 12 }, sum: { x: sw, y: 6, w: W - sw - 6, h: ph - 6 }, strip: { x: sw, y: ph + 6, w: W - sw - 6, h: H - ph - 12 } };
        }
        const sh = W < 460 ? 300 : 290;
        const ph = 210;
        return { wide: false, fs: W < 420 ? 11.5 : 12, sch: { x: 4, y: 4, w: W - 8, h: sh - 4 }, sum: { x: 4, y: sh + 4, w: W - 8, h: ph - 6 }, strip: { x: 4, y: sh + ph + 2, w: W - 8, h: H - sh - ph - 6 } };
      }
      const COLS = (T) => [T.trace1, T.trace4, T.trace3];

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, b, fs, s, dt) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'dc' ? 'SUMMING AMPLIFIER — DC inputs' : 'SUMMING AMPLIFIER — three-channel mixer' });
        const narrow = b.w < 520;
        const xT = b.x + (narrow ? 62 : 84);
        const xn = b.x + b.w * (narrow ? 0.47 : 0.44);
        const gap = Math.min(narrow ? 66 : 100, b.h * (narrow ? 0.21 : 0.21));
        const y2 = b.y + b.h * (narrow ? 0.55 : 0.56);
        const y1 = y2 - gap, y3 = y2 + gap;
        const ys = [y1, y2, y3];
        const tw = Math.min(122, b.w * (narrow ? 0.19 : 0.17)), th = tw * 0.95;
        const ox = xn + (narrow ? 30 : 50);
        const oy = y2 + th / 4;
        const yF = y1 - (narrow ? 50 : 66);
        const xo = Math.min(b.x + b.w - (narrow ? 40 : 60), ox + tw + (narrow ? 26 : 40));
        const xOutT = b.x + b.w - 16;
        const cols = COLS(T);
        const iCol = T.analog;

        // wires
        ys.forEach((y, k) => {
          D.wire(g, [[xT + 4, y], [xn, y]]);
          D.meterWire(g, [[xT + 4, y], [xT + 10, y]], { v: s.v[k] }); // the input terminal, for the multimeter
        });
        D.wire(g, [[xn, y3], [xn, yF], [xo, yF], [xo, oy]]);
        D.wire(g, [[xn, y2], [ox, y2]], { v: s.vn });
        const pins = D.opamp(g, ox, oy, { w: tw, h: th, vcc: 15 });
        D.meterWire(g, [pins.vPos, [pins.vPos[0], pins.vPos[1] + 2]], { v: K.VCC });
        D.meterWire(g, [pins.vNeg, [pins.vNeg[0], pins.vNeg[1] - 2]], { v: -K.VCC });
        D.wire(g, [pins.out, [xOutT - 4, oy]], { v: s.out });
        const xg = ox - 14;
        D.wire(g, [pins.inP, [xg, pins.inP[1]], [xg, pins.inP[1] + 14]]);
        D.ground(g, xg, pins.inP[1] + 22);

        // resistors (drawn over the wires)
        const rl = Math.min(58, xn - xT - 34);
        ys.forEach((y, k) => {
          const xm = (xT + xn) / 2 - 4;
          K.knock(g, xm, y, rl + 6, 20);
          D.resistor(g, xm - rl / 2 - 2, y, xm + rl / 2 + 2, y, { len: rl, color: T.analog, ohms: R[k], v: s.v[k] - s.vn, i: s.I[k] });
          D.label(g, 'R_' + (k + 1) + ' = ' + U.ohm(R[k]), xm, y - 17, { align: 'center', size: fs - 1, bold: true, color: T.analog });
        });
        const xfm = (xn + xo) / 2;
        const rfl = Math.min(64, xo - xn - 30);
        K.knock(g, xfm, yF, rfl + 6, 20);
        D.resistor(g, xfm - rfl / 2 - 2, yF, xfm + rfl / 2 + 2, yF, { len: rfl, color: T.accent, ohms: Rf, v: s.vn - s.out, i: s.If });
        D.label(g, 'R_f = ' + U.ohm(Rf), xfm, yF - 18, { align: 'center', size: fs - 1, bold: true, color: T.accent });

        // moving charges: each input branch, the bus segments (running sums) and Rf
        const sp = (i) => K.clamp((Math.abs(i) / 4e-4) * 70, 0, 200) * Math.sign(i);
        if (dt > 0) {
          s.I.forEach((i, k) => (phase.b[k] += dt * sp(i)));
          phase.bus[0] += dt * sp(s.I[2]);
          phase.bus[1] += dt * sp(s.I[1] + s.I[2]);
          phase.bus[2] += dt * sp(s.I[0] + s.I[1] + s.I[2]);
          phase.f += dt * sp(s.If);
        }
        // the phase carries the sign of the current, so the charges reverse with it
        const flow = (pts, ph, i) => {
          if (Math.abs(i) < 2e-7) return;
          D.flow(g, pts, ph, { spacing: 24, r: 3.2 });
        };
        ys.forEach((y, k) => flow([[xT + 6, y], [xn, y]], phase.b[k], s.I[k]));
        flow([[xn, y3], [xn, y2]], phase.bus[0], s.I[2]);
        flow([[xn, y2], [xn, y1]], phase.bus[1], s.I[1] + s.I[2]);
        flow([[xn, y1], [xn, yF], [xo, yF], [xo, oy]], phase.bus[2], s.If);

        // input terminals with color chips and values
        ys.forEach((y, k) => {
          K.terminal(g, xT, y);
          g.save();
          g.fillStyle = cols[k];
          g.strokeStyle = T.ink;
          g.lineWidth = 1;
          g.beginPath();
          g.arc(xT - (narrow ? 50 : 70), y - 8, 4.5, 0, TAU);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, 'V_' + (k + 1), xT - (narrow ? 43 : 63), y - 8, { size: fs, bold: true });
          D.label(g, K.volts(s.v[k]), xT - 8, y + 9, { align: 'right', size: fs - 1.5, mono: true, color: T.muted });
          // current label under each branch
          const xm = (xT + xn) / 2 - 4;
          D.label(g, 'I_' + (k + 1) + ' = ' + K.eng(s.I[k], 'A'), xm, y + 17, { align: 'center', size: fs - 2, mono: true, color: iCol });
        });
        D.label(g, 'I_f = ' + K.eng(s.If, 'A'), xfm, yF + 18, { align: 'center', size: fs - 2, mono: true, bold: true, color: iCol });

        // the summing point
        D.dot(g, xn, y1, 3.5);
        D.dot(g, xn, y2, 5.5, s.clipped ? T.bad : T.accent);
        // its tag sits in the clear space right of the bus, above the op-amp, with a leader to the dot
        const tagTxt = s.clipped ? 'V₋ = ' + K.volts(s.vn) + ' — not 0 V!' : 'summing point: 0 V';
        const tyy = y1 + (narrow ? 14 : 18);
        D.arrow(g, xn + 14, tyy + 7, xn + 5, y2 - 6, { color: s.clipped ? T.bad : T.accent, width: 1.3, head: 6 });
        K.tag(g, tagTxt, xn + 10, tyy, { size: fs - 2, bold: true, color: s.clipped ? T.bad : T.accent });

        // output terminal
        K.terminal(g, xOutT, oy, T.accent);
        const below = narrow; // on a phone the feedback wire is too close for labels above the output
        D.label(g, 'V_{out}', xOutT, below ? oy + 18 : oy - 34, { align: 'right', size: fs, bold: true, color: T.ink });
        D.label(g, K.volts(s.out), xOutT, below ? oy + 34 : oy - 18, { align: 'right', size: fs - 1, mono: true, bold: true, color: s.clipped ? T.bad : T.accent });
        if (s.clipped) K.tag(g, 'CLIPPED', xOutT, below ? oy + 52 : oy + 20, { align: 'right', size: fs - 2, bold: true, color: T.bad });
      }

      /* ------------------------------------------------------------ weighted sum panel */
      function drawSum(T, b, fs, s) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OUTPUT = WEIGHTED SUM OF THE INPUTS' });
        const cols = COLS(T);
        const yTop = b.y + 30, hh = b.h - 44;
        const xs = b.x + 26, xg = b.x + 64;
        const Y = (u) => yTop + hh / 2 - (u / K.VCC) * (hh / 2);
        // stacked contributions
        let acc = 0;
        s.contrib.forEach((cv, k) => {
          const y0 = Y(K.clamp(acc, -K.VCC, K.VCC));
          acc += cv;
          const y1 = Y(K.clamp(acc, -K.VCC, K.VCC));
          if (Math.abs(y1 - y0) > 2) D.arrow(g, xs + (k - 1) * 7, y0, xs + (k - 1) * 7, y1, { color: cols[k], width: 4, head: Math.min(9, Math.abs(y1 - y0)) });
          else D.dot(g, xs + (k - 1) * 7, y0, 2.5, cols[k]);
        });
        K.dashed(g, xs - 14, Y(K.clamp(s.ideal, -K.VCC, K.VCC)), xg + 10, Y(K.clamp(s.ideal, -K.VCC, K.VCC)), T.muted, [4, 3], 1.2);
        K.gauge(g, xg, yTop, hh, s.out, { fs: fs - 2.5 });
        // legend
        const lx = b.x + (b.w < 420 ? 122 : 132);
        const lw = b.x + b.w - lx - 8;
        let ly = b.y + 40;
        const step = Math.min(24, (b.h - 50) / 5.4);
        s.contrib.forEach((cv, k) => {
          g.save();
          g.fillStyle = cols[k];
          g.strokeStyle = T.ink;
          g.lineWidth = 1;
          g.fillRect(lx, ly - 5, 10, 10);
          g.strokeRect(lx + 0.5, ly - 4.5, 9, 9);
          g.restore();
          const long = '−(R_f/R_' + (k + 1) + ')·V_' + (k + 1) + ' = −(' + K.num(Rf / R[k], 3) + ')(' + K.volts(s.v[k]).replace(' V', '') + ') = ' + K.volts(cv);
          const short = '−(R_f/R_' + (k + 1) + ')·V_' + (k + 1) + ' = ' + K.volts(cv);
          K.fit(g, lw - 16 > 300 ? long : short, lx + 16, ly, lw - 16, { size: fs - 1.5, mono: true });
          ly += step;
        });
        g.save();
        g.strokeStyle = T.line;
        g.beginPath();
        g.moveTo(lx, ly - step / 2 + 1);
        g.lineTo(lx + lw, ly - step / 2 + 1);
        g.stroke();
        g.restore();
        K.fit(g, 'sum = ' + K.volts(s.ideal), lx, ly + 2, lw, { size: fs - 0.5, mono: true, bold: true });
        ly += step;
        if (s.clipped) K.fit(g, 'but V_{out} stops at ' + K.volts(s.out) + ' (rail)', lx, ly + 2, lw, { size: fs - 1, bold: true, color: T.bad });
        else K.fit(g, 'V_{out} = ' + K.volts(s.out), lx, ly + 2, lw, { size: fs - 0.5, bold: true, mono: true, color: T.accent });
        ly += step;
        const w = [Rf / R[0], Rf / R[1], Rf / R[2]];
        const kind = Math.abs(w[0] - w[1]) < 1e-6 && Math.abs(w[1] - w[2]) < 1e-6 ? (Math.abs(w[0] - 1 / 3) < 0.01 ? 'equal weights of ⅓: an averager (inverted)' : Math.abs(w[0] - 1) < 1e-6 ? 'equal weights of 1: a plain adder' : 'equal weights: a scaling adder') : Math.abs(w[1] / w[0] - 0.5) < 0.01 && Math.abs(w[2] / w[0] - 0.25) < 0.01 ? 'weights 1 : ½ : ¼ — binary weighted' : 'unequal weights: a scaling adder';
        K.fit(g, kind, lx, ly + 2, lw, { size: fs - 2, color: T.muted });
      }

      /* ------------------------------------------------------------ strip chart */
      function drawStrip(T, b, fs) {
        const span = 10;
        const r = { x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 };
        D.label(g, mode === 'dc' ? 'HISTORY (last 10 s)' : 'INPUTS AND OUTPUT (last 10 s)', b.x + 4, b.y + 8, { size: 10.5, bold: true, color: T.muted });
        const cols = COLS(T);
        const vd = 5;
        const pts = (k) => hist.map((h) => [(h[0] - (simT - span)) / span, h[k]]);
        K.scope(g, r, {
          divX: 10,
          divY: 6,
          hLines: [
            { v: K.VSAT, vdiv: vd, color: K.alpha(T.bad, 0.7), dash: [3, 4] },
            { v: -K.VSAT, vdiv: vd, color: K.alpha(T.bad, 0.7), dash: [3, 4] },
          ],
          traces: [
            { pts: pts(1), vdiv: vd, color: cols[0], width: 1.4, label: 'V1' },
            { pts: pts(2), vdiv: vd, color: cols[1], width: 1.4, label: 'V2' },
            { pts: pts(3), vdiv: vd, color: cols[2], width: 1.4, label: 'V3' },
            { pts: pts(4), vdiv: vd, color: T.trace2, width: 2.6, label: 'OUT' },
          ],
          footer: '5 V/div · 1 s/div',
        });
      }

      function narrate(s) {
        let m;
        if (s.clipped) m = '**Clipped.** The sum would be ' + K.volts(s.ideal, 1) + ', but the output cannot pass ±13.5 V. With the op-amp stuck at a rail, nothing holds the summing point at 0 V any more: it has risen to ' + K.volts(s.vn) + ', so each input current now depends on the other inputs too. Reduce an input or $R_f$.';
        else if (mode === 'ac') m = '**Mixer.** Three slow waves go in; the output is their weighted sum, upside down. Because the summing point stays at 0 V, turning one channel up or down does not change the current from the others — each “fader” works on its own channel only.';
        else m = 'Each input sees only its own resistor to a node held at **0 V**, so $I_k = V_k/R_k$ no matter what the other inputs do. The currents add at the summing point — $I_f$ = ' + K.eng(s.If, 'A') + ' — and all of it flows through $R_f$, which puts the output at $-I_f R_f$ = ' + K.volts(s.out) + '.';
        if (m !== lastNote) {
          lastNote = m;
          ctx.note(m);
        }
      }

      function draw(dt) {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        st = solve(inputs(simT));
        drawSchematic(T, L.sch, L.fs, st, dt);
        drawSum(T, L.sum, L.fs, st);
        drawStrip(T, L.strip, L.fs);
        narrate(st);
        roIf.set(K.eng(st.If, 'A'));
        roVn.set(K.volts(st.vn, 3));
        roOut.set(K.volts(st.out));
        ctx.emit(state());
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          simT += dt;
          if (simT - lastSample >= 1 / 30) {
            lastSample = simT;
            const s = solve(inputs(simT));
            hist.push([simT, s.v[0], s.v[1], s.v[2], s.out]);
            while (hist.length && hist[0][0] < simT - 10.2) hist.shift();
          }
        }
        draw(dt);
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { simT = 0; hist = []; lastSample = -1; } });
      const segMode = ctx.segmented({ label: 'Inputs', options: [['dc', 'DC levels'], ['ac', 'Slow waves (mixer)']], value: mode, onChange: (v) => { mode = v; syncLabels(); changed(); } });
      const segPre = ctx.segmented({ label: 'Preset', options: [['summer', 'Adder'], ['binary', 'Binary weights'], ['average', 'Averager'], ['gain', 'Scaling ×']], value: params.preset || 'summer', onChange: (v) => applyPreset(v) });
      const gIn = ctx.group('Inputs');
      const sV = [0, 1, 2].map((k) => ctx.slider({ label: '$V_' + (k + 1) + '$', min: -5, max: 5, step: 0.05, value: V[k], unit: 'V', group: gIn, fmt: (v) => K.volts(v), onInput: (v) => { V[k] = v; changed(); } }));
      const gR = ctx.group('Resistors');
      const sR = [0, 1, 2].map((k) => K.listSlider(ctx, { label: '$R_' + (k + 1) + '$', list: RS, value: R[k], fmt: U.ohm, group: gR, onInput: (v) => { R[k] = v; changed(); } }));
      const sRf = K.listSlider(ctx, { label: '$R_f$', list: RS, value: Rf, fmt: U.ohm, group: gR, onInput: (v) => { Rf = v; changed(); } });
      const roIf = ctx.readout('$I_f = I_1 + I_2 + I_3$', { color: 'var(--c-analog)' });
      const roVn = ctx.readout('Summing point $V_-$');
      const roOut = ctx.readout('$V_{out}$', { color: 'var(--c-accent)' });
      function syncLabels() {
        sV.forEach((w, k) => {
          w.querySelector('.ctl-label').innerHTML = EL.inline(mode === 'dc' ? '$V_' + (k + 1) + '$' : '$V_' + (k + 1) + '$ amplitude');
          w.input.min = mode === 'dc' ? -5 : 0;
          if (mode === 'ac' && V[k] < 0) { V[k] = -V[k]; w.set(V[k]); }
        });
      }
      function applyPreset(p) {
        const q = PRESETS[p];
        if (!q) return;
        R = q.R.slice();
        Rf = q.Rf;
        V = q.V.map((v) => (mode === 'ac' ? Math.abs(v) || 1 : v));
        segPre.set(p);
        sR.forEach((w, k) => (R[k] = w.setValue(R[k])));
        Rf = sRf.setValue(Rf);
        sV.forEach((w, k) => w.set(V[k]));
        changed();
      }
      function changed() {
        lastNote = '';
        if (!loop.running) loop.redraw();
      }
      if (mode === 'ac') syncLabels(); // started as a mixer (params.mode): the sliders are amplitudes from the first frame

      function state() {
        const s = st || solve(inputs(simT));
        return {
          mode, V1: V[0], V2: V[1], V3: V[2], R1: R[0], R2: R[1], R3: R[2], Rf,
          I1: s.I[0], I2: s.I[1], I3: s.I[2], If: s.If, Vout: s.out, Videal: s.ideal, Vnode: s.vn, clipped: s.clipped,
        };
      }
      return {
        state,
        set(p) {
          if (p.preset) applyPreset(p.preset);
          if (p.mode) { mode = p.mode === 'ac' ? 'ac' : 'dc'; segMode.set(mode); syncLabels(); }
          ['V1', 'V2', 'V3'].forEach((key, k) => { if (p[key] != null) { V[k] = Number(p[key]); sV[k].set(V[k]); } });
          ['R1', 'R2', 'R3'].forEach((key, k) => { if (p[key] != null) R[k] = sR[k].setValue(Number(p[key])); });
          if (p.Rf != null) Rf = sRf.setValue(Number(p.Rf));
          changed();
        },
        destroy() {},
      };
    },
  });
})();
